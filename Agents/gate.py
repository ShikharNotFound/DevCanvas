"""
gate.py - DevCanvas execution gate.

Runs the commands from the SDD's "### 10.7 Commands" block against <project>/code and reports
what actually happens: install, import check, tests, type check, build,
and a static styling check. Nothing here uses an LLM.

    python gate.py [project-slug]          # prints a summary, writes <project>/gate_report.json

Design notes
- Backend steps run inside a throwaway virtualenv (<project>/.gate_venv), never your global Python.
- Commands are parsed with shlex and run WITHOUT a shell. Only an allow-list of programs is accepted,
  plus an optional leading `cd <subdir> &&` and `NAME=value` prefixes. Anything else is an error step.
- Host secrets (anything whose env name contains KEY/TOKEN/SECRET/PASSWORD/CREDENTIAL) are removed
  from the child environment.
- This is NOT a sandbox: generated code and npm packages still run with your user's permissions.
  Run it in a container or VM if you do not trust the model's output.
- CI=true is set so vitest/jest run once instead of sitting in watch mode.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Optional

from output_store import get_project_dir, read_project_file, safe_join, safe_write_text

# ── Configuration ────────────────────────────────────────────────────────────
STACKS: dict[str, list[str]] = {
    "backend": ["backend_install", "backend_import_check", "backend_test"],
    "frontend": [
        "frontend_install",
        "frontend_typecheck",
        "frontend_test",
        "frontend_build",
        "frontend_style_check",
    ],
}


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, default))
    except ValueError:
        return default


INSTALL_TIMEOUT_S = _env_int("DEVCANVAS_GATE_INSTALL_TIMEOUT", 900)
STEP_TIMEOUT_S = _env_int("DEVCANVAS_GATE_STEP_TIMEOUT", 300)
MAX_OUTPUT_CHARS = 8_000
HEAD_CHARS = 1_500

ALLOWED_PROGRAMS = {"python", "python3", "py", "pip", "pip3", "pytest", "npm", "npx", "node"}
DENIED_ENV_NAMES = {
    "PATH",
    "PYTHONHOME",
    "NODE_OPTIONS",
    "LD_PRELOAD",
    "LD_LIBRARY_PATH",
    "DYLD_INSERT_LIBRARIES",
    "COMSPEC",
}
SECRET_ENV_RE = re.compile(r"(?i)(key|token|secret|passw|credential)")
SHELL_TOKENS = {"&&", "||", ";", "|", "&", ">", ">>", "<", "2>&1"}

NO_TESTS_RE = re.compile(r"no test files found|no tests ran|collected 0 items|no tests found", re.I)
ANSI_RE = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]")
PATH_RE = re.compile(
    r"(?<![\w/\\.@-])((?:[A-Za-z]:)?[\w@./\\-]+\.(?:py|tsx|ts|jsx|js|mjs|cjs|json|toml|html|css|ya?ml|cfg|ini))\b"
)
IGNORED_PARTS = ("node_modules", "site-packages", ".gate_venv", ".venv", "__pycache__", "/dist/")

# If an older SDD lacks a type-check command, use this when the frontend has a tsconfig.
DEFAULT_TYPECHECK = "cd frontend && npx tsc --noEmit"


class GateError(RuntimeError):
    """Problem with the gate setup or a command (not a failing test)."""


# ── Result types ─────────────────────────────────────────────────────────────
@dataclass
class StepResult:
    key: str
    stack: str
    command: str = ""
    status: str = "skipped"  # passed | failed | timeout | error | skipped | blocked
    exit_code: Optional[int] = None
    seconds: float = 0.0
    output: str = ""  # trimmed, ANSI stripped
    reason: str = ""  # why skipped / blocked / error
    suspect_files: list[str] = field(default_factory=list)

    @property
    def is_failure(self) -> bool:
        return self.status in ("failed", "timeout", "error")


@dataclass
class GateReport:
    steps: list[StepResult] = field(default_factory=list)
    commands: dict = field(default_factory=dict)
    error: Optional[str] = None
    environment: str = ""

    @property
    def passed(self) -> bool:
        if self.error:
            return False
        # The static check alone does not show that anything works.
        ran = [s for s in self.steps if s.status == "passed" and s.key != "frontend_style_check"]
        return bool(ran) and not any(s.is_failure or s.status == "blocked" for s in self.steps)

    def first_failures(self) -> list[StepResult]:
        """The first failing step of each stack: later steps depend on it, so that is what to fix."""
        seen: set[str] = set()
        out = []
        for s in self.steps:
            if s.is_failure and s.stack not in seen:
                seen.add(s.stack)
                out.append(s)
        return out

    def summary(self) -> str:
        if self.error:
            return f"GATE ERROR: {self.error}"
        icon = {
            "passed": "PASS",
            "failed": "FAIL",
            "timeout": "TIME",
            "error": "ERR ",
            "skipped": "skip",
            "blocked": "blkd",
        }
        lines = [f"{'PASSED' if self.passed else 'NOT PASSED'}"]
        for s in self.steps:
            extra = f"  ({s.reason})" if s.reason else ""
            lines.append(f"  [{icon.get(s.status, s.status)}] {s.key:<22} {s.seconds:6.1f}s{extra}")
        return "\n".join(lines)

    def to_dict(self) -> dict:
        return {
            "passed": self.passed,
            "error": self.error,
            "commands": self.commands,
            "steps": [asdict(s) for s in self.steps],
            "environment": self.environment,
        }


# ── Parsing the SDD ──────────────────────────────────────────────────────────
def parse_commands(sdd: str) -> dict[str, Optional[str]]:
    """Read the yaml block under '### 10.7 Commands'. No PyYAML needed: it is plain `key: value` lines."""
    start = sdd.find("### 10.7")
    if start == -1:
        raise GateError("SDD has no '### 10.7 Commands' section")
    block = re.search(r"```ya?ml[^\n]*\n(.*?)```", sdd[start:], re.S)
    if not block:
        raise GateError("section 10.7 has no ```yaml block")
    cmds: dict[str, Optional[str]] = {}
    for raw in block.group(1).splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        key, sep, val = line.partition(":")
        if not sep:
            continue
        val = val.strip()
        if len(val) >= 2 and val[0] in "'\"" and val[0] == val[-1] and val[0] not in val[1:-1]:
            val = val[1:-1]
        cmds[key.strip()] = None if val.lower() in ("", "none", "null", "~") else val
    return cmds


def parse_command(cmd: str, code_dir: Path) -> tuple[Path, dict[str, str], list[str]]:
    """-> (cwd, env overrides, argv). Raises GateError for anything outside the allowed shape."""
    try:
        tokens = shlex.split(cmd, posix=True)
    except ValueError as e:
        raise GateError(f"cannot parse command: {e}") from e

    cwd = code_dir
    if len(tokens) >= 3 and tokens[0] == "cd" and tokens[2] == "&&":
        try:
            cwd = safe_join(code_dir, tokens[1])
        except ValueError as e:
            raise GateError(f"unsafe cd target: {e}") from e
        if not cwd.is_dir():
            raise GateError(f"cd target does not exist: {tokens[1]}")
        tokens = tokens[3:]

    env: dict[str, str] = {}
    while tokens and re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*=.*", tokens[0]):
        name, _, value = tokens.pop(0).partition("=")
        if name.upper() in DENIED_ENV_NAMES:
            raise GateError(f"setting {name} is not allowed")
        env[name] = value

    if not tokens:
        raise GateError("empty command")
    if any(t in SHELL_TOKENS for t in tokens):
        raise GateError("shell operators are not supported (only a leading `cd dir &&`)")
    exe = tokens[0]
    if "/" in exe or "\\" in exe:
        raise GateError(f"use a bare program name, not a path: {exe}")
    if exe.lower().removesuffix(".exe") not in ALLOWED_PROGRAMS:
        raise GateError(
            f"program not allowed: {exe} (allowed: {', '.join(sorted(ALLOWED_PROGRAMS))})"
        )
    return cwd, env, tokens


_LEADING_CD_RE = re.compile(r"^\s*cd\s+\S+\s*&&")
_PART_MARKERS = {
    "backend": ("requirements.txt", "pyproject.toml", "setup.py"),
    "frontend": ("package.json",),
}


def resolve_commands(
    commands: dict[str, Optional[str]], code_dir: Path
) -> dict[str, Optional[str]]:
    """
    Fit the SDD's commands to what was actually generated. The Architect often writes them as if they
    run inside backend/ or frontend/ (`pip install -r requirements.txt`), and asks for `npm ci`
    although there is no lockfile at first
    and the Fixer later edits package.json. No fix to the project's code can repair either.
    """
    fixed: dict[str, Optional[str]] = {}
    for key, cmd in commands.items():
        part = key.split("_", 1)[0]
        markers = _PART_MARKERS.get(part)
        if cmd and markers:
            sub = code_dir / part
            in_subfolder = any((sub / m).is_file() for m in markers) and not any(
                (code_dir / m).is_file() for m in markers
            )
            # A command that already names the folder (cd, --prefix, a path) is left alone.
            if (
                in_subfolder
                and not _LEADING_CD_RE.match(cmd)
                and not re.search(rf"\b{part}\b", cmd)
            ):
                cmd = f"cd {part} && {cmd}"
            if key == "frontend_install":
                # Always `install`: even once a lockfile exists, `ci` fails as soon as the Fixer edits package.json.
                cmd = re.sub(
                    r"\bnpm((?:\s+--prefix[=\s]+\S+)?)\s+(?:ci|clean-install)\b",
                    r"npm\1 install",
                    cmd,
                )
        fixed[key] = cmd
    return fixed


def _requirements_hash(code_dir: Path) -> str:
    """Changes when the project's Python dependency files change."""
    h = hashlib.sha256(GATE_PYTHON.encode())
    for p in sorted(code_dir.rglob("*")):
        rel = p.relative_to(code_dir)
        if {"node_modules", ".venv", "venv"} & set(rel.parts) or not p.is_file():
            continue
        if p.name == "pyproject.toml" or (p.name.startswith("requirements") and p.suffix == ".txt"):
            h.update(rel.as_posix().encode() + p.read_bytes())
    return h.hexdigest()


