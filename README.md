# DevCanvas

DevCanvas is an AI software engineering project with three parts: a Python CLI that turns a software idea into a generated codebase, a FastAPI API for account and project data, and a Next.js web interface.

The repository is under active development. The CLI pipeline can generate and validate project files. The API supports registration, login, token refresh, current-user lookup, and per-user project CRUD. The web app has a landing page and login/register flow; the dashboard is currently a placeholder, and the CLI pipeline is not yet connected to the API.

## Repository layout

```text
Agents/       CLI agents, LLM provider layer, validation gate, fixer, generated projects
backend/      FastAPI API, SQLAlchemy models, Alembic migrations, PostgreSQL Compose file
frontend/     Next.js app, auth route handlers, login/register UI, dashboard placeholder
requirements.txt  Shared Python dependencies for the backend and CLI agents
```

Generated projects live under `Agents/output/<project-slug>/`. A project can contain `prd.md`, `sdd.md`, `plan.json`, `report.json`, `gate_report.json`, and its generated `code/`. Recovery data from fixer runs is kept in that project's `_fix_backup/` folder.

## How the CLI pipeline works

The current LangGraph command-line flow is:

```text
Project idea -> Product Manager -> Architect -> Developer -> Gate -> Fixer (if Gate fails)
```

The Product Manager creates a product requirements document (PRD). The Architect creates a system design document (SDD). The Developer generates files under `code/` and applies the configured validation checks. The Gate runs project commands from the SDD and writes `gate_report.json`. If the Gate fails, the Fixer can make and validate repairs. The graph currently auto-approves Developer output and does not include human review checkpoints.

The backend and frontend are separate from this CLI flow. The backend stores user accounts and projects in PostgreSQL. The dashboard UI is not yet wired to project generation.

## Technology

| Area | Stack |
| --- | --- |
| CLI agents | Python, LangGraph, Pydantic, FileLock |
| LLM providers | Groq, Gemini, OpenAI, Anthropic, Ollama, NVIDIA, FreeLLMAPI, or offline Echo mode |
| API | FastAPI, SQLAlchemy async, PostgreSQL, Alembic, PyJWT, bcrypt |
| Web app | Next.js, React, TypeScript, Tailwind CSS |
| Generated app checks | Python/JavaScript syntax checks, dependency checks, tests, type checks, and builds when specified by the generated project's SDD |

The root `requirements.txt` installs Python dependencies for DevCanvas itself. Generated applications manage their own dependencies in their `code/requirements.txt` or `code/package.json` files.

## Prerequisites

- Python 3.10 or newer
- Node.js 20 or newer and npm
- Docker Desktop or Docker Engine for the local PostgreSQL database
- An API key for the LLM provider you choose, or a local Ollama server. Echo mode works without a provider key.

## Setup

### 1. Install Python dependencies

From the repository root, create and activate a virtual environment, then install the shared dependencies:

```bash
python -m venv .venv
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Then, from the repository root:

```bash
pip install -r requirements.txt
```

### 2. Configure and start the database

The local Compose file is in `backend/` and publishes PostgreSQL on port `5433`:

```bash
cd backend
docker compose up -d
```

Create `backend/.env` with the database URL and a private signing key. These values match the local Compose configuration; the password is for local development only:

```env
DATABASE_URL=postgresql+psycopg://devcanvas:devpass123@localhost:5433/devcanvas
SECRET_KEY=replace-with-a-long-random-value
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
```

Generate a signing key with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### 3. Run the backend

From `backend/`, apply the database migration and start FastAPI:

```bash
alembic upgrade head
uvicorn app.main:app --reload
```

The API is at `http://localhost:8000`; its OpenAPI page is at `http://localhost:8000/docs`.

### 4. Configure and run the frontend

Create `frontend/.env.local`:

```env
API_URL=http://localhost:8000
```

Then start Next.js:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. The Next.js auth route handlers send login and registration requests to the backend using `API_URL` and store returned tokens in HTTP-only cookies.

## Configure the CLI agents

The agents load environment variables from a `.env` file. Put it in the repository root or in `Agents/`. Choose a provider with `LLM_PROVIDER`, then supply the matching key. For example:

```env
LLM_PROVIDER=groq
GROQ_API_KEY=your-key
```

Supported provider values are `groq`, `gemini`, `openai`, `anthropic`, `ollama`, `nvidia`, `freellmapi`, and `echo`. The corresponding cloud keys are `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `NVIDIA_API_KEY`, and `FREELLMAPI_API_KEY`. Ollama uses `http://localhost:11434/v1` by default. FreeLLMAPI uses `http://localhost:3001/v1` by default and accepts an optional `FREELLMAPI_BASE_URL` override. Echo mode is offline and does not require a key.

Optional per-agent overrides use `<ROLE>_PROVIDER` and `<ROLE>_MODEL`, where roles include `PM`, `ARCHITECT`, `DEVELOPER`, and `FIXER`. Other settings include `LLM_MODEL`, `LLM_TIMEOUT`, `LLM_MAX_TOKENS`, `LLM_SDK_RETRIES`, `DEVCANVAS_OUTPUT_DIR`, `DEVCANVAS_CONCURRENCY`, `DEVCANVAS_TOKEN_BUDGET`, `DEVCANVAS_MAX_SDD_CHARS`, and `DEVCANVAS_VERIFY_DEPS`.

Keep real `.env` files and API keys private. The repository `.gitignore` excludes them.

## Run the agents

From `Agents/`:

```bash
python graph_orchestrator.py
```

The command prompts for a project name and description, then runs the full CLI flow. To run an individual stage, use `python pm_agent.py`, `python architect_agent.py`, or `python developer_agent.py`. To inspect or repair the most recent project's generated code, run `python gate.py` or `python fixer.py`.

The standalone LLM smoke check is `python test_llm.py`; the plan smoke check is `python test_plan.py`. Both make LLM requests and require a configured provider, except when using Echo mode.

Run the Python test suite from the repository root with:

```bash
pytest
```

## Development status

- **Agents:** PM, Architect, Developer, Gate, and Fixer are implemented for CLI use.
- **Backend:** authentication and user-scoped project CRUD are implemented; Alembic manages the PostgreSQL schema.
- **Frontend:** landing and login/register flows are implemented; dashboard and project-generation screens remain to be built.
- **Integration:** project generation is not yet triggered from the web app or API. Human review checkpoints are not part of the LangGraph flow.

## License

MIT
