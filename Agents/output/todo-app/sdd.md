# System Design Document

## 1. Overview
The Personal To-Do List is a lightweight, single-user web application for managing daily tasks. It follows a decoupled client-server architecture with a FastAPI backend providing a RESTful JSON API and a React frontend for a responsive user interface. Data is persisted in a local SQLite database.

## 2. Technology Stack
| Category | Technology | Why |
| :--- | :--- | :--- |
| Frontend | React 18, Vite, TypeScript | Modern, fast development with type safety. |
| Styling | Tailwind CSS | Rapid UI development with utility classes. |
| Backend | FastAPI, Python 3.11 | High performance, automatic OpenAPI docs, and easy validation. |
| Database | SQLite | Zero-config, file-based persistence suitable for single-user apps. |
| ORM | SQLModel | Combines SQLAlchemy and Pydantic for unified model definitions. |

## 3. File & Folder Structure
```text
.
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI entrypoint and routes
│   │   ├── models.py        # SQLModel database entities
│   │   ├── database.py      # Engine and session configuration
│   │   └── schemas.py       # Pydantic request/response models
│   ├── requirements.txt
│   └── tasks.db             # SQLite database file (generated)
├── frontend/
│   ├── src/
│   │   ├── api.ts           # API client functions
│   │   ├── App.tsx          # Main application component
│   │   ├── main.tsx         # React entrypoint
│   │   └── index.css        # Tailwind styles
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
└── README.md
```

## 4. Data Model
### Task
- **Purpose**: Represents a single to-do item.
- **Fields**:
    - `id`: `Integer` (Primary Key, Autoincrement)
    - `title`: `String(100)` (Required, non-empty)
    - `is_completed`: `Boolean` (Default: `False`)
- **Relationships**: None (Single-user, flat structure).

## 5. API Endpoints
| Method | Path | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| GET | `/api/v1/tasks` | Retrieve all tasks ordered by ID (creation order). | No |
| POST | `/api/v1/tasks` | Create a new task. | No |
| PATCH | `/api/v1/tasks/{id}` | Toggle the completion status of a task. | No |
| DELETE | `/api/v1/tasks/{id}` | Permanently remove a task. | No |

## 6. Core User Flows
### Task Creation
1. Client sends `POST /api/v1/tasks` with `{ "title": "Buy milk" }`.
2. Backend validates title length (1-100 chars).
3. Backend inserts record into SQLite with `is_completed=False`.
4. Backend returns the created Task object with its generated `id`.
5. Frontend appends the task to the local state list.

### Task Completion Toggle
1. User clicks checkbox; Client sends `PATCH /api/v1/tasks/{id}` with `{ "is_completed": true }`.
2. Backend fetches task by `id`. If missing, returns 404.
3. Backend updates the `is_completed` field.
4. Backend returns the updated Task object.
5. Frontend updates the specific task in the state list.

### Task Deletion
1. User clicks delete; Client sends `DELETE /api/v1/tasks/{id}`.
2. Backend deletes the record from SQLite.
3. Backend returns 204 No Content.
4. Frontend filters out the task from the local state list.

## 7. Authentication & Authorization
As per the PRD, no authentication or authorization is implemented for the MVP. The application is designed for local or single-user deployment where access control is managed at the network or hosting level.

## 8. External Dependencies
- **None**: The application is self-contained using standard libraries and the specified stack.

## 9. Architectural Decisions
1. **SQLite for Persistence**: Chosen over in-memory storage to ensure tasks survive application restarts without the overhead of a full database server.
2. **SQLModel**: Used to reduce boilerplate by sharing the same classes for both database rows and API schemas.
3. **Single-file Backend Logic**: Given the small scope (4 endpoints), logic is kept in `main.py` to minimize navigation complexity for developers.
4. **Tailwind CSS**: Selected for rapid UI styling without writing custom CSS files.

## 10. Contracts

### 10.1 Pinned Versions
| Package | Exact version |
| :--- | :--- |
| Python | 3.11.0 |
| fastapi | 0.104.1 |
| sqlmodel | 0.0.14 |
| uvicorn | 0.24.0 |
| Node.js | 20.9.0 |
| react | 18.2.0 |
| vite | 5.0.0 |
| typescript | 5.2.2 |
| tailwindcss | 3.3.5 |

### 10.2 Ports & URLs
| Service | Port | Base URL |
| :--- | :--- | :--- |
| Backend (API) | 8000 | `http://localhost:8000/api/v1` |
| Frontend (Dev) | 5173 | `http://localhost:5173` |
| SQLite | N/A | `sqlite:///./tasks.db` |

### 10.3 Environment Variables
| Name | Used by | Example value | Required |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Backend | `sqlite:///./tasks.db` | Yes |
| `VITE_API_URL` | Frontend | `http://localhost:8000/api/v1` | Yes |

### 10.4 Module & Import Conventions
- **Backend Working Directory**: `backend/`
- **Python Import Root**: `backend/` (e.g., `from app.models import Task`)
- **App Entrypoint**: `app.main:app`
- **Frontend Path Style**: Relative imports.
- **Frontend Extensions**: `.tsx` for components, `.ts` for logic.

### 10.5 API Schemas
**Error Response Shape**
```json
{
  "detail": "Error message string"
}
```

**POST /api/v1/tasks**
- Request: `{"title": "Task Name"}`
- Response: `{"id": 1, "title": "Task Name", "is_completed": false}`

**GET /api/v1/tasks**
- Request: `null`
- Response: `[{"id": 1, "title": "Task Name", "is_completed": false}]`

**PATCH /api/v1/tasks/{id}**
- Request: `{"is_completed": true}`
- Response: `{"id": 1, "title": "Task Name", "is_completed": true}`

**DELETE /api/v1/tasks/{id}**
- Request: `null`
- Response: `null` (Status 204)

### 10.6 Module Interfaces
**Backend: `app/models.py`**
- `Task`: `SQLModel` class with `id`, `title`, `is_completed`.

**Backend: `app/database.py`**
- `get_session`: `() -> Generator[Session, None, None]`

**Frontend: `src/api.ts`**
- `getTasks`: `() => Promise<Task[]>`
- `createTask`: `(title: string) => Promise<Task>`
- `updateTask`: `(id: number, updates: Partial<Task>) => Promise<Task>`
- `deleteTask`: `(id: number) => Promise<void>`

### 10.7 Commands
```yaml
backend_install: pip install -r backend/requirements.txt
backend_import_check: cd backend && python -c "from app.main import app"
backend_test: cd backend && pytest
backend_run: cd backend && uvicorn app.main:app --reload --port 8000
frontend_install: cd frontend && npm install
frontend_typecheck: cd frontend && npx tsc --noEmit
frontend_test: cd frontend && npm test
frontend_build: cd frontend && npm run build
frontend_run: cd frontend && npm run dev
```

## 11. Out of Scope
- User authentication and multi-tenancy.
- Task categories, tags, or due dates.
- Cloud deployment configurations (Docker, Kubernetes).
- CI/CD pipelines.
- Automated backups of the SQLite database.
- Real-time synchronization (WebSockets).
- Mobile-specific native builds.