# ── Environment ──────────────────────────────────────────────────────────────
def _venv_bin(venv: Path) -> Path:
    return venv / ("Scripts" if os.name == "nt" else "bin")


GATE_PYTHON = os.getenv(
    "DEVCANVAS_GATE_PYTHON", "3.12"
)  # the Python the generated project is checked with


def _venv_python_version(venv: Path) -> Optional[str]:
    """'3.12' from the venv's pyvenv.cfg (stdlib venv writes `version`, uv writes `version_info`)."""
    try:
        text = (venv / "pyvenv.cfg").read_text(encoding="utf-8")
    except OSError:
        return None
    m = re.search(r"(?m)^version(?:_info)?\s*=\s*(\d+)\.(\d+)", text)
    return f"{m.group(1)}.{m.group(2)}" if m else None


async def ensure_venv(venv: Path) -> Path:
    bindir = _venv_bin(venv)
    py = bindir / ("python.exe" if os.name == "nt" else "python")
    if py.exists():
        if _venv_python_version(venv) == GATE_PYTHON:
            return bindir
        shutil.rmtree(venv, ignore_errors=True)  # built with a different Python: start over

    uv = shutil.which("uv")
    if uv:  # uv downloads the right Python by itself
        cmd = [uv, "venv", "--seed", "--python", GATE_PYTHON, str(venv)]
    elif shutil.which(f"python{GATE_PYTHON}"):  # e.g. python3.12 on Linux / macOS
        cmd = [shutil.which(f"python{GATE_PYTHON}"), "-m", "venv", str(venv)]
    elif os.name == "nt" and shutil.which("py"):  # Windows launcher
        cmd = ["py", f"-{GATE_PYTHON}", "-m", "venv", str(venv)]
    else:
        raise GateError(
            f"Python {GATE_PYTHON} not found. Run:  pip install uv   (it downloads Python {GATE_PYTHON} for you)"
        )
    r = await asyncio.to_thread(subprocess.run, cmd, capture_output=True, text=True, timeout=600)
    if r.returncode != 0:
        raise GateError(
            f"could not create Python {GATE_PYTHON} virtualenv: {(r.stderr or r.stdout).strip()[:300]}"
        )
    return bindir


