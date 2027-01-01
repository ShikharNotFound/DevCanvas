from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from sqlmodel import Session, select
from contextlib import asynccontextmanager

from app.database import init_db, get_session
from app.models import Plant, AppMetadata
from app.schemas import PlantCreate, PlantRead, GardenRead, HarvestResponse

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(title="Pocket Garden API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    error_msg = "Validation error"
    try:
        errs = exc.errors()
        if errs and "msg" in errs[0]:
            error_msg = errs[0]["msg"]
    except Exception:
        pass
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": error_msg, "error": error_msg},
    )

VALID_TYPES = {"sunflower", "cactus", "tulip"}
STAGES = ["Seed", "Sprout", "Bud", "Bloom"]

@app.get("/api/v1/garden", response_model=GardenRead)
def get_garden(session: Session = Depends(get_session)):
    plants = session.exec(select(Plant)).all()
    meta = session.get(AppMetadata, "harvest_count")
    harvest_count = int(meta.value) if meta else 0
    return GardenRead(plants=[PlantRead(id=p.id, name=p.name, type=p.type, stage=p.stage) for p in plants], harvest_count=harvest_count)

@app.post("/api/v1/plants", response_model=PlantRead, status_code=status.HTTP_201_CREATED)
def create_plant(plant_in: PlantCreate, session: Session = Depends(get_session)):
    if plant_in.type not in VALID_TYPES:
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={"detail": "Invalid plant type", "error": "Invalid plant type"},
        )
    if not plant_in.name.strip():
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={"detail": "Plant name cannot be empty", "error": "Plant name cannot be empty"},
        )
    
    plant = Plant(name=plant_in.name.strip(), type=plant_in.type, stage="Seed")
    session.add(plant)
    session.commit()
    session.refresh(plant)
    return PlantRead(id=plant.id, name=plant.name, type=plant.type, stage=plant.stage)

@app.patch("/api/v1/plants/{id}/water", response_model=PlantRead)
def water_plant(id: int, session: Session = Depends(get_session)):
    plant = session.get(Plant, id)
    if not plant:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"detail": "Plant not found", "error": "Plant not found"},
        )
    
    try:
        current_idx = STAGES.index(plant.stage)
    except ValueError:
        current_idx = 0
        
    if current_idx >= len(STAGES) - 1:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"detail": "Plant is already in Bloom and cannot be watered further", "error": "Plant is already in Bloom and cannot be watered further"},
        )
        
    plant.stage = STAGES[current_idx + 1]
    session.add(plant)
    session.commit()
    session.refresh(plant)
    return PlantRead(id=plant.id, name=plant.name, type=plant.type, stage=plant.stage)

@app.delete("/api/v1/plants/{id}/harvest", response_model=HarvestResponse)
def harvest_plant(id: int, session: Session = Depends(get_session)):
    plant = session.get(Plant, id)
    if not plant:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"detail": "Plant not found", "error": "Plant not found"},
        )
    
    if plant.stage != "Bloom":
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"detail": "Only plants in Bloom stage can be harvested", "error": "Only plants in Bloom stage can be harvested"},
        )
        
    session.delete(plant)
    
    meta = session.get(AppMetadata, "harvest_count")
    new_count = (int(meta.value) + 1) if meta else 1
    if meta:
        meta.value = str(new_count)
        session.add(meta)
    else:
        session.add(AppMetadata(key="harvest_count", value=str(new_count)))
        
    session.commit()
    return HarvestResponse(success=True, harvest_count=new_count)

@app.delete("/api/v1/plants/{id}")
def remove_plant(id: int, session: Session = Depends(get_session)):
    plant = session.get(Plant, id)
    if not plant:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"detail": "Plant not found", "error": "Plant not found"},
        )
    
    session.delete(plant)
    session.commit()
    return {"success": True}