# graph_orchestrator.py
import asyncio
import logging
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

# Agent entry points
from pm_agent import run_pm_agent
from designer_agent import run_designer_agent
from architect_agent import run_architect_agent
from developer_agent import run_developer_agent
from gate import run_gate
from fixer import run_fixer_agent
from output_store import get_project_dir, unique_slug
from qa_loop import run_qa_loop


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


async def pm_node(state: DevCanvasState):
    print("--- Running PM Agent ---")
    prd_path = await run_pm_agent(state["project_slug"], state["description"])
    return {"prd_path": prd_path}


async def designer_node(state: DevCanvasState):
    print("--- Running Designer Agent ---")
    # Returns "" if the design is skipped or fails; the pipeline carries on either way.
    design_path = await run_designer_agent(state["project_slug"])
    return {"design_path": design_path}


async def architect_node(state: DevCanvasState):
    print("--- Running Architect Agent ---")
    sdd_path = await run_architect_agent(state["project_slug"])
    return {"sdd_path": sdd_path}


async def developer_node(state: DevCanvasState):
    print("--- Running Developer Agent ---")
    code_path = await run_developer_agent(state["project_slug"])
    return {"code_path": code_path}


async def gate_node(state: DevCanvasState):
    print("--- Running Gate ---")
    report = await run_gate(state["project_slug"])
    print(report.summary())
    for step in report.first_failures():
        print(f"\n--- {step.key}: {step.command}\n{step.output[-2500:]}")
    return {"gate_passed": report.passed}


async def fixer_node(state: DevCanvasState):
    print("--- Running Fixer ---")
    # run_fixer_agent raises RuntimeError if the gate still fails after all rounds.
    try:
        code_path = await run_fixer_agent(state["project_slug"])
    except RuntimeError as e:
        print(f"Fixer could not repair the project: {e}")
        print("QA was skipped because the gate does not pass. See fix_log.json in the project folder.")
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
workflow.add_edge("developer", "gate")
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
    logging.basicConfig(level=logging.WARNING, format="%(asctime)s %(levelname)-7s %(message)s", datefmt="%H:%M:%S")
    logging.getLogger("devcanvas").setLevel(logging.INFO)    # show Fixer / QA progress
    print("Starting DevCanvas Pipeline")

    project_name = input("Project name (e.g. 'My App'): ")
    project_slug = unique_slug(project_name)
    description = input("Describe your software: ")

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

    final_state = asyncio.run(app.ainvoke(initial_state))

    print(f"\nPipeline finished: {final_state['label'].upper()} (QA: {final_state['qa_status']})")
    print(f"Code is in: {final_state['code_path']}")