async def capture_environment(bindir: Path, cwd: Path) -> str:
    """Facts the Fixer must see: interpreter, node and installed Python packages."""
    env = build_env(bindir, {})
    parts = []
    for label, argv in (
        ("python", ["python", "--version"]),
        ("node", ["node", "--version"]),
        ("installed python packages", ["python", "-m", "pip", "list", "--format=freeze"]),
    ):
        exe = resolve_program(argv[0], env)
        if not exe:
            parts.append(f"{label}: not found")
            continue
        try:
            code, out, _ = await run_process([exe, *argv[1:]], cwd, env, 120)
        except (OSError, asyncio.TimeoutError):
            parts.append(f"{label}: could not run")
            continue
        parts.append(f"{label}: {out.strip()[:3000]}")
    return "\n".join(parts)


def build_env(bindir: Path, overrides: dict[str, str]) -> dict[str, str]:
    env = {k: v for k, v in os.environ.items() if not SECRET_ENV_RE.search(k)}
    env.pop("PYTHONHOME", None)
    env["PATH"] = str(bindir) + os.pathsep + os.environ.get("PATH", "")
    env["VIRTUAL_ENV"] = str(bindir.parent)
    env.update(
        {
            "PYTHONUNBUFFERED": "1",
            "PYTHONDONTWRITEBYTECODE": "1",
            "PYTHONUTF8": "1",
            "CI": "true",
            "NO_COLOR": "1",
            "FORCE_COLOR": "0",
            "npm_config_fund": "false",
            "npm_config_audit": "false",
            "npm_config_update_notifier": "false",
        }
    )
    env.update(overrides)
    return env


