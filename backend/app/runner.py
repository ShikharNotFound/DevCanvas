"""Runs the CLI pipeline for web projects. Assumes a single API process."""

import asyncio
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path
from uuid import UUID

from app.config import settings
from app.db import async_session
from app.models.project import Project, ProjectStatus
from sqlalchemy import update

AGENTS = Path(__file__).resolve().parents[2] / "Agents"
OUTPUT = Path(os.getenv("DEVCANVAS_OUTPUT_DIR") or AGENTS / "output").resolve()
_slot = asyncio.Semaphore(1)  # one generation at a time; others wait
_tasks: set[asyncio.Task] = set()
_procs: set[subprocess.Popen] = set()
_SKIP = {"node_modules", ".venv", "__pycache__", ".env"}


def slug(project_id: UUID) -> str:
    return f"p-{project_id.hex}"


def _kill(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], capture_output=True)
    else:
        os.killpg(proc.pid, signal.SIGKILL)


def _run(name: str, description: str) -> bool:
    folder = OUTPUT / name
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "description.txt").write_text(description, encoding="utf-8")
    env = {k: v for k, v in os.environ.items() if k not in ("SECRET_KEY", "DATABASE_URL")}
    env.update(DEVCANVAS_OUTPUT_DIR=str(OUTPUT), PYTHONIOENCODING="utf-8")
    log = folder / "pipeline.log"
    with log.open("wb") as out:
        # Popen in a worker thread works on every event loop, including Windows.
        proc = subprocess.Popen(
            [sys.executable, "-u", "graph_orchestrator.py", "--resume", name],
            cwd=AGENTS,
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=out,
            stderr=subprocess.STDOUT,
            start_new_session=os.name != "nt",
        )
        _procs.add(proc)
        try:
            code = proc.wait(timeout=settings.GENERATION_TIMEOUT)
        except subprocess.TimeoutExpired:
            _kill(proc)
            out.write(b"\nStopped: the run exceeded GENERATION_TIMEOUT.\n")
            return False
        finally:
            _procs.discard(proc)
    text = log.read_text(encoding="utf-8", errors="replace")
    return code == 0 and any(f"Pipeline finished: {x}" in text for x in ("VERIFIED", "BUILT"))


async def set_status(project_id: UUID, status: ProjectStatus) -> None:
    async with async_session() as db:
        await db.execute(update(Project).where(Project.id == project_id).values(status=status))
        await db.commit()


async def _job(project_id: UUID, description: str) -> None:
    ok = False
    try:
        async with _slot:
            ok = await asyncio.to_thread(_run, slug(project_id), description)
    finally:
        await set_status(project_id, ProjectStatus.completed if ok else ProjectStatus.failed)


def start(project_id: UUID, description: str) -> None:
    task = asyncio.create_task(_job(project_id, description))
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)


async def recover() -> None:
    """Runs cannot survive a restart, so don't leave them stuck as 'generating'."""
    async with async_session() as db:
        await db.execute(
            update(Project)
            .where(Project.status == ProjectStatus.generating)
            .values(status=ProjectStatus.failed)
        )
        await db.commit()


def shutdown() -> None:
    for proc in list(_procs):
        _kill(proc)


def read_log(project_id: UUID, limit: int = 8000) -> str:
    path = OUTPUT / slug(project_id) / "pipeline.log"
    return path.read_bytes()[-limit:].decode("utf-8", "replace") if path.is_file() else ""


def result(project_id: UUID) -> str:
    """'verified' only if QA proved the requirements; otherwise 'built'."""
    return "verified" if "Pipeline finished: VERIFIED" in read_log(project_id) else "built"


def make_zip(project_id: UUID) -> str | None:
    code = OUTPUT / slug(project_id) / "code"
    if not code.is_dir():
        return None
    fd, target = tempfile.mkstemp(suffix=".zip")
    os.close(fd)
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
        for root, dirs, files in os.walk(code):
            dirs[:] = [d for d in dirs if d not in _SKIP]
            for f in files:
                p = Path(root) / f
                if f not in _SKIP and not p.is_symlink():
                    z.write(p, p.relative_to(code))
    return target


def remove(project_id: UUID) -> None:
    shutil.rmtree(OUTPUT / slug(project_id), ignore_errors=True)
