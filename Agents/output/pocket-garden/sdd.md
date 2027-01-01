# System Design Document

## 1. Overview
Pocket Garden is a web application featuring a Python FastAPI backend, a SQLite database, and a Vite + TypeScript frontend. Users can add seeds (sunflower, cactus, tulip), water them through growth stages (Seed, Sprout, Bud, Bloom), harvest mature plants to increase a persistent harvest count, and remove plants with confirmation. All state persists in SQLite without requiring user authentication.

## 2. Technology Stack
| Category | Technology | Why |
| :--- | :--- | :--- |
| Frontend | React, TypeScript, Vite | Fast build tooling, robust typing, reactive UI rendering |
| Backend | Python, FastAPI | High performance, automatic OpenAPI docs, native async support |
| Database | SQLite, SQLModel | Zero-configuration file-based SQL database with Python ORM support |
| Styling | CSS3, SVG | Storybook look, responsive layout, custom animations, custom vector graphics |

## 3. File & Folder Structure
```text
pocket-garden/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── schemas.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── index.css
│       ├── types.ts
│       ├── api.ts
│       └── components/
│           ├── Header.tsx
│           ├── PlantCard.tsx
│           ├── AddPlantModal.tsx
│           ├── ConfirmModal.tsx
│           ├── EmptyState.tsx
│           └── PlantSvg.tsx
└── README.md
```

## 4. Data Model
### Plant
- **Purpose**: Stores individual plant details and current growth stage.
- **Fields**:
  - `id`: Integer (Primary Key, Auto-increment)
  - `name`: String (Max length 30, non-empty)
  - `type`: String (`sunflower`, `cactus`, `tulip`)
  - `stage`: String (`Seed`, `Sprout`, `Bud`, `Bloom`)
- **Relationships**: None

### Metadata
- **Purpose**: Stores global key-value application metadata (e.g. harvest count).
- **Fields**:
  - `key`: String (Primary Key)
  - `value`: String
- **Relationships**: None

## 5. API Endpoints
- **GET /api/v1/garden**
  - Purpose: Retrieve all plants and the current harvest count.
  - Request body: None
  - Response body: `{"plants": [{"id": 1, "name": "Sunny", "type": "sunflower", "stage": "Seed"}], "harvest_count": 5}`
  - Status codes: 200 OK
  - Auth required: no

- **POST /api/v1/plants**
  - Purpose: Create a new plant.
  - Request body: `{"name": "Sunny", "type": "sunflower"}`
  - Response body: `{"id": 1, "name": "Sunny", "type": "sunflower", "stage": "Seed"}`
  - Status codes: 201 Created, 422 Unprocessable Entity
  - Auth required: no

- **PATCH /api/v1/plants/{id}/water**
  - Purpose: Advance plant stage one step.
  - Request body: None
  - Response body: `{"id": 1, "name": "Sunny", "type": "sunflower", "stage": "Sprout"}`
  - Status codes: 200 OK, 400 Bad Request, 404 Not Found
  - Auth required: no

- **DELETE /api/v1/plants/{id}/harvest**
  - Purpose: Harvest a bloom plant, removing it and incrementing harvest count.
  - Request body: None
  - Response body: `{"success": true, "harvest_count": 6}`
  - Status codes: 200 OK, 400 Bad Request, 404 Not Found
  - Auth required: no

- **DELETE /api/v1/plants/{id}**
  - Purpose: Remove any plant without harvesting.
  - Request body: None
  - Response body: `{"success": true}`
  - Status codes: 200 OK, 404 Not Found
  - Auth required: no

## 6. Core User Flows
### 1. Plant a Seed
1. User clicks "Add Plant" button in frontend.
2. Modal opens; user enters name and selects type (`sunflower`, `cactus`, or `tulip`).
3. Frontend validates name length and non-whitespace content. If invalid, displays inline error.
4. If valid, frontend sends `POST /api/v1/plants`.
5. Backend validates payload, creates record with stage `Seed`, and returns plant object (201).
6. Frontend closes modal, re-fetches `GET /api/v1/garden`, and renders new card with fade-in animation.

### 2. Water Plant & Progress Stage
1. User clicks water button on a plant card.
2. Frontend sends `PATCH /api/v1/plants/{id}/water`.
3. Backend checks current stage (Seed → Sprout → Bud → Bloom). If already Bloom, returns 400. Otherwise, advances stage, saves to database, and returns updated plant object.
4. Frontend triggers water drop and grow animations, then re-fetches `GET /api/v1/garden`.

### 3. Harvest Bloom Plant
1. User clicks "Harvest" on a plant in `Bloom` stage.
2. Frontend sends `DELETE /api/v1/plants/{id}/harvest`.
3. Backend verifies stage is `Bloom`, deletes plant, increments `harvest_count` in metadata, and returns success with new count.
4. Frontend triggers burst animation, removes card, and updates header summary counters.

## 7. Authentication & Authorization
No authentication or authorization is required. The application runs locally for a single user per browser session, backed by a shared SQLite file.

## 8. External Dependencies
- Python FastAPI ecosystem (FastAPI, Uvicorn, SQLModel, Pydantic) for backend API and ORM.
- React and Vite for frontend bundling and UI component rendering.
- No external cloud services or third-party APIs are required.