def resolve_program(name: str, env: dict[str, str]) -> Optional[str]:
    base = name.lower().removesuffix(".exe")
    for cand in {"python3": ["python3", "python"], "py": ["python"], "pip3": ["pip3", "pip"]}.get(
        base, [base]
    ):
        found = shutil.which(cand, path=env["PATH"])
        if found:
            return found
    return None


# ── Running one process ──────────────────────────────────────────────────────
def _kill_tree(proc: asyncio.subprocess.Process) -> None:
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
        else:
            import signal

            os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
    except (ProcessLookupError, PermissionError, OSError):
        try:
            proc.kill()
        except ProcessLookupError:
            pass


async def _pump(stream: asyncio.StreamReader, buf: bytearray) -> None:
    while True:
        chunk = await stream.read(65536)
        if not chunk:
            return
        buf.extend(chunk)
        if len(buf) > 4_000_000:  # runaway output: keep the tail only
            del buf[:2_000_000]


async def run_process(
    argv: list[str], cwd: Path, env: dict[str, str], timeout: float
) -> tuple[Optional[int], str, bool]:
    """-> (exit code or None, combined output, timed_out)."""
    kwargs: dict = (
        {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP}
        if os.name == "nt"
        else {"start_new_session": True}
    )
    proc = await asyncio.create_subprocess_exec(
        *argv,
        cwd=str(cwd),
        env=env,
        stdin=asyncio.subprocess.DEVNULL,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        **kwargs,
    )
    buf = bytearray()
    pump = asyncio.create_task(_pump(proc.stdout, buf))  # type: ignore[arg-type]
    timed_out = False
    try:
        try:
            await asyncio.wait_for(proc.wait(), timeout)
        except asyncio.TimeoutError:
            timed_out = True
            _kill_tree(proc)
            try:
                await asyncio.wait_for(proc.wait(), 10)
            except asyncio.TimeoutError:
                pass
        try:
            await asyncio.wait_for(pump, 5)  # a grandchild holding the pipe open must not hang us
        except asyncio.TimeoutError:
            pump.cancel()
    except asyncio.CancelledError:  # Ctrl+C: don't leave the command running
        _kill_tree(proc)
        pump.cancel()
        raise
    text = ANSI_RE.sub("", buf.decode("utf-8", errors="replace")).replace("\r\n", "\n")
    return (None if timed_out else proc.returncode), text, timed_out


