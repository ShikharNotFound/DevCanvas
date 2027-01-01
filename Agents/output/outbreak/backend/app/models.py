from __future__ import annotations

import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import JSON
from sqlmodel import Field, SQLModel


class GameStatus(str, Enum):
    active = "active"
    won = "won"
    lost = "lost"


class CellType(str, Enum):
    empty = "empty"
    human = "human"
    infected = "infected"
    zombie = "zombie"
    wall = "wall"


def _empty_grid() -> list[list[dict]]:
    return [
        [{"type": CellType.empty.value, "turns_infected": None} for _ in range(20)]
        for _ in range(20)
    ]


class Game(SQLModel, table=True):
    __tablename__ = "game"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    seed: int
    status: GameStatus = Field(default=GameStatus.active)
    turn: int = Field(default=0)
    action_points: int = Field(default=3)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TurnState(SQLModel, table=True):
    __tablename__ = "turn_state"

    id: int | None = Field(default=None, primary_key=True)
    game_id: uuid.UUID = Field(foreign_key="game.id", index=True)
    turn: int
    grid: list[list[dict]] = Field(default_factory=_empty_grid, sa_type=JSON)
    event_log: list[str] = Field(default_factory=list, sa_type=JSON)


__all__ = ["Game", "TurnState"]