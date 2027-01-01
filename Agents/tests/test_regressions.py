"""Offline regression tests (no model, no network):  cd Agents && python -m pytest tests -q"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import architect_agent as A
import developer_agent as dev
import llm
import pm_agent
import qa_agent
import qa_loop


def test_todo_and_game_rules_are_not_misread():
    assert not A.PLACEHOLDER_RE.search("class Todo(SQLModel)")
    assert A.PLACEHOLDER_RE.search("port: TBD")
    assert not dev.PLACEHOLDER_RE.search("// Todo list")
    assert dev.PLACEHOLDER_RE.search("# TODO: finish")
    prd = "## 6. Functional Requirements\n- FR-01: A cure saves people within 3 cells.\n"
    assert qa_agent.parse_requirements(prd)[0].testable
    _, warnings = pm_agent.validate_prd(
        "## 6. Functional Requirements\n- backups\n", "a backup manager"
    )
    assert not warnings


def test_interfaces_keep_fields():
    big = "# pad\n" * 900
    py = dev.extract_interface("m.py", big + "class G(Base):\n    turn: int = 0\n")
    assert "class G(Base)" in py and "turn: int = 0" in py
    ts = dev.extract_interface(
        "t.ts", "// pad\n" * 900 + "export interface G {\n  turn: number;\n}\n"
    )
    assert "turn: number" in ts


def test_empty_package_marker_is_accepted():
    assert not dev.static_checks("app/__init__.py", "")
    assert dev.static_checks("app/main.py", "")
    assert not dev.FileResult("app/__init__.py").blocked


def test_lockfiles_are_not_planned():
    plan = dev.parse_plan('{"files":[{"path":"a.py"},{"path":"frontend/package-lock.json"}]}')
    assert [f.path for f in plan.files] == ["a.py"]


def test_unrunnable_sdd_commands_are_rejected():
    assert A.command_problem("cd backend && pip install -r requirements.txt") == ""
    assert A.command_problem("npm install && npm run build")
    assert A.command_problem("make test")


def test_provider_settings_are_relaxed():
    kwargs = {"max_tokens": 32000, "temperature": 0.2, "response_format": {}}
    assert (
        llm._relax(kwargs, "max_tokens is too large", "max_tokens")
        and kwargs["max_tokens"] == 16000
    )
    assert (
        llm._relax(kwargs, "temperature unsupported", "max_tokens") and "temperature" not in kwargs
    )
    assert llm._relax(kwargs, "bad request", "max_tokens") and "response_format" not in kwargs
    assert not llm._relax(kwargs, "bad request", "max_tokens")


def test_broken_qa_fix_is_rolled_back(tmp_path):
    (tmp_path / "a.py").write_text("good")
    before = qa_loop._sources(tmp_path)
    (tmp_path / "a.py").write_text("bad")
    (tmp_path / "extra.py").write_text("bad")
    qa_loop._restore(tmp_path, before)
    assert (tmp_path / "a.py").read_text() == "good" and not (tmp_path / "extra.py").exists()


def test_short_restarted_line_is_not_duplicated():
    assert llm._join("x = 1\n@app.po", "@app.post('/a')\n") == "x = 1\n@app.post('/a')\n"
