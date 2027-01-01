# DevCanvas

DevCanvas turns a software idea into a generated project using a team of LLM agents. Use it from the web app (describe, generate, follow the log, download a zip) or from the Python command line.

## Repository map

```text
Agents/
  graph_orchestrator.py   LangGraph entry point for the complete generation workflow
  pm_agent.py             Project idea -> product requirements document (PRD)
  designer_agent.py       Optional PRD -> visual design document
  architect_agent.py      PRD/design -> system design document (SDD)
  developer_agent.py      SDD -> planned and generated source files
  gate.py                 Run generated-project install/build/test checks
  fixer.py                Repair generated code against Gate failures
  qa_agent.py             Create and run requirement-focused API/browser tests
  qa_ui.py                Playwright browser setup and Vite app discovery
  qa_loop.py              QA -> repair -> Gate -> QA cycle
  llm.py                  Provider clients, retries, token usage
  output_store.py         Slug validation, safe writes, project locks and output paths
  output/<slug>/          Generated project artifacts (created at runtime)
backend/
  app/                    FastAPI routes, settings, schemas, models and auth helpers
  alembic/                PostgreSQL schema migrations
  docker-compose.yml      Local PostgreSQL service (host port 5433)
frontend/
  app/                    Next.js App Router pages and auth route handlers
  components/             Landing page visuals and navigation
  lib/session.ts          Backend forwarding and HTTP-only auth cookie helpers
requirements.txt          Python dependencies shared by the API and CLI
```

## CLI project generation

The complete workflow asks for a project name and description, then runs these stages:

```text
Idea -> PM -> Designer (optional) -> Architect -> Developer -> Gate
                                                        Gate failure -> Fixer -> Gate
                                             Gate passes -> QA -> QA repair loop (if needed)
```

The PM writes `prd.md`; the Designer may write `design.md`; the Architect writes `sdd.md`; and the Developer writes the generated app under `code/`. The Gate reads commands from SDD section `10.7`, executes supported install/check commands, and records `gate_report.json`. If needed, the Fixer patches generated files and records `fix_log.json`. QA checks functional requirements against a generated Python API over HTTP and, when detected, a Vite frontend in Playwright. QA tests are stored outside `code/` and protected by hash manifests. The QA loop can make further Fixer passes.

The final pipeline label is `verified` when the Gate and QA pass, `built` when the Gate passes but QA cannot prove all requirements, and `failed` when the Gate or QA fails. Generated projects may also contain `plan.json`, `report.json`, `qa_report.json`, JUnit reports, QA manifests, and `_fix_backup/` recovery copies.

### Install and run

Use Python 3.10 or newer. From the repository root:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux instead:
# source .venv/bin/activate
python -m pip install -r requirements.txt
```

Configure the LLM provider in a `.env` file in the repository root or `Agents/`. For example:

```env
LLM_PROVIDER=groq
GROQ_API_KEY=your-private-key
```

Then launch the full workflow:

```bash
cd Agents
python graph_orchestrator.py
python graph_orchestrator.py --file idea.txt      # multi-line description from a file
python graph_orchestrator.py --resume my-app      # continue a stopped project
```

The default output location is `Agents/output/<project-slug>/`. Set `DEVCANVAS_OUTPUT_DIR` to use another directory. Echo mode (`LLM_PROVIDER=echo`) avoids a provider key for limited offline smoke checks; it does not generate a useful application.

### LLM providers and settings

Supported `LLM_PROVIDER` values are `groq`, `openai`, `anthropic`, `gemini`, `ollama`, `nvidia`, `freellmapi`, and `echo`. API key variables are `GROQ_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `NVIDIA_API_KEY`, and `FREELLMAPI_API_KEY`. Ollama defaults to `http://localhost:11434/v1`; FreeLLMAPI defaults to `http://localhost:3001/v1` and can be changed with `FREELLMAPI_BASE_URL`.

