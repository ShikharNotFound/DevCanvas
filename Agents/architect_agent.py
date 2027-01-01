import asyncio
import os
import re
import shlex

from designer_agent import design_block
from dotenv import load_dotenv
from gate import ALLOWED_PROGRAMS, SHELL_TOKENS, parse_commands
from llm import get_llm, with_retry
from output_store import read_project_file, save_text

load_dotenv()

MAX_PRD_CHARS = 25_000
MAX_SDD_ATTEMPTS = 7  # TRIES
# Must stay below the Developer's limit (DEVCANVAS_MAX_SDD_CHARS), which rejects longer SDDs outright.
MAX_SDD_CHARS = int(os.getenv("DEVCANVAS_MAX_SDD_CHARS", "25000")) - 1000
ARCHITECT_MAX_TOKENS = int(os.getenv("ARCHITECT_MAX_TOKENS", "12000"))

ARCHITECT_SYSTEM_PROMPT = """
You are a senior software architect. Given a Product Requirements Document (PRD), produce a System Design Document (SDD) in Markdown.

The SDD is the single source of truth for every developer and every automated check that follows. Anything that more than one file must agree on (ports, names, shapes, versions, commands) MUST be fixed here, once, in Section 10. Never leave such a detail for the implementer to decide.

Use this exact structure and these exact headings:

# System Design Document

## 1. Overview
2-4 sentences. What's being built, architectural style, main components.

## 2. Technology Stack
Table: Category | Technology | Why
Include only relevant categories (Frontend, Backend, Database, Auth, Hosting, etc.).
For frontend projects involving graphics, animation, or games: default to Three.js / @react-three/fiber (R3F) or Canvas 2D with pseudo-3D transforms, plus GSAP for motion, unless the PRD explicitly requests a flat 2D stack.

## 3. File & Folder Structure
Text tree showing the recommended project layout. Include real filenames. Every file that Section 10 refers to must appear here.
Follow each framework's real conventions: for example, with Vite the index.html lives in the frontend project root next to vite.config, NOT in public/, and the entry file is the one index.html points to.
For 3D/pseudo-3D projects: plan a `src/scene/` or `src/canvas/` folder with components/hooks for Three.js/R3F or Canvas 2D, plus a `src/hooks/useGameLoop.ts` or similar for the render loop. Keep shaders in `src/shaders/` if used.

## 4. Data Model
For each entity: name, purpose, fields with types, relationships.

## 5. API Endpoints
For each endpoint:
- Method + path (e.g., POST /api/v1/tasks)
- Purpose
- Request body
- Response body
- Status codes
- Auth required (yes/no)

## 6. Core User Flows
For the 2-3 most important flows, describe the sequence of operations (client → API → DB → response).

## 7. Authentication & Authorization
How users authenticate and how access is controlled. Justify the choice.

## 8. External Dependencies
Third-party services and why they're needed.

## 9. Architectural Decisions
3-5 key decisions with brief justifications.

## 10. Contracts
Exact, binding facts. Use exactly these subsections:

### 10.1 Pinned Versions
Table: Package | Minimum version (for example >=1.2). Include the language runtime and every framework and major library (for example Python, FastAPI, pydantic, SQLModel, uvicorn, Node, React, Vite, the Vite React plugin, the test runners). Use real, mutually compatible versions.

### 10.2 Ports & URLs
Table: Service | Port | Base URL. Include backend, frontend dev server, database, and any proxy. Also state the API prefix (for example /api/v1).

### 10.3 Environment Variables
Table: Name | Used by | Example value | Required (yes/no). List every variable any file reads. Names here are final.

### 10.4 Module & Import Conventions
- The working directory each part runs from (for example backend/).
- The Python import root (for example `from app.models import Task` when run from backend/).
- The exact app entrypoint (for example `app.main:app`).
- Frontend path style (relative vs alias) and file extension rules (.jsx or .tsx).

### 10.5 API Schemas
For every endpoint in Section 5, one JSON example of the request body and one of the response body, using the exact field names and types. State the error response shape once.

### 10.6 Module Interfaces
For every file that another file imports, list its exports with exact names and signatures:
- Backend: module path | exported names | function signatures (name, parameters, return type).
- Frontend: module path | exported names | for hooks, the exact names of the returned values and functions; for components, the exact props.
Signatures only. No bodies.
When there is a backend it owns the game state: do NOT define any window test hook, and list for each hook function the endpoint it calls.
ONLY when the project has NO backend (all rules run in the browser), for canvas, game or other real-time frontends also require a test hook `window.__qa`, set by the entry module:
`getState()` returns a plain copy of the live state and `setState(partial)` overwrites parts of it. List the exact
field names. All timing must use requestAnimationFrame, setTimeout, Date.now or performance.now.
For pseudo-3D/3D frontends: export a `useScene` or `useGameLoop` hook returning `{ canvasRef, start, stop, state }` and a `<Canvas />` or `<Scene />` component accepting `{ onReady, onError }` props. The QA layer can use these for automated testing.

### 10.7 Commands
One fenced block, language tag `yaml`, with exactly these keys. Use the value `none` only if a step truly does not apply. Every command must run from the project root and work on a clean checkout: start it with `cd backend && ` or
`cd frontend && ` when that part lives in a subfolder. There is no lockfile, so use `npm install`, never `npm ci`.
```yaml
backend_install: <command>
backend_import_check: <command that imports the app entrypoint and exits 0 on success>
backend_test: <command>
backend_run: <command>
frontend_install: <command>
frontend_typecheck: <command, for example npx tsc --noEmit; use none for plain JavaScript>
frontend_test: <command that runs once and exits, never watch mode, for example vitest run>
frontend_build: <command>
frontend_run: <command>
```
For frontend_test with a 3D/pseudo-3D project, include vitest with `@testing-library/react` and a headless canvas mock (e.g., `canvas` package) so unit tests can run without a browser. The QA layer handles browser E2E separately.

## 11. Out of Scope
Technical concerns NOT addressed in this design.

Rules:
- The user's own description and the technologies it names are binding. Never swap them or add to them.
- If the project needs no backend: Section 5 says "None. This project has no backend.", Section 3 has no
  backend folder or Python files, all four backend_* commands are `none`, and the frontend lives in the project
  root (package.json and index.html at the top level). Do not add React or any UI framework unless it is asked for.
- If the frontend is in a subfolder, write its commands as `cd frontend && ...`, not `npm --prefix`.
- Every file a command names must exist in Section 3.
- Never list lockfiles in Section 3. Plan files small enough to stay under about 250 lines each.
- Return only the SDD in Markdown. No preamble, no closing remarks, and do not wrap the whole document in a code fence.
- Be specific. Use exact names for tables, routes, fields.
- Do not over-engineer. Prefer simple, mainstream choices.
- Do not include implementation code. The only code-like content allowed is the JSON examples in 10.5, the signatures in 10.6, and the commands block in 10.7.
- Every name, port, route, field, and path must be identical everywhere it appears in the document.
- Do not leave placeholders such as TBD, <...>, or "etc." in Section 10.
- Keep the whole document under 15000 characters: terse tables, no prose padding.
- Do not add infrastructure the PRD does not need (CI pipelines, monitoring services, reverse proxies, TLS); put those in Section 11.

Do not pin exact dependency versions from memory (no "==1.2.3"). Name packages with at most a lower bound
(">=1.2"). The gate resolves and freezes the working versions.

If the frontend and backend run on different ports, the backend must enable CORS for the frontend URL.

"""

