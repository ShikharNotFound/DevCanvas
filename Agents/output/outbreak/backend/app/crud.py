from datetime import datetime, timezone

from sqlmodel import Session, select

from app import simulation as sim
from app.models import Game, GameStatus, TurnState


def turn_state(db: Session, game_id, turn: int):
    return db.exec(select(TurnState).where(
        TurnState.game_id == game_id, TurnState.turn == turn)).first()


def view(db: Session, game: Game) -> dict:
    rows = db.exec(select(TurnState).where(TurnState.game_id == game.id)
                   .order_by(TurnState.turn)).all()
    return {"game_id": str(game.id), "seed": game.seed, "turn": game.turn,
            "status": game.status.value, "action_points": game.action_points,
            "grid": rows[-1].grid, "event_log": [e for row in rows for e in row.event_log]}


def create_game(db: Session, data) -> Game:
    game = Game(seed=data.seed)
    db.add(game)
    db.add(TurnState(game_id=game.id, turn=0, event_log=[], grid=sim.new_grid(
        data.num_humans, data.num_zombies, data.num_walls, data.seed)))
    db.commit()
    return game


def act(db: Session, game: Game, actions: list[dict]):
    row = turn_state(db, game.id, game.turn)
    grid, points, events = sim.apply_actions(row.grid, game.action_points, actions, game.turn + 1)
    row.grid, row.event_log = grid, row.event_log + events
    game.action_points = points
    game.updated_at = datetime.now(timezone.utc)
    db.add(row)
    db.add(game)
    db.commit()


def end_turn(db: Session, game: Game):
    row = turn_state(db, game.id, game.turn)
    grid, turn, status, events = sim.run_turn(row.grid, game.turn)
    game.turn, game.status, game.action_points = turn, GameStatus(status), sim.AP
    game.updated_at = datetime.now(timezone.utc)
    db.add(game)
    db.add(TurnState(game_id=game.id, turn=turn, grid=grid, event_log=events))
    db.commit()


def list_games(db: Session):
    return db.exec(select(Game).order_by(Game.created_at.desc())).all()


def leaderboard(db: Session):
    entries = [
        {"game_id": str(g.id), "seed": g.seed, "survivors": sum(
            c["type"] == "human" for r in turn_state(db, g.id, g.turn).grid for c in r)}
        for g in list_games(db) if g.status != GameStatus.active
    ]
    return sorted(entries, key=lambda e: e["survivors"], reverse=True)[:10]

def db_game(db: Session, game_id):
    return db.get(Game, game_id)
