# Personal To-Do List

A lightweight, single-user web application for managing daily tasks. Built with a FastAPI backend and a React frontend, using SQLite for persistent storage.

## Features
- Create, read, update (toggle completion), and delete tasks.
- Responsive UI built with Tailwind CSS.
- RESTful API with automatic OpenAPI documentation.
- Persistent storage using SQLite and SQLModel.

## Tech Stack
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS
- **Backend**: FastAPI, Python 3.11, SQLModel (SQLAlchemy + Pydantic)
- **Database**: SQLite

## Prerequisites
- Python 3.11.0
- Node.js 20.9.0
- npm or yarn

## Setup Instructions

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Ensure `DATABASE_URL` is set to `sqlite:///./tasks.db`.
5. Run the server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   The API will be available at `http://localhost:8000`. You can view the interactive docs at `http://localhost:8000/docs`.

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Ensure `VITE_API_URL` is set to `http://localhost:8000/api/v1`.
4. Run the development server:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:5173`.

## Architecture Documentation

### Data Model
The application uses a single `Task` entity:
- `id`: Integer (Primary Key)
- `title`: String (1-100 characters)
- `is_completed`: Boolean (Default: False)

### API Endpoints
- `GET /api/v1/tasks`: List all tasks.
- `POST /api/v1/tasks`: Create a new task.
- `PATCH /api/v1/tasks/{id}`: Update task completion status.
- `DELETE /api/v1/tasks/{id}`: Remove a task.

### Project Structure
- `backend/app/`: Contains the FastAPI application logic, models, and database configuration.
- `frontend/src/`: Contains the React components, API client, and styles.
- `tasks.db`: The SQLite database file (generated on first run).

## Development Commands
- **Backend Type Check**: `cd backend && python -c "from app.main import app"`
- **Frontend Type Check**: `cd frontend && npx tsc --noEmit`
- **Frontend Build**: `cd frontend && npm run build`