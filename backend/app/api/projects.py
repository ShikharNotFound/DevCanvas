import asyncio
import os
from uuid import UUID

from app import runner
from app.config import settings
from app.db import get_db
from app.models.project import Project, ProjectStatus
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectList, ProjectOut
from app.utils.deps import get_current_active_user
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.background import BackgroundTask

router = APIRouter()


@router.post("", response_model=ProjectOut, status_code=201)
async def create_project(
    project_data: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    project = Project(
        user_id=current_user.id,
        name=project_data.name,
        description=project_data.description,
        status=ProjectStatus.draft,
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return project


@router.get("", response_model=ProjectList)
async def list_projects(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(
        select(Project)
        .where(Project.user_id == current_user.id)
        .order_by(Project.created_at.desc())
    )
    projects = result.scalars().all()
    return {"projects": projects}


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    project = await db.get(Project, project_id)
    if not project or project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/{project_id}", status_code=204)
async def delete_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    project = await db.get(Project, project_id)
    if not project or project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.status == ProjectStatus.generating:
        raise HTTPException(status_code=409, detail="Wait for generation to finish before deleting")
    await db.delete(project)
    await db.commit()
    await asyncio.to_thread(runner.remove, project_id)
    return None


@router.post("/{project_id}/generate", response_model=ProjectOut, status_code=202)
async def generate_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    project = await get_project(project_id, db, current_user)
    if not settings.GENERATION_ENABLED:
        raise HTTPException(
            status_code=403, detail="Generation is off. Set GENERATION_ENABLED=true in backend/.env"
        )
    # Conditional update so two clicks cannot start two runs
    result = await db.execute(
        update(Project)
        .where(Project.id == project_id, Project.status != ProjectStatus.generating)
        .values(status=ProjectStatus.generating)
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=409, detail="Already generating")
    await db.commit()
    await db.refresh(project)
    runner.start(project.id, project.description)
    return project


@router.get("/{project_id}/log")
async def project_log(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    await get_project(project_id, db, current_user)
    return {"log": runner.read_log(project_id)}


@router.get("/{project_id}/download")
async def download_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    project = await get_project(project_id, db, current_user)
    if project.status == ProjectStatus.generating:
        raise HTTPException(status_code=409, detail="Still generating")
    path = await asyncio.to_thread(runner.make_zip, project_id)
    if not path:
        raise HTTPException(status_code=404, detail="No code has been generated yet")
    return FileResponse(
        path,
        filename="project.zip",
        media_type="application/zip",
        background=BackgroundTask(os.remove, path),
    )
