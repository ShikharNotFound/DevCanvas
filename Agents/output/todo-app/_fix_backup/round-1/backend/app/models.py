from sqlmodel import SQLModel, Field

class Task(SQLModel):
    id: int = Field(default=None, primary_key=True)
    title: str = Field(max_length=100, nullable=False)
    is_completed: bool = Field(default=False, nullable=False)