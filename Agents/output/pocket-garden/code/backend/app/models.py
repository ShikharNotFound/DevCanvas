from typing import Optional

from sqlmodel import Field, SQLModel


class Plant(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(min_length=1, max_length=30)
    type: str
    stage: str = Field(default="Seed")


class AppMetadata(SQLModel, table=True):
    key: str = Field(primary_key=True)
    value: str