Set `LLM_MODEL` to override a provider's default model. Per-stage overrides use `<ROLE>_PROVIDER` and `<ROLE>_MODEL`, where roles are `PM`, `DESIGNER`, `ARCHITECT`, `DEVELOPER`, `FIXER`, and `QA`. General request settings include `LLM_TIMEOUT`, `LLM_MAX_TOKENS`, `LLM_SDK_RETRIES`, and `DEVCANVAS_LLM_ATTEMPTS`.

Other workflow settings include `DEVCANVAS_DESIGNER=0` to skip visual design; `DEVCANVAS_CONCURRENCY`, `DEVCANVAS_TOKEN_BUDGET`, `DEVCANVAS_MAX_SDD_CHARS`, and `DEVCANVAS_VERIFY_DEPS` for Developer behavior; `DEVCANVAS_GATE_INSTALL_TIMEOUT` and `DEVCANVAS_GATE_STEP_TIMEOUT` for Gate timeouts; `DEVCANVAS_FIX_ROUNDS`, `DEVCANVAS_FIX_TOKEN_BUDGET`, `DEVCANVAS_FIX_CONTEXT_CHARS`, and `DEVCANVAS_FIX_MAX_TOKENS` for repair; `DEVCANVAS_DEV_PASSES`, `DEVCANVAS_FILE_MAX_TOKENS`, `DEVCANVAS_MAX_OUTPUT_CAP` and `LLM_REASONING_EFFORT` for long replies; and `DEVCANVAS_QA_UI=0` to disable browser QA. QA also reads `DEVCANVAS_QA_TOKEN_BUDGET`, `DEVCANVAS_QA_MAX_TOKENS`, `DEVCANVAS_QA_REWRITES`, `DEVCANVAS_QA_LLM_TIMEOUT`, `DEVCANVAS_QA_RUN_TIMEOUT`, `DEVCANVAS_QA_PLAYWRIGHT`, and `DEVCANVAS_QA_FIX_ROUNDS`. Defaults and additional per-agent token settings are defined beside their use in `Agents/`.

Individual stages can be run from `Agents/` with `python pm_agent.py`, `python designer_agent.py`, `python architect_agent.py`, `python developer_agent.py`, `python gate.py`, `python fixer.py`, `python qa_agent.py`, or `python qa_loop.py`. Most standalone scripts offer a project picker; `qa_agent.py` accepts `<project-slug> --regen` to regenerate locked tests after a PRD change. `test_llm.py` and `test_plan.py` are manual diagnostic scripts, not a provider-independent automated test suite.

### Generated-code execution

The Gate uses a temporary virtual environment for generated Python dependencies and runs a restricted set of commands without a shell. It also removes common secret variables from child processes. These controls do not sandbox generated source or package code: they still run with the current user's permissions. Only generate and run projects you trust, or use a disposable container/VM without host secrets or sensitive files. Browser QA starts generated backend/frontend processes and requires their configured ports to be available.

## Web application and API

The frontend uses Next.js App Router, React, TypeScript, Tailwind CSS 4 and custom CSS/canvas/WebGL visuals. `/` renders the landing page, `/login` contains login and signup tabs, and `/signup` opens the signup tab, `/journey`, `/features`, `/about` and `/forgot-password` are static pages, and `/dashboard` (behind a cookie-presence proxy) lists your projects in a sidebar where you can create, generate, follow, download and delete them.

Next.js route handlers at `/api/login` and `/api/register` forward JSON credentials to FastAPI and place returned access/refresh tokens in HTTP-only cookies. `/api/refresh` refreshes cookies and returns the user to a same-site path; `/api/logout` clears the cookies. The dashboard proxy checks whether an access cookie exists and attempts refresh when only a refresh cookie exists. `/api/projects` forwards dashboard requests to FastAPI, which validates the token, and refreshes it once on a 401.

FastAPI routes are mounted under `/auth` and `/projects`:

