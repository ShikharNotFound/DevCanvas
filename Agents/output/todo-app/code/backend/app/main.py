from fastapi import FastAPI, Depends, HTTPException
from sqlmodel import SQLModel, Session, select
import os
from app.models import Task
from app.schemas import TaskCreate, TaskUpdate
from app.database import engine, get_session
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_methods=["*"], allow_headers=["*"])

@app.on_event("startup")
def on_startup():
    SQLModel.metadata.create_all(engine)

@app.get("/api/v1/tasks", response_model=list[Task])
def get_tasks(session: Session = Depends(get_session)):
    statement = select(Task).order_by(Task.id)
    tasks = session.exec(statement).all()
    return tasks

@app.post("/api/v1/tasks", response_model=Task)
def create_task(task: TaskCreate, session: Session = Depends(get_session)):
    db_task = Task(title=task.title, is_completed=False)
    session.add(db_task)
    session.commit()
    session.refresh(db_task)
    return db_task

@app.patch("/api/v1/tasks/{id}", response_model=Task)
def update_task(id: int, task_update: TaskUpdate, session: Session = Depends(get_session)):
    db_task = session.get(Task, id)
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    update_data = task_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_task, key, value)
    session.add(db_task)
    session.commit()
    session.refresh(db_task)
    return db_task

@app.delete("/api/v1/tasks/{id}", status_code=204)
def delete_task(id: int, session: Session = Depends(get_session)):
    db_task = session.get(Task, id)
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    session.delete(db_task)
    session.commit()