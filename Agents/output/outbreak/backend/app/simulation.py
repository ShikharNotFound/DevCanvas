"""Pure, deterministic game rules. No database or web code."""
import random
from copy import deepcopy

SIZE, MAX_TURNS, AP, ZOMBIFY_AT = 20, 50, 3, 3
COST = {"build_wall": 1, "drop_cure": 2, "call_airstrike": 3}
DIRS = ((-1, 0), (0, -1), (0, 1), (1, 0))


def cell(kind="empty", turns=None):
    return {"type": kind, "turns_infected": turns}


def new_grid(humans, zombies, walls, seed):
    kinds = ["human"] * humans + ["zombie"] * zombies + ["wall"] * walls
    kinds += ["empty"] * (SIZE * SIZE - len(kinds))
    random.Random(seed).shuffle(kinds)
    return [[cell(k) for k in kinds[r * SIZE:(r + 1) * SIZE]] for r in range(SIZE)]


def find(grid, kind):
    return [(r, c) for r in range(SIZE) for c in range(SIZE) if grid[r][c]["type"] == kind]


def neighbours(r, c):
    return [(r + a, c + b) for a, b in DIRS if 0 <= r + a < SIZE and 0 <= c + b < SIZE]


def dist(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def apply_actions(grid, points, actions, turn):
    """All or nothing: raises ValueError without touching the input."""
    cost = sum(COST[a["type"]] for a in actions)
    if cost > points:
        raise ValueError(f"Not enough action points: need {cost}, have {points}")
    grid, events = deepcopy(grid), []
    for a in actions:
        kind, r, c = a["type"], a["row"], a["col"]
        area = [(i, j) for i in range(max(r - 1, 0), min(r + 2, SIZE))
                for j in range(max(c - 1, 0), min(c + 2, SIZE))]
        if kind == "build_wall":
            if grid[r][c]["type"] != "empty":
                raise ValueError(f"Cell ({r},{c}) is occupied")
            grid[r][c] = cell("wall")
            events.append(f"T{turn}: Wall built at ({r},{c})")
        elif kind == "drop_cure":
            sick = [(i, j) for i, j in area if grid[i][j]["type"] == "infected"]
            for i, j in sick:
                grid[i][j] = cell("human")
            events.append(f"T{turn}: Cure at ({r},{c}) saved {len(sick)}")
        else:
            dead = sum(grid[i][j]["type"] in ("human", "infected", "zombie") for i, j in area)
            for i, j in area:
                grid[i][j] = cell()
            events.append(f"T{turn}: Airstrike at ({r},{c}) caused {dead} deaths")
    return grid, points - cost, events


def _move(grid, src, dst):
    grid[dst[0]][dst[1]], grid[src[0]][src[1]] = grid[src[0]][src[1]], cell()


def run_turn(grid, turn):
    """Advance from `turn`. Returns (grid, new_turn, status, events)."""
    grid, turn, events = deepcopy(grid), turn + 1, []

    for z in find(grid, "zombie"):
        humans = find(grid, "human")
        if not humans:
            break
        target = min(humans, key=lambda h: (dist(z, h), h))
        options = [n for n in neighbours(*z) if grid[n[0]][n[1]]["type"] == "empty"
                   and dist(n, target) < dist(z, target)]
        if options:
            _move(grid, z, min(options, key=lambda n: dist(n, target)))

    zombies = find(grid, "zombie")
    for h in find(grid, "human") if zombies else []:
        threat = min(zombies, key=lambda z: (dist(h, z), z))
        options = [n for n in neighbours(*h) if grid[n[0]][n[1]]["type"] == "empty"
                   and dist(n, threat) > dist(h, threat)]
        if options:
            _move(grid, h, max(options, key=lambda n: dist(n, threat)))

    for r, c in find(grid, "infected"):
        turns = grid[r][c]["turns_infected"] + 1
        if turns >= ZOMBIFY_AT:
            grid[r][c] = cell("zombie")
            events.append(f"T{turn}: Human at ({r},{c}) turned into a zombie")
        else:
            grid[r][c] = cell("infected", turns)

    zombies = set(find(grid, "zombie"))
    for r, c in find(grid, "human"):
        if zombies.intersection(neighbours(r, c)):
            grid[r][c] = cell("infected", 1)
            events.append(f"T{turn}: Human infected at ({r},{c})")

    healthy = len(find(grid, "human"))
    status = "lost" if not healthy else "won" if turn >= MAX_TURNS else "active"
    events.append(f"T{turn}: {healthy} healthy, {len(find(grid, 'infected'))} infected, "
                  f"{len(find(grid, 'zombie'))} zombies")
    return grid, turn, status, events
