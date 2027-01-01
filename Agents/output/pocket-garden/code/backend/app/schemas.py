from pydantic import BaseModel, Field
from typing import List

class PlantCreate(BaseModel):
    name: str = Field(min_length=1, max_length=30)
    type: str

class PlantRead(BaseModel):
    id: int
    name: str
    type: str
    stage: str

class GardenRead(BaseModel):
    plants: List[PlantRead]
    harvest_count: int

class HarvestResponse(BaseModel):
    success: bool
    harvest_count: int