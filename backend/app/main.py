from fastapi import FastAPI
from app.api import auth, projects
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="DevCanvas API")

#middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(projects.router, prefix="/projects", tags=["projects"])