def trim_output(text: str) -> str:
    text = text.strip()
    if len(text) <= MAX_OUTPUT_CHARS:
        return text
    tail = MAX_OUTPUT_CHARS - HEAD_CHARS
    return (
        f"{text[:HEAD_CHARS]}\n...[{len(text) - MAX_OUTPUT_CHARS} chars omitted]...\n{text[-tail:]}"
    )


def find_suspect_files(output: str, code_dir: Path, cwd: Path, limit: int = 8) -> list[str]:
    """Project files mentioned in the error output, in order of first mention."""
    found: list[str] = []
    root = code_dir.resolve()
    for m in PATH_RE.finditer(output):
        raw = m.group(1).replace("\\", "/")
        if any(part in raw or part in f"/{raw}/" for part in IGNORED_PARTS):
            continue
        p = Path(raw)
        for cand in ([p] if p.is_absolute() else [cwd / p, code_dir / p]):
            try:
                cand = cand.resolve()
                rel = cand.relative_to(root).as_posix()
            except (ValueError, OSError):
                continue
            if (
                cand.is_file()
                and rel not in found
                and not any(x in f"/{rel}/" for x in IGNORED_PARTS)
            ):
                found.append(rel)
                break
        if len(found) >= limit:
            break
    return found


# ── Static styling check ─────────────────────────────────────────────────────
# Tailwind classes without Tailwind break nothing that install, tsc, tests or build can see.
TAILWIND_CLASS_RE = re.compile(
    r"^(?:(?:sm|md|lg|xl|2xl|hover|focus|active|disabled|dark):)*-?(?:"
    r"(?:p|m)[trblxy]?-\d+(?:\.5)?|(?:gap|space-[xy])-\d+|(?:w|h)-(?:\d+|full|screen)|max-w-(?:xs|sm|md|lg|xl|\[.+\])|"
    r"(?:bg|text|border)-(?:white|black|[a-z]+-\d{2,3}|\[.+\])(?:/\d+)?|text-(?:xs|sm|base|lg|[2-6]?xl|center)|"
    r"font-(?:medium|semibold|bold)|rounded-(?:sm|md|lg|xl|full|\[.+\])|shadow-(?:xs|sm|md|lg|xl)|"
    r"items-(?:center|start|end)|justify-(?:center|between|start|end)|flex-(?:col|row|1|wrap)|"
    r"(?:scale|opacity|z|duration)-\d+|inset-0|transition-(?:all|colors|opacity|transform))$"
)
CLASS_ATTR_RE = re.compile(r"\bclass(?:Name)?\s*=\s*")
MIN_UNSTYLED_CLASSES = 3  # one or two look-alike names are not proof


def _class_values(source: str):
    """The text of every className value: a quoted string, or a whole {...} expression."""
    for m in CLASS_ATTR_RE.finditer(source):
        i = m.end()
        opener = source[i : i + 1]
        if opener in ("'", '"'):
            end = source.find(opener, i + 1)
            yield source[i + 1 : end]
        elif opener == "{":
            depth = 0
            for j in range(i, len(source)):
                depth += {"{": 1, "}": -1}.get(source[j], 0)
                if depth == 0:
                    yield source[i + 1 : j]
                    break


