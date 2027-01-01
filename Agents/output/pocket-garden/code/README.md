# Pocket Garden

Pocket Garden is a web application featuring a Python FastAPI backend, a SQLite database, and a Vite + TypeScript frontend. Users can add seeds (sunflower, cactus, tulip), water them through growth stages (Seed, Sprout, Bud, Bloom), harvest mature plants to increase a persistent harvest count, and remove plants with confirmation.

## Tech Stack
- **Frontend**: React, TypeScript, Vite, SVG
- **Backend**: Python, FastAPI, SQLModel, SQLite
- **Styling**: Custom CSS conforming to the Hand-Drawn Storybook design guidelines

## Project Structure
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

## Setup & Running Instructions

### Backend
1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

### Frontend
1. Open a second terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev -- --port 5173
   ```
4. Access the application in your browser at `http://localhost:5173`.