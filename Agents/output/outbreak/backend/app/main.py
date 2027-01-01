import logging
import os
import threading
import uuid

from fastapi import Depends, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlmodel import Session
from starlette.exceptions import HTTPException as StarletteError

from app import crud
from app.deps import get_db
from app.schemas import ActionRequest, GameCreate

logging.basicConfig(level=os.getenv("LOG_LEVEL", "info").upper())
app = FastAPI(title="Zombie Simulator")
app.add_middleware(CORSMiddleware, allow_methods=["*"], allow_headers=["*"],
                   allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")])
# One writer at a time, so a double click cannot play a turn twice (single server process).
lock = threading.Lock()


@app.exception_handler(StarletteError)
def http_error(_, exc):
    return JSONResponse({"message": exc.detail}, exc.status_code)


@app.exception_handler(RequestValidationError)
def invalid(_, exc):
    msg = "; ".join(f"{'.'.join(map(str, e['loc'][1:])) or 'request'}: {e['msg']}" for e in exc.errors())
    return JSONResponse({"message": msg}, 400)


def load(db: Session, game_id: str, active=False):
    try:
        game = crud.db_game(db, uuid.UUID(game_id))
    except ValueError:
        raise HTTPException(400, "Invalid game ID")
    if game is None:
        raise HTTPException(404, "Game not found")
    if active and game.status.value != "active":
        raise HTTPException(409, "Game is already over")
    return game


@app.post("/api/v1/games", status_code=201)
def create(payload: GameCreate, db: Session = Depends(get_db)):
    return crud.view(db, crud.create_game(db, payload))


@app.get("/api/v1/games")
def games(db: Session = Depends(get_db)):
    return [{"game_id": str(g.id), "seed": g.seed, "turn": g.turn, "status": g.status.value}
            for g in crud.list_games(db)]


@app.get("/api/v1/games/{game_id}")
def resume(game_id: str, db: Session = Depends(get_db)):
    return crud.view(db, load(db, game_id))


@app.get("/api/v1/games/{game_id}/turns/{turn}")
def replay(game_id: str, turn: int, db: Session = Depends(get_db)):
    row = crud.turn_state(db, load(db, game_id).id, turn) if 0 <= turn <= 50 else None
    if row is None:
        raise HTTPException(404, "Turn not found")
    return {"turn": row.turn, "grid": row.grid, "event_log": row.event_log}


@app.post("/api/v1/games/{game_id}/actions")
def actions(game_id: str, payload: ActionRequest, db: Session = Depends(get_db)):
    with lock:
        game = load(db, game_id, active=True)
        try:
            crud.act(db, game, [a.model_dump() for a in payload.actions])
        except ValueError as exc:
            raise HTTPException(400, str(exc))
        return crud.view(db, game)


@app.post("/api/v1/games/{game_id}/end-turn")
def end(game_id: str, db: Session = Depends(get_db)):
    with lock:
        game = load(db, game_id, active=True)
        crud.end_turn(db, game)
        return crud.view(db, game)


@app.get("/api/v1/leaderboard")
def leaderboard(db: Session = Depends(get_db)):
    return crud.leaderboard(db)
