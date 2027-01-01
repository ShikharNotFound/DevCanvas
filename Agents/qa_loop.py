"""
qa_loop.py - QA -> Fixer -> gate -> QA again, then a final label.

    python qa_loop.py [project-slug]

The QA tests are locked, so re-runs cost no QA tokens (unless a broken test has to be rewritten).
DEVCANVAS_QA_FIX_ROUNDS  max QA fix rounds (default 3)
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import sys
from dataclasses import asdict

from filelock import Timeout as LockTimeout
from fixer import _fix_one, run_fixer
from gate import capture_environment, ensure_venv, run_gate
from llm import get_llm
from output_store import (
    find_latest_project,
    get_project_dir,
    project_lock,
    read_project_file,
    safe_write_text,
)
from qa_agent import format_report, run_qa, to_step_results

MAX_QA_FIX_ROUNDS = int(os.getenv("DEVCANVAS_QA_FIX_ROUNDS", "3"))


def _sources(code_dir) -> dict:
    skip = {"node_modules", "dist", "build", "__pycache__", ".venv", ".pytest_cache"}
    return {
        p: p.read_bytes()
        for p in code_dir.rglob("*")
        if p.is_file() and not skip & set(p.relative_to(code_dir).parts)
    }


def _restore(code_dir, before: dict) -> None:
    """Put the sources back exactly as they were (used when a QA fix broke a working build)."""
    for path in _sources(code_dir):
        if path not in before:
            path.unlink(missing_ok=True)
    for path, data in before.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def final_label(gate_passed: bool, qa_status: str) -> str:
    """verified: gate and QA pass. built: gate passes but QA could not prove it. failed: something is broken."""
    if not gate_passed or qa_status == "failed":
        return "failed"
    return "verified" if qa_status == "passed" else "built"


async def run_qa_loop(slug: str) -> tuple[str, str]:
    """-> (final label, QA status)."""
    project_dir = get_project_dir(slug, create=False)
    code_dir = project_dir / "code"
    gate_passed = (await run_gate(slug)).passed
    if not gate_passed:
        print("The gate does not pass, so QA was not run.")
        return "failed", "not run"

    tokens, history, unchanged = [0], [], 0
    report = await run_qa(slug)
    print(format_report(report))
    for round_no in range(1, MAX_QA_FIX_ROUNDS + 1):
        steps = to_step_results(report, code_dir)
        if not steps:  # nothing that is the code's fault
            break
        print(f"--- QA fix round {round_no}/{MAX_QA_FIX_ROUNDS} ---")
        lock = project_lock(slug)
        try:
            lock.acquire(timeout=0)
        except LockTimeout:
            print("Another agent is running for this project.")
            break
        before = _sources(code_dir)
        try:
            bindir = await ensure_venv(project_dir / ".gate_venv")
            environment = await capture_environment(bindir, code_dir)
            for step in steps:  # backend first, then frontend
                entry = await _fix_one(
                    get_llm("fixer"),
                    read_project_file(slug, "sdd.md"),
                    step,
                    code_dir,
                    project_dir,
                    101 + len(history),  # backups go to _fix_backup/round-101, 102, ...
                    tokens,
                    prev_attempts=[e for e in history if e.stack == step.stack],
                    environment=environment,
                )
                history.append(entry)
                print(
                    f"diagnosis: {entry.diagnosis or entry.error}\nchanged: {entry.written + entry.deleted}"
                )
        finally:
            lock.release()
        safe_write_text(
            project_dir, "qa_fix_log.json", json.dumps([asdict(e) for e in history], indent=2)
        )
        if _sources(code_dir) == before:  # rewriting identical files is not a fix
            this_round = history[-len(steps) :]
            if all(e.error and "LLM failed" in e.error for e in this_round):
                print(
                    "The model provider kept failing, so no fix was tried. Run qa_loop.py again later."
                )
                break
            unchanged += 1
            if unchanged >= 2:
                print("The Fixer made no real change twice, so the QA fix loop is stopping.")
                break
            for e in this_round:  # the next attempt sees this in its history
                e.diagnosis = f"CHANGED NOTHING, try a different fix. {e.diagnosis}"[:500]
            continue
        unchanged = 0

        gate_passed = (await run_gate(slug)).passed
        if not gate_passed:  # the QA fix broke the build: let the normal Fixer repair it
            gate_passed = (await run_fixer(slug)).status == "ok"
        if not gate_passed:  # never leave the project worse than QA found it
            _restore(code_dir, before)
            gate_passed = (await run_gate(slug)).passed
            print(
                "The QA fix broke the build and could not be repaired; restored the last working code."
            )
            break
        report = await run_qa(slug)
        print(format_report(report))
    return final_label(gate_passed, report.status), report.status


if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO, format="%(asctime)s %(levelname)-7s %(message)s", datefmt="%H:%M:%S"
    )
    name = sys.argv[1] if len(sys.argv) > 1 else find_latest_project()
    if not name:
        sys.exit("No projects found.")
    label, status = asyncio.run(run_qa_loop(name))
    print(f"\nFinal label: {label.upper()} (QA: {status})")
    sys.exit(0 if label == "verified" else 1)