| Method | Path | Purpose | Authentication |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Create an account and return access/refresh JWTs | No |
| `POST` | `/auth/login` | Verify credentials and return JWTs | No |
| `POST` | `/auth/refresh` | Exchange a refresh token for a new token pair | No |
| `GET` | `/auth/me` | Return the current active user | Access bearer token |
| `POST` | `/projects` | Create a draft project record | Access bearer token |
| `GET` | `/projects` | List the current user's records, newest first | Access bearer token |
| `GET` | `/projects/{project_id}` | Read an owned project record | Access bearer token |
| `DELETE` | `/projects/{project_id}` | Delete a project and its generated files (not while generating) | Access bearer token |
| `POST` | `/projects/{project_id}/generate` | Queue a pipeline run (202; 409 if already running) | Access bearer token |
| `GET` | `/projects/{project_id}/log` | Last 8000 bytes of the run log | Access bearer token |
| `GET` | `/projects/{project_id}/download` | Generated code as a zip | Access bearer token |

Project records have `draft`, `generating`, `completed`, or `failed` status values. A run moves a project to `generating`, then to `completed` (shown as `verified` if QA passed, otherwise `built`) or `failed`. API docs are served at `/docs` when FastAPI is running.

## Web generation

Set `GENERATION_ENABLED=true` in `backend/.env` and configure an LLM provider (see above). `GENERATION_TIMEOUT` defaults to 10800 seconds.

- **Security:** generated code is executed on the API machine with your user's permissions, and provider keys are available to the pipeline. Enable this only when you trust everyone who can register.
- Run one API process. Runs are queued one at a time; restarting the API marks unfinished runs `failed`, and **Run again** resumes from saved stages.
- On Windows, run `uvicorn app.main:app --reload --port 8010`, but avoid editing backend files during a run. Without `--reload`, the async PostgreSQL driver may reject the default Windows event loop.
- Web projects are stored in `Agents/output/p-<project id>/`, with the log in `pipeline.log`.

## Local web setup

### 1. Configure and start PostgreSQL

Docker Compose in `backend/` runs PostgreSQL 17 on host port `5433` with a persistent `pgdata` volume:

```bash
cd backend
docker compose up -d
```

Create `backend/.env` (ignored by Git):

```env
DATABASE_URL=postgresql+psycopg://devcanvas:devpass123@localhost:5433/devcanvas
SECRET_KEY=replace-with-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
```

Generate a secret for local use with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Replace the Compose development database password and use a private, newly generated signing key for any shared environment.

### 2. Migrate and run FastAPI

From `backend/` with the root Python environment activated:

```bash
alembic upgrade head
uvicorn app.main:app --reload --port 8010
```

The API listens at `http://localhost:8010` (generated backends and QA use port 8000). The database URL must use the async SQLAlchemy driver form shown above.

### 3. Run Next.js

Create `frontend/.env.local`:

```env
API_URL=http://localhost:8010
```

Then from `frontend/`:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. The browser talks to the Next.js auth handlers; those handlers make server-side requests to `API_URL`. Use a private/protected API origin and HTTPS in production. FastAPI CORS allows `http://localhost:3000` by default (`CORS_ORIGINS`); browser auth forwarding is server-to-server and does not depend on CORS.

## Checks

Run the frontend linter from `frontend/`:

```bash
npm run lint
```

Run the agent tests with `cd Agents && python -m pytest -q tests`. There are no automated tests for the web app yet. Generated-project Gate and QA tests are created under individual `Agents/output/<slug>/` directories when the CLI workflow runs. `Agents/test_llm.py` and `Agents/test_plan.py` are manual scripts; the former makes provider calls unless Echo mode is selected.

## Stack

| Area | Main technologies |
| --- | --- |
| CLI workflow | Python, LangGraph, Pydantic, FileLock |
| Model providers | OpenAI-compatible clients, Anthropic client, Ollama, Echo |
| API | FastAPI, SQLAlchemy async, PostgreSQL, Alembic, PyJWT, bcrypt |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Browser QA for generated apps | Playwright and Chromium |

## License

MIT
