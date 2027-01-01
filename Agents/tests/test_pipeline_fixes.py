"""Offline regression tests (no API key):  python -m pytest Agents/tests -q"""

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import designer_agent
import developer_agent
from gate import resolve_commands
from llm import LLMError, LLMResult, finish_truncated

SDD_COMMANDS = {
    "backend_install": "pip install -r requirements.txt",
    "backend_import_check": 'python -c "import app.main"',
    "frontend_install": "cd frontend && npm ci",
    "frontend_build": "npm run build",
}


def _tree(root: Path, *files: str) -> Path:
    for f in files:
        (root / f).parent.mkdir(parents=True, exist_ok=True)
        (root / f).write_text("x")
    return root


def test_commands_follow_the_generated_tree(tmp_path):
    code = _tree(tmp_path, "backend/requirements.txt", "frontend/package.json")
    got = resolve_commands(SDD_COMMANDS, code)
    assert got["backend_install"] == "cd backend && pip install -r requirements.txt"
    assert got["backend_import_check"] == 'cd backend && python -c "import app.main"'
    assert got["frontend_install"] == "cd frontend && npm install"
    assert got["frontend_build"] == "cd frontend && npm run build"
    assert resolve_commands(got, code) == got


def test_npm_ci_is_replaced_even_with_a_lockfile(tmp_path):
    code = _tree(tmp_path, "frontend/package.json", "frontend/package-lock.json")
    got = resolve_commands({"frontend_install": "cd frontend && npm ci"}, code)
    assert got["frontend_install"] == "cd frontend && npm install"


def test_restarted_line_and_reopened_fence_are_not_duplicated():
    from llm import _join

    assert (
        _join("a = 1\nconst total = su", "const total = sum(x)\n")
        == "a = 1\nconst total = sum(x)\n"
    )
    assert _join("a = 1\n", "```python\nb = 2\n```") == "a = 1\nb = 2"


def test_correct_commands_are_left_alone(tmp_path):
    code = _tree(tmp_path, "requirements.txt", "package.json", "backend/x.py")
    cmds = {"backend_install": "pip install -r requirements.txt", "frontend_install": "npm install"}
    assert resolve_commands(cmds, code) == cmds


def test_npm_prefix_form(tmp_path):
    code = _tree(tmp_path, "frontend/package.json")
    got = resolve_commands({"frontend_install": "npm --prefix frontend ci"}, code)
    assert got["frontend_install"] == "npm --prefix frontend install"


def test_truncated_reply_is_stitched_together():
    whole = "".join(f"const value_{i} = {i};\n" for i in range(300))
    parts = iter([LLMResult(whole[1900:4000], truncated=True), LLMResult(whole[4000:])])

    async def ask(prompt):
        return next(parts)

    res = asyncio.run(finish_truncated(ask, "task", LLMResult(whole[:2000], truncated=True)))
    assert res.text == whole and not res.truncated  # second reply repeated 100 chars


def test_endless_reply_stays_truncated():
    async def ask(prompt):
        return LLMResult("more\n", truncated=True)

    assert asyncio.run(
        finish_truncated(ask, "t", LLMResult("a", truncated=True), rounds=3)
    ).truncated


class CutOffLLM:
    """Fails once by spending the whole limit on reasoning, then answers in two halves."""

    def __init__(self):
        self.limits = []

    async def generate(self, system, user, temperature, json_mode, max_tokens):
        self.limits.append(max_tokens)
        if len(self.limits) == 1:
            raise LLMError("empty response (finish_reason=length)", retryable=True)
        if "<CUT_OFF_TAIL>" in user:
            return LLMResult("    return a + b\n")
        return LLMResult("def add(a, b):\n", truncated=True)


def test_developer_completes_a_cut_off_file(monkeypatch, tmp_path):
    async def no_sleep(_):
        pass

    monkeypatch.setattr(developer_agent.asyncio, "sleep", no_sleep)
    monkeypatch.setenv("LLM_PROVIDER", "echo")
    monkeypatch.setattr(developer_agent, "get_project_dir", lambda slug: tmp_path)
    agent = developer_agent.DeveloperAgent("test-cutoff", auto_approve=True)
    agent.llm = llm = CutOffLLM()
    target = developer_agent.PlannedFile(path="app/util.py")
    result = asyncio.run(agent._generate_file(target))
    assert not result.blocked and result.content == "def add(a, b):\n    return a + b"
    assert llm.limits[1] == 2 * llm.limits[0]


def test_oversized_design_is_trimmed_not_dropped(monkeypatch):
    long = "# Design Document\n\n" + "\n\n".join(
        h + "\n" + "- detail line\n" * 400 for h in designer_agent.REQUIRED_HEADINGS
    )
    fitted = designer_agent._fit(long)
    assert len(fitted) <= designer_agent.MAX_DESIGN_CHARS
    assert not designer_agent._missing(fitted)


def test_resume_rebuilds_files_that_depend_on_a_regenerated_one(monkeypatch, tmp_path):
    monkeypatch.setenv("LLM_PROVIDER", "echo")
    monkeypatch.setattr(developer_agent, "get_project_dir", lambda slug: tmp_path)
    agent = developer_agent.DeveloperAgent("test-resume", auto_approve=True)
    P, R = developer_agent.PlannedFile, developer_agent.FileResult
    agent.plan = developer_agent.Plan(
        files=[
            P(path="crud.py"),
            P(path="main.py", depends_on=["crud.py"]),
            P(path="other.py"),
        ]
    )
    agent.results = {
        p: R(path=p, content="x = 1") for p in ("main.py", "other.py")
    }  # crud.py was blocked
    made = []

    async def generate(target, note="", previous=""):
        made.append(target.path)
        return R(path=target.path, content="x = 2")

    monkeypatch.setattr(agent, "_generate_file", generate)
    asyncio.run(agent._phase_execute())
    assert made == ["crud.py", "main.py"]
