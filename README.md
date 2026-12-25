# DevCanvas

DevCanvas is an AI software engineering project with three parts: a Python CLI that turns a software idea into a generated codebase, a FastAPI API for account and project data, and a Next.js web interface.

The CLI pipeline is implemented through QA for generated Python APIs and Vite frontends. The API provides registration, login, token refresh, current-user lookup, and user-scoped project CRUD. The web app has a landing page and login/register flow; the dashboard remains a placeholder, and the CLI pipeline is not connected to the API.

## Repository layout

```text
Agents/       CLI agents, LLM provider layer, validation gate, fixer, QA, generated projects
backend/      FastAPI API, SQLAlchemy models, Alembic migrations, PostgreSQL Compose file
frontend/     Next.js app, auth route handlers, login/register UI, dashboard placeholder
requirements.txt  Shared Python dependencies for the backend and CLI agents
```

Generated projects are stored under `Agents/output/<project-slug>/`. Pipeline artifacts can include `prd.md`, `sdd.md`, `plan.json`, `report.json`, `gate_report.json`, `qa_report.json`, locked tests in `qa_tests/`, and generated source in `code/`. Fixer recovery copies are kept in `_fix_backup/`.

## CLI pipeline

```text
Project idea -> Product Manager -> Architect -> Developer -> Gate -> Fixer (if Gate fails) -> QA
```

The Product Manager creates a product requirements document (PRD), and the Architect creates a system design document (SDD). The Developer generates the application. The Gate runs the SDD's checks and writes `gate_report.json`. If those checks fail, the Fixer attempts repairs. QA checks functional requirements in two layers, the Python backend's public HTTP API and the Vite frontend in headless Chromium (Playwright), and writes `qa_report.json`. A requirement passes only if every layer that tests it passes. UI tests are locked in `qa_ui_tests/`. UI testing needs the frontend and backend ports from the SDD (usually 5173 and 8000) to be free, so stop the DevCanvas API first. Set `DEVCANVAS_QA_UI=0` to turn it off. QA tests are locked by a manifest and can be regenerated with `--regen`.

**Generated code execution:** the Gate and QA run generated code and install generated project dependencies using the current user's permissions. They are not a security sandbox. Run projects from sources you trust, or use a disposable container or VM without host credentials or sensitive files.

## Technology

| Area | Stack |
| --- | --- |
| CLI agents | Python, LangGraph, Pydantic, FileLock |
| LLM providers | Groq, Gemini, OpenAI, Anthropic, Ollama, NVIDIA, FreeLLMAPI, or offline Echo mode |
| API | FastAPI, SQLAlchemy async, PostgreSQL, Alembic, PyJWT, bcrypt |
| Web app | Next.js, React, TypeScript, Tailwind CSS |

The root `requirements.txt` installs dependencies for DevCanvas itself. Generated applications manage dependencies in their own `code/requirements.txt` or `code/package.json` files.

## Prerequisites

- Python 3.10 or newer
- Node.js 20 or newer and npm
- Docker Desktop or Docker Engine for local PostgreSQL
- An API key for a cloud LLM provider, or a local Ollama server. Echo mode works without a provider key.

## Local setup

### 1. Install Python dependencies

From the repository root:

```bash
python -m venv .venv
```

Activate it with `.venv\Scripts\Activate.ps1` in Windows PowerShell or `source .venv/bin/activate` on macOS/Linux, then install dependencies:

```bash
pip install -r requirements.txt
```

### 2. Start PostgreSQL

From `backend/`:

```bash
docker compose up -d
```

Compose publishes PostgreSQL on port `5433`. Its `devcanvas` credentials are for local development only; replace them before using a database outside your machine.

Create `backend/.env` (this file is ignored by Git):

```env
DATABASE_URL=postgresql+psycopg://devcanvas:devpass123@localhost:5433/devcanvas
SECRET_KEY=put-a-generated-secret-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
```

Generate a signing key and paste its output as `SECRET_KEY`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Keep `SECRET_KEY` private and use a freshly generated value outside local development. Never commit a real `.env` file or signing key. HS256 is the default JWT algorithm.

### 3. Run the backend

From `backend/`, migrate the database and start FastAPI:

```bash
alembic upgrade head
uvicorn app.main:app --reload
```

The API is at `http://localhost:8000`; its OpenAPI page is at `http://localhost:8000/docs`.

### 4. Run the frontend

Create `frontend/.env.local` (also ignored by Git):

```env
API_URL=http://localhost:8000
```

Then run:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. The Next.js auth routes forward credentials to FastAPI and store returned tokens in HTTP-only cookies. For a deployment, set `API_URL` to the private or protected API origin and serve the site over HTTPS.

## Configure and run CLI agents

The CLI agents load settings from environment variables and `.env` files in the repository root or `Agents/`. A basic cloud-provider setup is:

```env
LLM_PROVIDER=groq
GROQ_API_KEY=your-private-key
```

Supported provider values are `groq`, `gemini`, `openai`, `anthropic`, `ollama`, `nvidia`, `freellmapi`, and `echo`. Cloud key names are `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `NVIDIA_API_KEY`, and `FREELLMAPI_API_KEY`. Ollama defaults to `http://localhost:11434/v1`; FreeLLMAPI defaults to `http://localhost:3001/v1` and accepts `FREELLMAPI_BASE_URL`.

Per-agent provider/model overrides use `<ROLE>_PROVIDER` and `<ROLE>_MODEL`. Roles include `PM`, `ARCHITECT`, `DEVELOPER`, `FIXER`, and `QA`. Other settings include `LLM_MODEL`, `LLM_TIMEOUT`, `LLM_MAX_TOKENS`, `LLM_SDK_RETRIES`, `DEVCANVAS_OUTPUT_DIR`, `DEVCANVAS_CONCURRENCY`, `DEVCANVAS_TOKEN_BUDGET`, `DEVCANVAS_MAX_SDD_CHARS`, and `DEVCANVAS_VERIFY_DEPS`. QA-specific limits are documented in the header of `Agents/qa_agent.py`.

From `Agents/`, start the complete pipeline with:

```bash
python graph_orchestrator.py
```

Run an individual stage with `python pm_agent.py`, `python architect_agent.py`, `python developer_agent.py`, `python gate.py`, `python fixer.py`, or `python qa_agent.py`. To regenerate a project's locked QA tests, run:

```bash
python qa_agent.py <project-slug> --regen
```

## Checks

Run the Python test suite from the repository root:

```bash
pytest
```

Run the frontend linter from `frontend/`:

```bash
npm run lint
```

The standalone `python test_llm.py` and `python test_plan.py` scripts make LLM calls and need a configured provider, except in Echo mode.

## Development status

- **Agents:** PM, Architect, Developer, Gate, Fixer, and QA are implemented for CLI use. QA v2 covers Python backends over HTTP and Vite frontends in a browser.
- **Backend:** authentication and user-scoped project CRUD are implemented; Alembic manages the PostgreSQL schema.
- **Frontend:** landing and login/register flows are implemented; dashboard and project-generation screens remain to be built.
- **Integration:** project generation is not yet triggered from the web app or API. Human review checkpoints are not part of the LangGraph flow.

## Before pushing

- Keep `.env` files, signing keys, provider keys, database dumps, and private tokens out of the commit.
- Review `git status` and `git diff` so generated reports or project files are intentional.
- Use a fresh 48-byte signing key for any shared or deployed environment; the Compose database credentials are local-development-only.

## License

MIT
