import os, tempfile
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/t.db"

from fastapi.testclient import TestClient
from app import simulation as sim
from app.main import app

client = TestClient(app)
NEW = {"num_humans": 30, "num_zombies": 10, "num_walls": 20, "seed": 7}


def blank(**cells):
    g = sim.new_grid(0, 0, 0, 1)
    for kind, spots in cells.items():
        for r, c in spots:
            g[r][c] = sim.cell(kind, 1 if kind == "infected" else None)
    return g


def test_infection_takes_three_turns():
    g, t, *_ = sim.run_turn(blank(zombie=[(0, 0)], human=[(0, 1)], wall=[(0, 2), (1, 1)]), 0)
    assert g[0][1] == sim.cell("infected", 1)
    g, t, *_ = sim.run_turn(g, t)
    assert g[0][1]["turns_infected"] == 2
    assert sim.run_turn(g, t)[0][0][1]["type"] == "zombie"


def test_win_only_at_turn_50():
    g = blank(human=[(5, 5)])
    assert sim.run_turn(g, 48)[2] == "active"
    assert sim.run_turn(g, 49)[2] == "won"


def test_area_actions():
    g = blank(infected=[(0, 0), (1, 1)])
    cured, ap, _ = sim.apply_actions(g, 3, [{"type": "drop_cure", "row": 0, "col": 0}], 1)
    assert ap == 1 and len(sim.find(cured, "human")) == 2
    hit, ap, _ = sim.apply_actions(g, 3, [{"type": "call_airstrike", "row": 0, "col": 0}], 1)
    assert ap == 0 and not sim.find(hit, "infected")


def test_api_points_errors_replay():
    game = client.post("/api/v1/games", json=NEW).json()
    assert game["grid"] == client.post("/api/v1/games", json=NEW).json()["grid"]
    url = f"/api/v1/games/{game['game_id']}"
    strike = {"actions": [{"type": "call_airstrike", "row": 3, "col": 3}]}
    after = client.post(url + "/actions", json=strike).json()
    assert after["action_points"] == 0 and after["turn"] == 0
    bad = client.post(url + "/actions", json=strike)
    assert bad.status_code == 400 and "points" in bad.json()["message"]
    assert client.get(url).json() == after
    out = client.post(url + "/actions", json={"actions": [{"type": "drop_cure", "row": 20, "col": 0}]})
    assert out.status_code == 400 and "message" in out.json()
    ended = client.post(url + "/end-turn").json()
    assert ended["turn"] == 1 and ended["action_points"] == 3
    assert client.get(url + "/turns/0").json()["grid"] == after["grid"]
    assert client.get("/api/v1/leaderboard").json() == []