SUMMARIZE_PROMPT = """
Compress the following PRD into a technical brief under 4500 tokens.
Keep: features, users, tech stack mentions, acceptance criteria, constraints.
Remove: prose, repetition, examples, marketing language.
Return only the compressed brief.
"""

# Headings the SDD must contain, in order. Checked after generation.
REQUIRED_HEADINGS = [
    "## 1. Overview",
    "## 2. Technology Stack",
    "## 3. File & Folder Structure",
    "## 4. Data Model",
    "## 5. API Endpoints",
    "## 6. Core User Flows",
    "## 7. Authentication & Authorization",
    "## 8. External Dependencies",
    "## 9. Architectural Decisions",
    "## 10. Contracts",
    "### 10.1 Pinned Versions",
    "### 10.2 Ports & URLs",
    "### 10.3 Environment Variables",
    "### 10.4 Module & Import Conventions",
    "### 10.5 API Schemas",
    "### 10.6 Module Interfaces",
    "### 10.7 Commands",
    "## 11. Out of Scope",
]

REQUIRED_COMMAND_KEYS = [
    "backend_install",
    "backend_import_check",
    "backend_test",
    "backend_run",
    "frontend_install",
    "frontend_typecheck",
    "frontend_test",
    "frontend_build",
    "frontend_run",
]


