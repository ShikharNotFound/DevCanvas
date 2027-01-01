import os
from typing import Generator

from fastapi import Depends
from sqlmodel import Session, SQLModel, create_engine

# Retrieve the database URL from environment variables.
# Use a default value for development/testing if not set.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./zombie.db")

# Create the SQLModel engine. For SQLite we need to allow the same thread usage.
engine_kwargs = {}
if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, echo=False, **engine_kwargs)

# Ensure all tables are created at startup.
SQLModel.metadata.create_all(engine)


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that provides a database session.

    Usage:
        def endpoint(db: Session = Depends(get_db)):
            ...

    The session is automatically closed after the request is processed.
    """
    with Session(engine) as session:
        yield session


__all__ = ["get_db"]