## 9. Architectural Decisions
1. **SQLite with SQLModel**: Provides lightweight, zero-configuration relational persistence that satisfies persistence requirements across reloads.
2. **FastAPI & Pydantic**: Guarantees robust server-side data validation matching client requirements.
3. **Vite + React SPA**: Delivers rapid client-side rendering with SVG-based custom graphics and smooth CSS animations.
4. **CORS Enabled**: Configured on FastAPI backend to support local development where frontend and backend run on different ports.

## 10. Contracts

### 10.1 Pinned Versions
| Package | Minimum version |
| :--- | :--- |
| python | >=3.10 |
| fastapi | >=0.100 |
| uvicorn | >=0.22 |
| sqlmodel | >=0.0.14 |
| pydantic | >=2.0 |
| node | >=18.0 |
| react | >=18.2 |
| react-dom | >=18.2 |
| vite | >=5.0 |
| @vitejs/plugin-react | >=4.2 |
| typescript | >=5.0 |
| vitest | >=1.0 |

### 10.2 Ports & URLs
| Service | Port | Base URL |
| :--- | :--- | :--- |
| Backend | 8000 | http://localhost:8000 |
| Frontend | 5173 | http://localhost:5173 |
| Database | N/A | sqlite:///./pocket_garden.db |
| API Prefix | N/A | /api/v1 |

### 10.3 Environment Variables
| Name | Used by | Example value | Required (yes/no) |
| :--- | :--- | :--- | :--- |
| VITE_API_BASE_URL | Frontend | http://localhost:8000/api/v1 | no |

### 10.4 Module & Import Conventions
- **Backend working directory**: `backend/`
- **Python import root**: `from app.models import Plant` when run from `backend/`
- **Exact app entrypoint**: `app.main:app`
- **Frontend path style**: Relative imports with `.tsx` extensions for React components and `.ts` for utilities/types.

### 10.5 API Schemas
**Error Response Shape** (applies to all 400, 422, 404 errors):
```json
{
  "detail": "Human-readable error message"
}
```

**GET /api/v1/garden**
- Request: `null`
- Response:
```json
{
  "plants": [
    {
      "id": 1,
      "name": "Sunny",
      "type": "sunflower",
      "stage": "Seed"
    }
  ],
  "harvest_count": 3
}
```

**POST /api/v1/plants**
- Request:
```json
{
  "name": "Sunny",
  "type": "sunflower"
}
```
- Response:
```json
{
  "id": 1,
  "name": "Sunny",
  "type": "sunflower",
  "stage": "Seed"
}
```

**PATCH /api/v1/plants/{id}/water**
- Request: `null`
- Response:
```json
{
  "id": 1,
  "name": "Sunny",
  "type": "sunflower",
  "stage": "Sprout"
}
```

**DELETE /api/v1/plants/{id}/harvest**
- Request: `null`
- Response:
```json
{
  "success": true,
  "harvest_count": 4
}
```

**DELETE /api/v1/plants/{id}**
- Request: `null`
- Response:
```json
{
  "success": true
}
```

### 10.6 Module Interfaces
- **Backend**:
  - `backend/app/database.py` | `get_session`, `init_db` | `get_session() -> Generator`, `init_db() -> None`
  - `backend/app/models.py` | `Plant`, `AppMetadata` | SQLModel table definitions
  - `backend/app/schemas.py` | `PlantCreate`, `PlantRead`, `GardenRead`, `HarvestResponse` | Pydantic models
- **Frontend**:
  - `frontend/src/api.ts` | `getGarden`, `createPlant`, `waterPlant`, `harvestPlant`, `removePlant` | `getGarden() -> Promise<GardenResponse>`, `createPlant(data: PlantCreate) -> Promise<Plant>`, `waterPlant(id: number) -> Promise<Plant>`, `harvestPlant(id: number) -> Promise<{success: boolean, harvest_count: number}>`, `removePlant(id: number) -> Promise<{success: boolean}>`
  - `frontend/src/components/Header.tsx` | `Header` | props: `{ plantCount: number, harvestCount: number, onOpenAdd: () => void }`
  - `frontend/src/components/PlantCard.tsx` | `PlantCard` | props: `{ plant: Plant, onWater: (id: number) => void, onHarvest: (id: number) => void, onRemove: (id: number) => void }`
  - `frontend/src/components/AddPlantModal.tsx` | `AddPlantModal` | props: `{ isOpen: boolean, onClose: () => void, onSubmit: (name: string, type: PlantType) => void }`
  - `frontend/src/components/ConfirmModal.tsx` | `ConfirmModal` | props: `{ isOpen: boolean, plantName: string, onConfirm: () => void, onCancel: () => void }`
  - `frontend/src/components/EmptyState.tsx` | `EmptyState` | props: `{ onOpenAdd: () => void }`
  - `frontend/src/components/PlantSvg.tsx` | `PlantSvg` | props: `{ type: PlantType, stage: PlantStage }`

### 10.7 Commands
```yaml
backend_install: cd backend && pip install -r requirements.txt
backend_import_check: cd backend && python -c "from app.main import app"
backend_test: cd backend && pytest
backend_run: cd backend && uvicorn app.main:app --reload --port 8000
frontend_install: cd frontend && npm install
frontend_typecheck: cd frontend && npx tsc --noEmit
frontend_test: cd frontend && npx vitest run
frontend_build: cd frontend && npm run build
frontend_run: cd frontend && npm run dev -- --port 5173
```

## 11. Out of Scope
- User authentication, login sessions, and multi-user isolation.
- Cloud deployment pipelines, clustering, and horizontal database scaling.
- Exporting or importing garden JSON backups.
- Internationalization and multi-language localization.