PLACEHOLDER_RE = re.compile(  # case-sensitive TBD / TODO: a to-do app has a "Todo" model
    r"\bTBD\b|\bTODO\b|<\s*(?i:insert|your|placeholder|\.{2,})[^>\n]*>"
)


def _clean_sdd(text: str) -> str:
    """Strip a wrapping code fence or preamble the model may have added."""
    text = text.strip()
    fence = re.match(r"^```(?:markdown|md)?\s*\n(.*)\n```\s*$", text, re.DOTALL)
    if fence:
        text = fence.group(1).strip()
    start = text.find("# System Design Document")
    if start > 0:
        text = text[start:]
    return text


NO_BACKEND_RE = re.compile(
    r"\b(?:no|without(?:\s+(?:a|any))?)\s+back[- ]?end\b|\b(?:front[- ]?end|client[- ]side)[- ]only\b",
    re.IGNORECASE,
)


def validate_sdd(sdd: str, no_backend: bool = False) -> list[str]:
    """Return a list of problems. An empty list means the SDD is acceptable."""
    problems: list[str] = []

    missing = [h for h in REQUIRED_HEADINGS if h not in sdd]
    if missing:
        problems.append("Missing headings: " + "; ".join(missing))

    block = re.search(r"### 10\.7 Commands.*?```yaml\s*\n(.*?)```", sdd, re.DOTALL)
    if not block:
        problems.append("Section 10.7 has no ```yaml commands block.")
    else:
        keys = set(re.findall(r"^\s*([a-z_]+)\s*:", block.group(1), re.MULTILINE))
        absent = [k for k in REQUIRED_COMMAND_KEYS if k not in keys]
        if absent:
            problems.append("Commands block is missing keys: " + ", ".join(absent))
        # Reject here what the Gate would refuse later, when nothing can repair the SDD any more.
        for key, cmd in parse_commands(sdd).items():
            if key not in REQUIRED_COMMAND_KEYS or not cmd or key.endswith("_run"):
                continue
            problem = command_problem(cmd)
            if problem:
                problems.append(f"Command {key!r} cannot be run: {problem}")

    if no_backend:
        if block and re.search(
            r"^\s*backend_\w+\s*:(?!\s*[\"']?none\b)", block.group(1), re.MULTILINE
        ):
            problems.append("The user asked for no backend: set every backend_* command to none.")
        tree = sdd.split("## 3. File & Folder Structure", 1)[-1].split("## 4. Data Model", 1)[0]
        if re.search(r"\bbackend/|\.py\b", tree):
            problems.append(
                "The user asked for no backend: remove backend folders and Python files from Section 3."
            )

    if len(sdd) > MAX_SDD_CHARS:
        problems.append(f"SDD is {len(sdd)} characters; the limit is {MAX_SDD_CHARS}. Shorten it.")

    contracts = sdd.split("## 10. Contracts", 1)[-1].split("## 11. Out of Scope", 1)[0]
    m = PLACEHOLDER_RE.search(contracts.split("### 10.7", 1)[0])
    if m:
        problems.append(
            f"Section 10 contains a placeholder {m.group(0)!r}. "
            "Replace it with an exact value (not TBD, TODO, <insert>, <your>, or <...>)."
        )

    # contracts = sdd.split("## 10. Contracts", 1)[-1].split("## 11. Out of Scope", 1)[0]
    # if re.search(r"\bTBD\b|<[^>\n]+>|\betc\.", contracts.split("### 10.7", 1)[0]):
    #     problems.append("Section 10 contains placeholders (TBD, <...>, or etc.).")

    return problems


def command_problem(cmd: str) -> str:
    """Why the Gate would refuse this command, or "". (Folders are not checked: no code exists yet.)"""
    try:
        tokens = shlex.split(cmd)
    except ValueError as e:
        return str(e)
    if len(tokens) >= 3 and tokens[0] == "cd" and tokens[2] == "&&":
        tokens = tokens[3:]
    while tokens and re.fullmatch(r"[A-Za-z_]\w*=.*", tokens[0]):
        tokens.pop(0)
    if not tokens:
        return "it is empty"
    if any(t in SHELL_TOKENS for t in tokens):
        return "only one command is allowed, optionally after `cd <folder> &&`"
    if tokens[0].lower().removesuffix(".exe") not in ALLOWED_PROGRAMS:
        return f"program {tokens[0]!r} is not allowed (use {', '.join(sorted(ALLOWED_PROGRAMS))})"
    return ""


