# DevCanvas 🎨

> **Autonomous AI Software Engineering Team — From Natural Language to Runnable Code**

DevCanvas is a multi-agent AI pipeline that turns a natural-language software idea into a structured, file-by-file codebase.

It simulates a small software team: a **Product Manager**, a **Software Architect**, and a **Developer**. The agents use LLMs for reasoning and writing, and a deterministic validation layer treats everything the model produces as untrusted output.

> **Status: work in progress.** The three agents, the validation pipeline, the backend API and the login flow work today. The unified pipeline is a simple linear LangGraph graph; human-in-the-loop review, API endpoints that trigger the pipeline, and the dashboard are not built yet. See [Current Development Status](#-current-development-status).

---

## ✨ Key Features

### 🤖 Multi-Agent Software Engineering

Development is split into specialized, independent agents. Each one reads the previous agent's file from the project's output folder and writes its own.

| Agent | Reads | Writes |
| :--- | :--- | :--- |
| **Product Manager** | Your project description | `prd.md` — a structured Product Requirements Document |
| **Architect** | `prd.md` | `sdd.md` — System Design Document: stack, file tree, data model, API endpoints |
| **Developer** | `sdd.md` | `code/` — the generated project, plus `plan.json` and `report.json` |

### 🔍 Deterministic Validation Pipeline

LLMs hallucinate and write broken code, so the Developer agent checks every generated file without relying on the model, and sends problems back to the model for repair (up to 2 attempts per file):

- **Syntax checks:** Python via `ast`; JSON, YAML and SVG via parsers; JavaScript via `node --check` when `node` is on your `PATH`.
- **Secret scanning:** Blocks known key formats (AWS, GitHub, Slack, Stripe, Google, OpenAI/Anthropic-style, private keys) and hardcoded credential assignments.
- **Dangerous-code checks:** Blocks `eval`/`exec`, `os.system`, `shell=True` and `new Function`; warns on `pickle.load`, `innerHTML` and similar.
- **Placeholder detection:** Flags `TODO`, `NotImplementedError` and stubs, and asks the model to rewrite the file.
- **Package verification:** Checks that every package in `requirements.txt` / `package.json` exists on PyPI / npm (guards against hallucinated packages), and strips npm lifecycle scripts such as `postinstall`.
- **Cross-file checks:** Verifies that local imports point to files in the project and, for Python, to names that actually exist. These are reported as warnings.
- **Safe output:** All paths are confined to the output folder, binary files and real `.env` files are refused, writes are atomic, and rejected files are kept in `_rejected/` instead of `code/`.
- **Resumable runs:** Progress is saved, so a re-run only regenerates files that failed. A per-project lock prevents two runs at once, and a token budget caps cost.

### 🧠 Model-Agnostic LLM Layer

Each agent role (`pm`, `architect`, `developer`) can use a different provider and model, chosen by environment variable.

- **Providers:** Groq (default), Google Gemini, OpenAI, Anthropic, local **Ollama**, and an offline `echo` provider for smoke tests.
- Running a local model such as `qwen2.5-coder:7b` through Ollama means zero cloud API cost, while the validation pipeline guards output quality.

### ⚡ FastAPI Backend

- Asynchronous database access with SQLAlchemy and PostgreSQL.
- JWT authentication (short-lived access token + long-lived refresh token) with bcrypt password hashing.
- Per-user project CRUD; users can only see and delete their own projects.
- Alembic for database migrations.

### 🖥️ Next.js Frontend

- Landing page and a combined login / sign-up page.
- Backend tokens are stored in `httpOnly` cookies by Next.js route handlers (`/api/login`, `/api/register`, `/api/refresh`, `/api/logout`), and `/dashboard` is protected by a Next.js proxy.

---

## 🏗️ System Architecture

### Target workflow

The end goal is a deterministic LangGraph state machine with Human-in-the-Loop (HITL) checkpoints:

```mermaid
graph TD
    User([User Prompt]) --> PM[Product Manager Agent]

    PM -->|Generates PRD| Arch[Architect Agent]

    Arch -->|System Design + File Plan| Review1{Human Review}

    Review1 -->|Rejected| PM
    Review1 -->|Approved| Dev[Developer Agent]

    Dev -->|Generates Code| Valid[Deterministic Validation]

    Valid -->|Syntax / Secret Scan / Placeholder Detection| Review2{Human Code Review}

    Review2 -->|Rejected| Dev
    Review2 -->|Approved| Output([Runnable Codebase])
```

### What runs today

`Agents/graph_orchestrator.py` runs a straight line — **PM → Architect → Developer** — from the command line, with the Developer agent auto-approving its own plan and files. The review checkpoints above are not wired in yet. You can also run the Architect and Developer agents on their own, and the Developer agent has an interactive CLI review mode.

---

## 📁 Project Structure

```text
DevCanvas/
├── Agents/                    # AI agents (run from the command line)
│   ├── pm_agent.py            # Product Manager: description -> prd.md
│   ├── architect_agent.py     # Architect: prd.md -> sdd.md
│   ├── developer_agent.py     # Developer: sdd.md -> validated code/
│   ├── graph_orchestrator.py  # LangGraph pipeline: PM -> Architect -> Developer
│   ├── llm.py                 # Model-agnostic LLM layer (Groq/Gemini/OpenAI/Anthropic/Ollama)
│   ├── output_store.py        # Safe, atomic access to the output folder
│   ├── test_llm.py            # Provider smoke test
│   ├── test_plan.py           # Planning smoke test
│   └── output/                # One folder per generated project (includes a sample: snakegame)
│
├── backend/                   # FastAPI application
│   ├── app/
│   │   ├── api/               # Route handlers (auth, projects)
│   │   ├── models/            # SQLAlchemy models (User, Project)
│   │   ├── schemas/           # Pydantic schemas
│   │   ├── utils/             # Password/JWT helpers and auth dependencies
│   │   ├── config.py          # Settings loaded from backend/.env
│   │   ├── db.py              # Async database connection
│   │   └── main.py            # FastAPI entry point
│   ├── alembic/               # Database migrations
│   ├── alembic.ini
│   └── docker-compose.yml     # PostgreSQL for local development
│
├── frontend/                  # Next.js app
│   ├── app/                   # Pages: landing, login, dashboard (placeholder), /api/* route handlers
│   ├── components/            # UI components (navbar, hero, animated backgrounds)
│   ├── lib/session.ts         # Cookie handling and forwarding of auth calls to FastAPI
│   └── proxy.ts               # Protects /dashboard
│
├── requirements.txt           # Python dependencies for backend + agents
└── README.md
```

Each project the agents generate gets its own folder under `Agents/output/<project-slug>/`:

```text
prd.md              # from the PM agent
sdd.md              # from the Architect agent
plan.json           # file plan used by the Developer agent
report.json         # status, token usage, and per-file issues
code/               # the generated project
_rejected/          # files that failed validation (kept for inspection)
```

---

## 🚦 Current Development Status

- [x] **Phase 1 — Agents (complete):** PM, Architect and Developer agents with the deterministic validation pipeline, tested via CLI.
- [x] **Phase 2 — Backend (complete):** FastAPI with async PostgreSQL, JWT auth, project CRUD and Alembic migrations.
- [ ] **Phase 3 — Orchestration (in progress):**
  - [x] Linear LangGraph pipeline (PM → Architect → Developer) from the CLI.
  - [ ] Human-in-the-loop checkpoints and routing on the Developer result status.
  - [ ] FastAPI endpoints that start and monitor a pipeline run, and link each database `Project` to its output folder and status.
- [ ] **Phase 4 — Frontend (started):**
  - [x] Landing page, login / sign-up, cookie-based session.
  - [ ] Dashboard: project list, prompt submission, live progress.
  - [ ] Review screens for the HITL checkpoints.

---

## 🛠️ Tech Stack

| Category | Technology |
| :--- | :--- |
| Backend | Python, FastAPI |
| Database | PostgreSQL 17 |
| ORM | SQLAlchemy (async, `psycopg`) |
| Migrations | Alembic |
| AI Orchestration | LangGraph |
| LLM Providers | Groq, Google Gemini, OpenAI, Anthropic, Ollama |
| Authentication | JWT (PyJWT), bcrypt |
| Validation | Python AST, regex, `node --check`, PyPI/npm registry checks |
| Frontend | Next.js 16, React 19, Tailwind CSS 4, three.js |
| Local infrastructure | Docker Compose (PostgreSQL only) |

---

## 💻 Getting Started

### Prerequisites

- Python 3.10+
- Node.js 20+ (frontend)
- Docker (for the local PostgreSQL database)
- An API key for at least one LLM provider, **or** [Ollama](https://ollama.com) running locally
- Optional: `node` on your `PATH` also enables JavaScript syntax checks in the Developer agent

### 1. Clone and install

```bash
git clone https://github.com/ShikharNotFound/DevCanvas.git
cd DevCanvas
python -m venv venv
```

Activate the virtual environment:

**macOS / Linux**

```bash
source venv/bin/activate
```

**Windows**

```powershell
venv\Scripts\activate
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

### 2. Configure environment variables

There are three separate `.env` files. None of them are committed.

**`backend/.env`** — read by the FastAPI app and Alembic:

```env
DATABASE_URL=postgresql+psycopg://devcanvas:devpass123@localhost:5433/devcanvas
SECRET_KEY=replace-with-a-long-random-string
# Optional (defaults shown)
# ALGORITHM=HS256
# ACCESS_TOKEN_EXPIRE_MINUTES=30
# REFRESH_TOKEN_EXPIRE_DAYS=7
```

The `DATABASE_URL` above matches `backend/docker-compose.yml`. Use the `postgresql+psycopg://` prefix: the project installs the `psycopg` driver, not `asyncpg`. Generate a secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

**`.env`** in the repo root (or in `Agents/`) — read by the agents:

```env
# Which provider each agent uses. Default is groq. Options: groq | gemini | openai | anthropic | ollama | echo
LLM_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key

# Only needed for the providers you use
# GEMINI_API_KEY=...
# OPENAI_API_KEY=...
# ANTHROPIC_API_KEY=...

# Optional: override per agent role (pm, architect, developer) or set a model
# DEVELOPER_PROVIDER=ollama
# DEVELOPER_MODEL=qwen2.5-coder:7b
```

Defaults when no model is set: Groq `openai/gpt-oss-120b`, Gemini `gemini-2.5-flash`, OpenAI `gpt-4o-mini`, Anthropic `claude-sonnet-4-5`, Ollama `qwen2.5-coder:7b`. Check these against your provider's current model list. Use `LLM_PROVIDER=echo` to exercise the pipeline offline with canned output.

Optional agent settings: `DEVCANVAS_OUTPUT_DIR`, `DEVCANVAS_CONCURRENCY` (default 3), `DEVCANVAS_TOKEN_BUDGET` (default 2,000,000), `DEVCANVAS_MAX_SDD_CHARS` (default 20,000), `DEVCANVAS_VERIFY_DEPS` (set to `0` to skip registry checks), `LLM_TIMEOUT`, `LLM_MAX_TOKENS`.

**`frontend/.env.local`** — tells the Next.js server where FastAPI is:

```env
API_URL=http://localhost:8000
```

### 3. Start the database

```bash
cd backend
docker compose up -d
```

### 4. Run the FastAPI backend

From the `backend/` directory:

```bash
alembic upgrade head
uvicorn app.main:app --reload
```

Interactive API docs are at `http://localhost:8000/docs`.

### 5. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### 6. Run the agents (CLI)

The agents run independently of the backend and frontend. From the `Agents/` directory:

```bash
cd Agents

# Full pipeline: prompts for a project name and description, then runs PM -> Architect -> Developer
python graph_orchestrator.py

# Or run the stages on their own (each asks which existing project to use)
python architect_agent.py     # needs prd.md in the project folder
python developer_agent.py     # needs sdd.md; interactive plan and file review
```

Results land in `Agents/output/<project-slug>/`. Check `report.json` there for the run status, token usage and any per-file issues.

To check that your provider is configured correctly:

```bash
python test_llm.py
```

---

## 🗺️ Roadmap

- [ ] Add human-in-the-loop checkpoints to the LangGraph pipeline and route on the Developer result status (`ok` / `partial` / `failed`).
- [ ] FastAPI endpoints to start and monitor a pipeline run; connect `Project` records to their output folders and update their status.
- [ ] Dashboard and review UI for the HITL checkpoints.
- [ ] Refresh-token rotation and revocation.
- [ ] Build-level validation of generated apps (install and type-check) and Playwright-based E2E tests.
- [ ] Dockerize the full pipeline for one-command deployment.

---

## 📜 License

This project is licensed under the MIT License.