def _tailwind_configured(frontend: Path, css: str) -> bool:
    index = frontend / "index.html"
    if index.is_file() and "cdn.tailwindcss.com" in index.read_text(
        encoding="utf-8", errors="replace"
    ):
        return True
    try:
        pkg = json.loads((frontend / "package.json").read_text(encoding="utf-8"))
        deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
    except (OSError, ValueError):
        return False
    if "tailwindcss" not in deps:
        return False
    if "@tailwindcss/vite" in deps:  # v4, Vite plugin
        wired = any(
            "@tailwindcss/vite" in p.read_text(encoding="utf-8", errors="replace")
            for p in frontend.glob("vite.config.*")
        )
    else:  # PostCSS (v3 or v4)
        wired = any(frontend.glob("postcss.config.*")) or "postcss" in pkg
    return wired and bool(re.search(r"""@tailwind\s|@import\s+["']tailwindcss""", css))


def check_styles(code_dir: Path) -> tuple[str, str, list[str]]:
    """-> (status, message, suspect files)."""
    frontend = (
        code_dir / "frontend" if (code_dir / "frontend" / "package.json").is_file() else code_dir
    )

    def files(*suffixes: str) -> list[Path]:
        return [
            p
            for p in sorted(frontend.rglob("*"))
            if p.suffix in suffixes
            and p.is_file()
            and not {"node_modules", "dist", "build"} & set(p.relative_to(frontend).parts)
        ]

    sources = files(".tsx", ".jsx")
    if not sources:
        return "skipped", "no .tsx or .jsx files", []
    css = "\n".join(p.read_text(encoding="utf-8", errors="replace") for p in files(".css", ".scss"))
    if _tailwind_configured(frontend, css):
        return "passed", "", []

    own = set(re.findall(r"\.([A-Za-z_][\w-]*)", css))  # hand-written classes are fine
    unstyled: set[str] = set()
    suspects: list[str] = []
    lines: list[str] = []
    for path in sources:
        text = path.read_text(encoding="utf-8", errors="replace")
        tokens = {
            t for value in _class_values(text) for t in re.split(r"""[\s'"`{}()?$,]+""", value)
        }
        found = sorted(t for t in tokens - own if TAILWIND_CLASS_RE.match(t))
        if found:
            rel = path.relative_to(code_dir).as_posix()
            unstyled.update(found)
            suspects.append(rel)
            lines.append(f"  {rel}: {' '.join(found[:8])}")
    if len(unstyled) < MIN_UNSTYLED_CLASSES:
        return "passed", "", []
    message = (
        f"Error: {len(unstyled)} Tailwind classes are used, but Tailwind is not set up, so they have no effect.\n"
        + "\n".join(lines)
        + "\nFix: follow the styling choice in the SDD. Either set up Tailwind completely (dependency, build config "
        "and CSS import) or replace these classes with rules in the project's CSS."
    )
    return "failed", message, suspects


# ── The runner ───────────────────────────────────────────────────────────────
async def _ensure_pytest(cwd: Path, env: dict[str, str]) -> None:
    """The test runner is the gate's job; a requirements.txt that forgets it is not a code bug."""
    py = resolve_program("python", env)
    if not py:
        return
    code, _out, _t = await run_process([py, "-c", "import pytest"], cwd, env, 60)
    if code != 0:
        await run_process([py, "-m", "pip", "install", "-q", "pytest"], cwd, env, INSTALL_TIMEOUT_S)


