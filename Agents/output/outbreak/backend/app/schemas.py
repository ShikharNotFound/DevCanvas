from typing import Literal

from pydantic import BaseModel, Field, model_validator


class GameCreate(BaseModel):
    num_humans: int = Field(ge=1, le=100)
    num_zombies: int = Field(ge=1, le=100)
    num_walls: int = Field(ge=0, le=100)
    seed: int = Field(ge=1, le=999999)

    @model_validator(mode="after")
    def _total(self):
        if self.num_humans + self.num_zombies + self.num_walls > 400:
            raise ValueError("total entities cannot exceed 400")
        return self


class Action(BaseModel):
    type: Literal["build_wall", "drop_cure", "call_airstrike"]
    row: int = Field(ge=0, le=19)
    col: int = Field(ge=0, le=19)


class ActionRequest(BaseModel):
    actions: list[Action] = Field(min_length=1, max_length=3)
