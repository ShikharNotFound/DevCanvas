# Outbreak
Backend: `cd backend && pip install -r requirements.txt && uvicorn app.main:app --port 8000`
Frontend: `cd frontend && npm ci && npm run dev` then open http://localhost:5173
Tests: `cd backend && python -m pytest tests`

Start with a fresh database: delete any old `backend/zombie.db`.
