import logging
from contextlib import asynccontextmanager

from app import runner
from app.api import auth, projects
from app.config import settings
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        await runner.recover()
    except Exception:
        logging.getLogger("devcanvas").warning("Could not reset interrupted runs", exc_info=True)
    yield
    runner.shutdown()


app = FastAPI(title="DevCanvas API", lifespan=lifespan)

# middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(projects.router, prefix="/projects", tags=["projects"])