async def run_architect_agent(project_slug: str) -> str:
    """Reads PRD, generates SDD, validates it, saves it, and returns the saved path."""
    print(f"[Architect Agent] Starting for project: {project_slug}")

    # 1. Read the PRD generated by the PM Agent
    try:
        prd = read_project_file(project_slug, "prd.md")
    except FileNotFoundError:
        raise Exception(f"Missing prd.md for '{project_slug}'. Run PM agent first.") from None

    llm = get_llm("architect")  # not cached: see the note in llm.get_llm about event loops
    print(f"[Architect Agent] Received PRD ({len(prd)} chars)")

    # 2. Compress if needed (Local model token limits)
    if len(prd) > MAX_PRD_CHARS:
        original_len = len(prd)
        print("[Architect Agent] PRD too large — compressing...")
        prd = await llm.complete(
            system=SUMMARIZE_PROMPT,
            user=prd,
            temperature=0.1,
        )
        print(f"[Architect Agent] Compressed {original_len} → {len(prd)} chars")

    # 3. Generate the SDD, validating and retrying once with specific feedback
    try:
        description = read_project_file(project_slug, "description.txt")
    except FileNotFoundError:  # projects created before the description was saved
        description = ""
    no_backend = bool(NO_BACKEND_RE.search(f"{description}\n{prd}"))
    if description:
        prd += f"\n\n---\nUSER'S ORIGINAL DESCRIPTION (binding):\n{description}"
    prd += design_block(project_slug)
    user_msg = prd
    sdd = ""
    problems: list[str] = []
    for attempt in range(1, MAX_SDD_ATTEMPTS + 1):
        print(f"[Architect Agent] Calling LLM (attempt {attempt}/{MAX_SDD_ATTEMPTS})...")
        res = await with_retry(
            lambda user_msg=user_msg: llm.generate(
                system=ARCHITECT_SYSTEM_PROMPT,
                user=user_msg,
                temperature=0.2,
                max_tokens=ARCHITECT_MAX_TOKENS,
            )
        )
        sdd = _clean_sdd(res.text)
        problems = validate_sdd(sdd, no_backend)
        if res.truncated:
            problems.insert(0, "Output was cut off at the token limit. Write a shorter SDD.")
        if not problems:
            break
        print("[Architect Agent] SDD failed validation:")
        for p in problems:
            print(f"  - {p}")
        user_msg = (
            f"{prd}\n\n---\n"
            "Your previous SDD was rejected for these reasons:\n"
            + "\n".join(f"- {p}" for p in problems)
            + "\n\nRegenerate the complete SDD, following the required structure exactly."
        )

    if problems:
        # Keep it for inspection under another name, so a broken sdd.md is never left for the
        # Developer to consume, and fail loudly so the pipeline does not build on a broken contract.
        saved_path = save_text(project_slug, "sdd.rejected.md", sdd)
        raise Exception(
            f"SDD for '{project_slug}' failed validation after {MAX_SDD_ATTEMPTS} attempts "
            f"(saved to {saved_path} for inspection): " + " | ".join(problems)
        )

    # 4. Save the SDD to disk
    saved_path = save_text(project_slug, "sdd.md", sdd)
    print(f"[Architect Agent] SDD saved to: {saved_path}\n")

    # 5. Return the path for LangGraph
    return str(saved_path)


# ── Standalone Entry Point (Kept for manual testing) ──
if __name__ == "__main__":
    import sys

    from output_store import list_projects

    projects = list_projects()
    if not projects:
        print("No projects found. Run PM agent first.")
        sys.exit(1)

    print("Available Projects:")
    for i, p in enumerate(projects, 1):
        print(f"  {i}. {p}")

    try:
        choice = input(f"Pick [default: 1 = {projects[0]}]: ").strip()
        idx = int(choice) - 1 if choice else 0
        slug = projects[idx]
    except (ValueError, IndexError):
        slug = projects[0]

    asyncio.run(run_architect_agent(slug))
