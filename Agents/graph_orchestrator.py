# graph_orchestrator.py
import argparse
import asyncio
import logging
import os
import sys
from pathlib import Path
from typing import TypedDict

from architect_agent import run_architect_agent
from designer_agent import run_designer_agent
from developer_agent import DOC_EXTS, run_developer_agent_detailed
from fixer import run_fixer_agent
from gate import run_gate
from langgraph.graph import END, START, StateGraph
from output_store import (
    get_project_dir,
    list_projects,
    project_exists,
    read_project_file,
    unique_slug,
)

# Agent entry points
from pm_agent import run_pm_agent
from qa_loop import run_qa_loop

DEV_PASSES = max(1, int(os.getenv("DEVCANVAS_DEV_PASSES", "3")))


class DevCanvasState(TypedDict):
    project_slug: str
    description: str
    prd_path: str
    design_path: str
    sdd_path: str
    code_path: str
    gate_passed: bool
    qa_status: str
    label: str


def _have(slug: str, name: str) -> str:
    """Path of an earlier stage's output, or "" (used by --resume)."""
    path = get_project_dir(slug, create=False) / name
    return str(path) if path.is_file() else ""


async def pm_node(state: DevCanvasState):
    if done := _have(state["project_slug"], "prd.md"):
        print("--- PM: reusing prd.md ---")
        return {"prd_path": done}
    print("--- Running PM Agent ---")
    prd_path = await run_pm_agent(state["project_slug"], state["description"])
    return {"prd_path": prd_path}


async def designer_node(state: DevCanvasState):
    # Once sdd.md exists, adding a design would no longer match it.
    if done := _have(state["project_slug"], "design.md"):
        print("--- Designer: reusing design.md ---")
        return {"design_path": done}
    if _have(state["project_slug"], "sdd.md"):
        return {"design_path": ""}
    print("--- Running Designer Agent ---")
    # Returns "" if the design is skipped or fails; the pipeline carries on either way.
    design_path = await run_designer_agent(state["project_slug"])
    return {"design_path": design_path}


async def architect_node(state: DevCanvasState):
    if done := _have(state["project_slug"], "sdd.md"):
        print("--- Architect: reusing sdd.md ---")
        return {"sdd_path": done}
    print("--- Running Architect Agent ---")
    sdd_path = await run_architect_agent(state["project_slug"])
    return {"sdd_path": sdd_path}


async def developer_node(state: DevCanvasState):
    print("--- Running Developer Agent ---")
    slug = state["project_slug"]
    project = get_project_dir(slug, create=False)
    if (project / "code").is_dir() and not (project / ".developer_state.json").is_file():
        print("Code is already complete; keeping it (including earlier fixes).")
        return {"code_path": str(project / "code")}
    # Each extra pass regenerates only the files that are still rejected or missing.
    for attempt in range(1, DEV_PASSES + 1):
        result = await run_developer_agent_detailed(slug)
        if result.status == "ok":
            return {"code_path": result.code_dir}
        print(f"Developer pass {attempt}/{DEV_PASSES}: {result.error}")
        for path, reasons in result.rejected.items():
            print(f"  rejected {path}: {'; '.join(reasons)}")
    if result.status == "partial" and all(p.lower().endswith(DOC_EXTS) for p in result.missing):
        print(f"Only documentation is missing ({', '.join(result.missing)}); continuing.")
        (project / ".developer_state.json").unlink(missing_ok=True)  # so --resume keeps later fixes
        return {"code_path": result.code_dir}
    print(
        "Stopping: the project is incomplete, so checking or fixing it would only waste tokens.\n"
        f"Run again to retry only the missing files:  python graph_orchestrator.py --resume {slug}"
    )
    return {"code_path": result.code_dir, "label": "failed", "qa_status": "not run"}


async def gate_node(state: DevCanvasState):
    print("--- Running Gate ---")
    report = await run_gate(state["project_slug"])
    print(report.summary())
    for step in report.first_failures():
        out = step.output  # npm prints the real error first and pages of help last
        if len(out) > 3000:
            out = f"{out[:1500]}\n...\n{out[-1500:]}"
        print(f"\n--- {step.key}: {step.command}\n{out}")
    return {"gate_passed": report.passed}


