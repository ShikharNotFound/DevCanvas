# graph_orchestrator.py
import asyncio
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

# Agent entry points
from pm_agent import run_pm_agent
from architect_agent import run_architect_agent
from developer_agent import run_developer_agent
from gate import run_gate
from fixer import run_fixer_agent
from output_store import get_project_dir, unique_slug
from qa_agent import run_qa


class DevCanvasState(TypedDict):
    project_slug: str
    description: str
    prd_path: str
    sdd_path: str
    code_path: str
    gate_passed: bool
    qa_status: str
    qa_report_path: str


async def pm_node(state: DevCanvasState):
    print("--- Running PM Agent ---")
    prd_path = await run_pm_agent(state["project_slug"], state["description"])
    return {"prd_path": prd_path}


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
    return {"gate_passed": report.passed}


async def fixer_node(state: DevCanvasState):
    print("--- Running Fixer ---")
    # run_fixer_agent raises RuntimeError if the gate still fails after all rounds.
    code_path = await run_fixer_agent(state["project_slug"])
    return {"code_path": code_path}


async def qa_node(state: DevCanvasState):
    print("--- Running QA Agent ---")
    report = await run_qa(state["project_slug"])
    print(f"QA status: {report.status} | {report.summary or report.error or 'see qa_report.json'}")
    return {
        "qa_status": report.status,
        "qa_report_path": str(get_project_dir(state["project_slug"], create=False) / "qa_report.json"),
    }


workflow = StateGraph(DevCanvasState)

workflow.add_node("pm", pm_node)
workflow.add_node("architect", architect_node)
workflow.add_node("developer", developer_node)
workflow.add_node("gate", gate_node)
workflow.add_node("fixer", fixer_node)
workflow.add_node("qa", qa_node)

workflow.add_edge(START, "pm")
workflow.add_edge("pm", "architect")
workflow.add_edge("architect", "developer")
workflow.add_edge("developer", "gate")
workflow.add_conditional_edges(
    "gate",
    lambda s: "fixer" if not s["gate_passed"] else "qa",
    {"fixer": "fixer", "qa": "qa"},
)
workflow.add_edge("fixer", "qa")
workflow.add_edge("qa", END)

app = workflow.compile()


if __name__ == "__main__":
    print("Starting DevCanvas Pipeline")

    project_name = input("Project name (e.g. 'My App'): ")
    project_slug = unique_slug(project_name)
    description = input("Describe your software: ")

    initial_state: DevCanvasState = {
        "project_slug": project_slug,
        "description": description,
        "prd_path": "",
        "sdd_path": "",
        "code_path": "",
        "gate_passed": False,
        "qa_status": "",
        "qa_report_path": "",
    }

    final_state = asyncio.run(app.ainvoke(initial_state))

    print("\nâœ… Pipeline Complete!")
    print(f"Final code is in: {final_state['code_path']}")
    print(f"QA status: {final_state['qa_status']} (report: {final_state['qa_report_path']})")
