from typing import Generator
from sqlmodel import SQLModel, create_engine, Session
from app.models import Plant, AppMetadata

sqlite_url = "sqlite:///./pocket_garden.db"
engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})

def init_db() -> None:
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        if not session.get(AppMetadata, "harvest_count"):
            session.add(AppMetadata(key="harvest_count", value="0"))
            session.commit()

def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session