async def fixer_node(state: DevCanvasState):
    print("--- Running Fixer ---")
    # run_fixer_agent raises RuntimeError if the gate still fails after all rounds.
    try:
        code_path = await run_fixer_agent(state["project_slug"])
    except RuntimeError as e:
        print(f"Fixer could not repair the project: {e}")
        print(
            "QA was skipped because the gate does not pass. See fix_log.json in the project folder."
        )
        return {"gate_passed": False, "label": "failed", "qa_status": "not run"}
    return {"gate_passed": True, "code_path": code_path}


async def qa_node(state: DevCanvasState):
    print("--- Running QA (with fix loop) ---")
    label, status = await run_qa_loop(state["project_slug"])
    return {"label": label, "qa_status": status}


workflow = StateGraph(DevCanvasState)

workflow.add_node("pm", pm_node)
workflow.add_node("designer", designer_node)
workflow.add_node("architect", architect_node)
workflow.add_node("developer", developer_node)
workflow.add_node("gate", gate_node)
workflow.add_node("fixer", fixer_node)
workflow.add_node("qa", qa_node)

workflow.add_edge(START, "pm")
workflow.add_edge("pm", "designer")
workflow.add_edge("designer", "architect")
workflow.add_edge("architect", "developer")
workflow.add_conditional_edges(
    "developer",
    lambda s: END if s["label"] == "failed" else "gate",
    {"gate": "gate", END: END},
)
workflow.add_conditional_edges(
    "gate",
    lambda s: "fixer" if not s["gate_passed"] else "qa",
    {"fixer": "fixer", "qa": "qa"},
)
workflow.add_conditional_edges(
    "fixer",
    lambda s: "qa" if s["gate_passed"] else END,
    {"qa": "qa", END: END},
)
workflow.add_edge("qa", END)

app = workflow.compile()


if __name__ == "__main__":
    logging.basicConfig(
        level=logging.WARNING, format="%(asctime)s %(levelname)-7s %(message)s", datefmt="%H:%M:%S"
    )
    logging.getLogger("devcanvas").setLevel(logging.INFO)  # show Fixer / QA progress
    parser = argparse.ArgumentParser(description="Run the DevCanvas pipeline.")
    parser.add_argument(
        "--resume", metavar="SLUG", help="continue an existing project, e.g. outbreak"
    )
    parser.add_argument("--file", metavar="PATH", help="read the description from a text file")
    args = parser.parse_args()

    print("Starting DevCanvas Pipeline")
    if args.resume:
        project_slug, description = args.resume, ""
        if not project_exists(project_slug):
            sys.exit(
                f"No project named {project_slug!r}. Existing: {', '.join(list_projects()) or 'none'}"
            )
        if not _have(project_slug, "prd.md"):
            if not _have(project_slug, "description.txt"):
                sys.exit(
                    "That project stopped before anything was saved; start it again without --resume."
                )
            description = read_project_file(project_slug, "description.txt")
    else:
        project_name = input("Project name (e.g. 'My App'): ")
        project_slug = unique_slug(project_name)
        if args.file:
            description = Path(args.file).read_text(encoding="utf-8-sig").strip()
        else:
            description = input("Describe your software: ").strip()
        if not description:
            sys.exit("The description is empty.")

    initial_state: DevCanvasState = {
        "project_slug": project_slug,
        "description": description,
        "prd_path": "",
        "design_path": "",
        "sdd_path": "",
        "code_path": "",
        "gate_passed": False,
        "qa_status": "",
        "label": "",
    }

    try:
        final_state = asyncio.run(app.ainvoke(initial_state))
    except Exception as e:
        logging.getLogger("devcanvas").debug("pipeline error", exc_info=True)
        sys.exit(
            f"\nPipeline stopped: {e}\nFinished stages are kept. Continue with:  "
            f"python graph_orchestrator.py --resume {project_slug}"
        )

    print(f"\nPipeline finished: {final_state['label'].upper()} (QA: {final_state['qa_status']})")
    print(f"Code is in: {final_state['code_path']}")
