# Contributing to DevCanvas

Thank you for your interest in contributing to DevCanvas! This guide will help you get started.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Testing](#testing)
- [Code Style](#code-style)
- [Submitting Changes](#submitting-changes)
- [Review Process](#review-process)

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you agree to uphold this code.

## Getting Started

### Prerequisites

- **Python 3.10+** (for CLI workflow and backend)
- **Node.js 18+** (for frontend)
- **Docker** (for PostgreSQL)
- **Git**

### Fork and Clone

1. Fork the repository on GitHub
2. Clone your fork locally:
   ```bash
   git clone https://github.com/YOUR-USERNAME/DevCanvas.git
   cd DevCanvas
   ```
3. Add the upstream remote:
   ```bash
   git remote add upstream https://github.com/ORIGINAL-OWNER/DevCanvas.git
   ```

## Development Setup

### Backend (FastAPI)

```bash
cd backend
docker compose up -d  # Starts PostgreSQL on port 5433

# Create virtual environment
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r ../requirements.txt

# Copy and configure environment
cp .env.example .env
# Edit .env with your settings (see README for details)

# Run migrations
alembic upgrade head

# Start the API server
uvicorn app.main:app --reload --port 8010
```

### Frontend (Next.js)

```bash
cd frontend

# Copy and configure environment
cp .env.example .env.local
# Edit .env.local with API_URL=http://localhost:8010

# Install dependencies
npm ci

# Start development server
npm run dev
```

### CLI Workflow (Agents)

```bash
cd Agents

# Create virtual environment (if not using root one)
python -m venv .venv
# Activate as shown above

pip install -r ../requirements.txt

# Configure LLM provider in .env file
cp .env.example .env  # if exists, or create manually
# Add your LLM_PROVIDER and API_KEY

# Run the orchestrator
python graph_orchestrator.py
```

## Making Changes

### Branch Naming

Use descriptive branch names:
- `feature/short-description` - New features
- `fix/short-description` - Bug fixes
- `docs/short-description` - Documentation updates
- `refactor/short-description` - Code refactoring
- `test/short-description` - Test additions

### Commit Messages

Follow conventional commits:
```
type(scope): brief description

Longer description if needed.

Fixes #123
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

Example:
```
feat(backend): add project resume endpoint

Allows resuming a generation pipeline from a specific stage.
Fixes #456
```

## Testing

### Backend Tests

```bash
cd backend
# Activate virtual environment
pytest -v
```

### Frontend Tests

```bash
cd frontend
npm run lint
# Add: npm test (when test suite is added)
```

### Agent Tests

```bash
cd Agents
python -m pytest -q tests
```

### Full Test Suite

Run all tests before submitting:
```bash
# From repo root
cd backend && pytest -v
cd ../frontend && npm run lint
cd ../Agents && python -m pytest -q tests
```

## Code Style

### Python (Backend & Agents)

- **Formatter**: Black (line length 100)
- **Linter**: Ruff
- **Type checking**: mypy (when configured)

Run formatters:
```bash
# Install dev dependencies
pip install black ruff

# Format
black --line-length 100 .
ruff check --fix .
```

### TypeScript/React (Frontend)

- **Formatter**: Prettier (via ESLint)
- **Linter**: ESLint (configured in `eslint.config.mjs`)

Run formatters:
```bash
cd frontend
npm run lint
# Or: npx eslint . --fix
```

## Submitting Changes

### Pull Request Process

1. **Update your branch** with latest upstream:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run all tests** and ensure they pass

3. **Push to your fork**:
   ```bash
   git push origin feature/your-feature
   ```

4. **Open a Pull Request** on GitHub:
   - Use the PR template
   - Fill in all sections
   - Link related issues
   - Ensure CI passes

### PR Requirements

- [ ] All tests pass
- [ ] Code follows project style (linting passes)
- [ ] Changes are documented (README, comments, docstrings)
- [ ] No new warnings introduced
- [ ] Commit messages follow convention
- [ ] Branch is up to date with main

### Draft PRs

Open a Draft PR early for feedback on work-in-progress. Mark as "Ready for review" when complete.

## Review Process

1. **Automated checks** run on every PR (CI/CD)
2. **Code review** by maintainers
3. **Address feedback** - push new commits to the same branch
4. **Approval** - requires at least one maintainer approval
5. **Merge** - squash and merge by maintainer

### Review Guidelines

- Be respectful and constructive
- Focus on code, not the person
- Explain reasoning for suggestions
- Ask questions if something is unclear

## Architecture Overview

DevCanvas has three main components:

1. **Agents/** - Python CLI workflow using LangGraph
   - Multi-agent pipeline: PM → Designer → Architect → Developer → Gate → Fixer → QA
   - Output stored in `Agents/output/<slug>/`

2. **backend/** - FastAPI application
   - PostgreSQL + SQLAlchemy async
   - JWT authentication
   - REST API for project management and generation queuing

3. **frontend/** - Next.js 16 + React 19
   - App Router, TypeScript, Tailwind CSS 4
   - Server-side auth forwarding to FastAPI

See [README.md](README.md#repository-map) for detailed structure.

## Getting Help

- Open a [GitHub Issue](https://github.com/ORIGINAL-OWNER/DevCanvas/issues) for bugs or feature requests
- Check existing issues and PRs before creating new ones
- For questions, use GitHub Discussions (if enabled)

## Recognition

Contributors are recognized in release notes and the project README. Thank you for making DevCanvas better!