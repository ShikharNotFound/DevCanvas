"""
output_store.py - the ONLY place that touches the project output folder.

Every path that comes from a slug, a filename, or an LLM goes through safe_join(),
so nothing can escape OUTPUT_DIR. Writes are atomic.

Requires: pip install filelock
"""

from __future__ import annotations

import hashlib
import os
import re
import shutil
import tempfile
import unicodedata
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from filelock import FileLock

load_dotenv()  # before OUTPUT_DIR is read, so DEVCANVAS_OUTPUT_DIR in .env is honoured

# Default keeps your existing location (next to this file). Override with DEVCANVAS_OUTPUT_DIR.
OUTPUT_DIR: Path = Path(
    os.getenv("DEVCANVAS_OUTPUT_DIR") or (Path(__file__).parent / "output")
).resolve()

SLUG_RE = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$")


# ── Slugs ────────────────────────────────────────────────────────────────────
def slugify(name: str, max_len: int = 48) -> str:
    """Always returns something that matches SLUG_RE. Non-ASCII names get a stable hash suffix."""
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")[:max_len].strip("-")
    if not slug:
        slug = "project-" + hashlib.sha1(name.strip().encode("utf-8")).hexdigest()[:8]
    return slug


def unique_slug(name: str) -> str:
    """slugify() + a numeric suffix if a project with that slug already exists."""
    base = slugify(name, max_len=44)
    candidate, n = base, 2
    while (OUTPUT_DIR / candidate).exists():
        candidate = f"{base}-{n}"
        n += 1
    return candidate


def validate_slug(project_slug: str) -> str:
    if not isinstance(project_slug, str) or not SLUG_RE.fullmatch(project_slug):
        raise ValueError(f"invalid project slug: {project_slug!r}")
    return project_slug


# ── Safe paths & writes ──────────────────────────────────────────────────────
def safe_join(base: Path, *parts: str) -> Path:
    """Join and resolve; raise if the result is not inside `base` (handles .., absolute paths, symlinks)."""
    for p in parts:
        if "\x00" in p:
            raise ValueError("null byte in path")
    base = Path(base).resolve()
    target = base.joinpath(*parts).resolve()
    if not target.is_relative_to(base):
        raise ValueError(f"path escapes {base}: {parts}")
    return target


def safe_write_text(
    base: Path,
    rel_path: str,
    content: str,
    *,
    mode: int = 0o644,
    max_bytes: Optional[int] = None,
) -> Path:
    """Atomic write (temp file + fsync + os.replace) confined to `base`."""
    if max_bytes is not None and len(content.encode("utf-8")) > max_bytes:
        raise ValueError(f"{rel_path}: content exceeds {max_bytes} bytes")
    target = safe_join(base, rel_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(target.parent), prefix=".tmp_")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(content)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(tmp, mode)  # mkstemp creates 0600; generated files should be readable
        os.replace(tmp, target)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise
    return target


def promote_dir(staging: Path, final: Path, keep_backup: bool = True) -> None:
    """Swap `staging` into place as `final`. The previous `final` becomes `<final>.bak` (one generation)."""
    staging, final = Path(staging), Path(final)
    backup = final.with_name(final.name + ".bak")
    if final.exists():
        if keep_backup:
            shutil.rmtree(backup, ignore_errors=True)
            os.replace(final, backup)
        else:
            shutil.rmtree(final)
    os.replace(staging, final)


# ── Projects ─────────────────────────────────────────────────────────────────
def get_project_dir(project_slug: str, create: bool = True) -> Path:
    validate_slug(project_slug)
    path = safe_join(OUTPUT_DIR, project_slug)
    if create:
        path.mkdir(parents=True, exist_ok=True)
    return path


def project_exists(project_slug: str) -> bool:
    try:
        return get_project_dir(project_slug, create=False).is_dir()
    except ValueError:
        return False


def project_lock(project_slug: str) -> FileLock:
    """
    OS-level lock: released automatically if the process dies, so no stale lock files.
    Use:  lock = project_lock(slug); lock.acquire(timeout=0)  (raises filelock.Timeout if held)
    """
    return FileLock(str(get_project_dir(project_slug) / ".agent.lock"))


def save_text(project_slug: str, filename: str, content: str) -> Path:
    return safe_write_text(get_project_dir(project_slug), filename, content)


def save_file_tree(project_slug: str, tree: dict) -> Path:
    """Write {"files": [{"path": ..., "content": ...}]} under <project>/code, safely."""
    code_dir = get_project_dir(project_slug) / "code"
    code_dir.mkdir(parents=True, exist_ok=True)
    for entry in tree.get("files", []):
        if not isinstance(entry, dict) or "path" not in entry or "content" not in entry:
            raise ValueError(f"malformed file entry: {entry!r:.120}")
        safe_write_text(code_dir, entry["path"], entry["content"])
    return code_dir


def list_projects() -> list[str]:
    if not OUTPUT_DIR.is_dir():
        return []
    dirs = [d for d in OUTPUT_DIR.iterdir() if d.is_dir() and SLUG_RE.fullmatch(d.name)]
    return [d.name for d in sorted(dirs, key=lambda d: d.stat().st_mtime, reverse=True)]


def find_latest_project() -> Optional[str]:
    projects = list_projects()
    return projects[0] if projects else None


def read_project_file(project_slug: str, filename: str, max_bytes: Optional[int] = None) -> str:
    project_dir = get_project_dir(project_slug, create=False)
    path = safe_join(project_dir, filename)
    if not path.is_file():
        raise FileNotFoundError(f"{project_slug}/{filename} does not exist")
    if max_bytes is not None and path.stat().st_size > max_bytes:
        raise ValueError(f"{filename} is larger than {max_bytes} bytes")
    return path.read_text(encoding="utf-8")
