from datetime import datetime
from uuid import UUID

from app import runner
from pydantic import BaseModel, ConfigDict, Field, computed_field


class ProjectCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=8000)  # same limit as the PM agent


class ProjectOut(BaseModel):
    id: UUID
    name: str
    description: str
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

    @computed_field
    @property
    def result(self) -> str | None:
        return runner.result(self.id) if self.status == "completed" else None


class ProjectList(BaseModel):
    projects: list[ProjectOut]