async def _run_stack(
    stack: str, keys: list[str], commands: dict, code_dir: Path, bindir: Path
) -> list[StepResult]:
    results: list[StepResult] = []
    blocked_by: Optional[str] = None
    for key in keys:
        cmd = commands.get(key)
        step = StepResult(key=key, stack=stack, command=cmd or "")
        results.append(step)
        if blocked_by:
            step.status, step.reason = "blocked", f"blocked by {blocked_by}"
            continue
        if key == "frontend_style_check":
            step.status, message, step.suspect_files = check_styles(code_dir)
            if step.is_failure:
                step.output, step.reason = message, "Tailwind classes without Tailwind"
            else:
                step.reason = message
            continue
        if not cmd:
            step.reason = "no command in SDD 10.7"
            continue
        started = time.monotonic()
        try:
            cwd, overrides, argv = parse_command(cmd, code_dir)
            env = build_env(bindir, overrides)
            base = argv[0].lower().removesuffix(".exe")
            # Never fall through to a globally installed pytest / pip: it would test the wrong environment.
            if base == "pytest":
                argv = ["python", "-m", "pytest", *argv[1:]]
            elif base in ("pip", "pip3"):
                argv = ["python", "-m", "pip", *argv[1:]]
            if "pytest" in argv[1:3]:
                await _ensure_pytest(cwd, env)
            exe = resolve_program(argv[0], env)
            if exe is None:
                raise GateError(f"program not found on PATH: {argv[0]}")
            argv[0] = exe
            timeout = INSTALL_TIMEOUT_S if key.endswith("_install") else STEP_TIMEOUT_S
            code, out, timed_out = await run_process(argv, cwd, env, timeout)
        except GateError as e:
            step.status, step.reason, step.output = "error", str(e), str(e)
            step.seconds = time.monotonic() - started
            blocked_by = key
            continue
        except OSError as e:
            step.status, step.reason, step.output = "error", f"could not start: {e}", str(e)
            step.seconds = time.monotonic() - started
            blocked_by = key
            continue

        step.seconds, step.exit_code, step.output = (
            time.monotonic() - started,
            code,
            trim_output(out),
        )
        if timed_out:
            step.status, step.reason = "timeout", f"timed out after {timeout}s"
        elif code == 0:
            step.status = "passed"
        elif key.endswith("_test") and NO_TESTS_RE.search(out):
            step.status, step.reason = "failed", "no tests found"
        else:
            step.status = "failed"
        if step.is_failure:
            step.suspect_files = find_suspect_files(out, code_dir, cwd)
            blocked_by = key
    return results


async def run_gate(project_slug: str, stacks: Optional[list[str]] = None) -> GateReport:
    project_dir = get_project_dir(project_slug, create=False)
    code_dir = project_dir / "code"
    report = GateReport()
    try:
        if not code_dir.is_dir():
            raise GateError(f"{code_dir} does not exist. Run the Developer first.")
        commands = parse_commands(read_project_file(project_slug, "sdd.md"))
        if (
            "frontend_typecheck" not in commands
            and (code_dir / "frontend" / "tsconfig.json").is_file()
        ):
            commands["frontend_typecheck"] = DEFAULT_TYPECHECK
        commands = resolve_commands(commands, code_dir)
        report.commands = commands
        # A reused venv would still hold packages that were removed from (or never listed in) requirements.
        venv = project_dir / ".gate_venv"
        stamp, wanted_hash = venv / ".req_hash", _requirements_hash(code_dir)
        if venv.exists() and (
            not stamp.is_file() or stamp.read_text(encoding="utf-8") != wanted_hash
        ):
            shutil.rmtree(venv, ignore_errors=True)
        bindir = await ensure_venv(venv)
        stamp.write_text(wanted_hash, encoding="utf-8")
        wanted = [s for s in STACKS if stacks is None or s in stacks]
        per_stack = await asyncio.gather(
            *(_run_stack(s, STACKS[s], commands, code_dir, bindir) for s in wanted)
        )
        report.steps = [step for group in per_stack for step in group]

        if any(s.is_failure for s in report.steps):
            report.environment = await capture_environment(bindir, code_dir)
    except (GateError, FileNotFoundError) as e:
        report.error = str(e)
    safe_write_text(project_dir, "gate_report.json", json.dumps(report.to_dict(), indent=2))
    return report


# ── CLI ──────────────────────────────────────────────────────────────────────
def _main() -> None:
    from output_store import find_latest_project

    slug = sys.argv[1] if len(sys.argv) > 1 else find_latest_project()
    if not slug:
        print("No projects found.")
        sys.exit(1)
    report = asyncio.run(run_gate(slug))
    print(report.summary())
    for s in report.first_failures():
        print(f"\n--- {s.key}: {s.command}\n{s.output[-2500:]}")
        if s.suspect_files:
            print(f"suspect files: {', '.join(s.suspect_files)}")
    sys.exit(0 if report.passed else 1)


if __name__ == "__main__":
    _main()
