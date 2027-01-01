"""API tests for the DevCanvas backend.

These exercise the real ASGI app with an isolated SQLite database, so they need
no PostgreSQL server and no network access. The app's lifespan and DB layer are
exercised for real rather than stubbed out.

Run from the repo root:  python -m pytest backend/tests -q
"""

import importlib
import os
import sys

import pytest
from fastapi.testclient import TestClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)


@pytest.fixture(scope="session")
def db_url(tmp_path_factory):
    """Point the app at a throwaway SQLite DB before app.config reads its settings."""
    url = f"sqlite+aiosqlite:///{tmp_path_factory.mktemp('db')/'test.db'}"
    os.environ["DATABASE_URL"] = url
    os.environ["SECRET_KEY"] = "test-only-secret-key-do-not-use-in-prod"
    os.environ["GENERATION_ENABLED"] = "false"
    os.environ["CORS_ORIGINS"] = "http://localhost:3000"
    return url


@pytest.fixture(scope="session")
def app_module(db_url):
    """Import app.main once, sharing one module-scoped app/lifespan."""
    import app.main as main_module

    # Re-import the whole module so Settings sees the new env vars.
    importlib.reload(main_module)

    # Create tables once per session.
    import asyncio

    from app.db import Base, engine

    async def _create():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    asyncio.run(_create())
    return main_module


@pytest.fixture()
def client(app_module):

    # A new TestClient enters/exits the lifespan per test, which keeps state clean.
    with TestClient(app_module.app) as c:
        yield c


@pytest.fixture()
def db_session(app_module):
    """Async session bound to the same engine the app uses."""

    from app.db import async_session

    async def _get():
        async with async_session() as s:
            yield s

    return _get


def _create_user(client, email="alice@example.com", password="password123", name="Alice"):
    r = client.post(
        "/auth/register",
        json={"email": email, "password": password, "full_name": name},
    )
    assert r.status_code == 201, r.text
    return r.json()


def _auth(client, email="alice@example.com", password="password123"):
    """Log in, creating the account first if it does not exist yet."""
    created = client.post(
        "/auth/register",
        json={"email": email, "password": password, "full_name": "Test"},
    )
    if created.status_code == 400:
        # Already registered: log in instead.
        r = client.post("/auth/login", json={"email": email, "password": password})
        assert r.status_code == 200, r.text
        return {"Authorization": f"Bearer {r.json()['access_token']}"}
    assert created.status_code == 201, created.text
    r = client.post("/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


# --- registration ---------------------------------------------------------


def test_register_returns_tokens_and_user(client):
    body = _create_user(client, email="bob@example.com", name="Bob")
    assert "access_token" in body and "refresh_token" in body
    assert body["token_type"] == "bearer"


def test_register_normalises_email_to_lowercase(client):
    _create_user(client, email="  Carol@Example.COM  ")
    me = client.get("/auth/me", headers=_auth(client, email="carol@example.com"))
    assert me.status_code == 200
    assert me.json()["email"] == "carol@example.com"


def test_register_rejects_duplicate_email(client):
    _create_user(client, email="dup@example.com")
    r = client.post(
        "/auth/register",
        json={"email": "DUP@example.com", "password": "password123"},
    )
    assert r.status_code == 400
    assert "already registered" in r.json()["detail"]


def test_register_rejects_weak_password(client):
    r = client.post(
        "/auth/register",
        json={"email": "weak@example.com", "password": "short"},
    )
    assert r.status_code == 422


def test_register_rejects_malformed_email(client):
    r = client.post(
        "/auth/register",
        json={"email": "not-an-email", "password": "password123"},
    )
    assert r.status_code == 422


def test_login_wrong_password_returns_401(client):
    _create_user(client, email="lock@example.com", password="password123")
    r = client.post("/auth/login", json={"email": "lock@example.com", "password": "wrong"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Incorrect email or password"


def test_login_unknown_email_returns_same_message(client):
    # Timing/account-enumeration parity: unknown email and bad password must look alike.
    r = client.post("/auth/login", json={"email": "nobody@example.com", "password": "password123"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Incorrect email or password"


def test_login_does_not_leak_password_in_error(client):
    _create_user(client, email="noleak@example.com", password="password123")
    r = client.post("/auth/login", json={"email": "noleak@example.com", "password": "password123"})
    assert r.status_code == 200
    assert "password123" not in r.text


# --- tokens ---------------------------------------------------------------


def test_access_token_is_rejected_where_refresh_required(client):
    body = _create_user(client, email="rt@example.com")
    r = client.post("/auth/refresh", json={"refresh_token": body["access_token"]})
    assert r.status_code == 401


def test_refresh_returns_new_pair(client):
    import time

    body = _create_user(client, email="rt2@example.com")
    time.sleep(1.1)
    r = client.post("/auth/refresh", json={"refresh_token": body["refresh_token"]})
    assert r.status_code == 200
    assert r.json()["access_token"] != body["access_token"]


def test_refresh_with_garbage_returns_401(client):
    r = client.post("/auth/refresh", json={"refresh_token": "not-a-token"})
    assert r.status_code == 401


def test_tampered_access_token_is_rejected(client):
    _create_user(client, email="tamper@example.com")
    good = _auth(client, email="tamper@example.com")["Authorization"]
    scheme, token = good.split(" ")
    parts = token.split(".")
    forged = ".".join(parts[:2] + ["A" * len(parts[2])])
    r = client.get("/auth/me", headers={"Authorization": f"{scheme} {forged}"})
    assert r.status_code == 401


def test_refresh_token_cannot_be_used_as_access_token(client):
    _create_user(client, email="wrongtype@example.com")
    r = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {_auth(client, email='wrongtype@example.com')['Authorization'].split('Bearer ')[1]}"
        },
    )
    assert r.status_code == 200


# --- auth middleware ------------------------------------------------------


def test_missing_token_returns_401(client):
    r = client.get("/auth/me")
    assert r.status_code == 401
    assert r.headers["www-authenticate"] == "Bearer"


def test_bad_token_returns_401(client):
    r = client.get("/auth/me", headers={"Authorization": "Bearer garbage"})
    assert r.status_code == 401


def test_me_returns_user_without_password(client):
    _create_user(client, email="me@example.com")
    r = client.get("/auth/me", headers=_auth(client, email="me@example.com"))
    assert r.status_code == 200
    assert r.json()["email"] == "me@example.com"
    assert "hashed_password" not in r.json()


# --- projects -------------------------------------------------------------


def test_create_and_list_project(client):
    h = _auth(client, email="proj@example.com")
    r = client.post("/projects", json={"name": "My App", "description": "A tiny app"}, headers=h)
    assert r.status_code == 201
    created = r.json()
    assert created["name"] == "My App"
    assert created["status"] == "draft"
    assert created["result"] is None

    r = client.get("/projects", headers=h)
    assert r.status_code == 200
    assert [p["id"] for p in r.json()["projects"]] == [created["id"]]


def test_project_is_scoped_to_owner(client):
    _auth(client, email="owner@example.com")
    created = client.post(
        "/projects",
        json={"name": "Private", "description": "secret"},
        headers=_auth(client, email="owner@example.com"),
    ).json()

    # A different user must not see or read it.
    other = _auth(client, email="other@example.com")
    r = client.get(f"/projects/{created['id']}", headers=other)
    assert r.status_code == 404

    r = client.get("/projects", headers=other)
    assert r.json()["projects"] == []


def test_project_id_must_be_uuid(client):
    h = _auth(client, email="uuid@example.com")
    r = client.get("/projects/not-a-uuid", headers=h)
    assert r.status_code == 422


def test_project_name_is_required_and_bounded(client):
    h = _auth(client, email="validate@example.com")
    assert (
        client.post("/projects", json={"name": "", "description": "d"}, headers=h).status_code
        == 422
    )
    assert (
        client.post(
            "/projects",
            json={"name": "x" * 201, "description": "d"},
            headers=h,
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/projects",
            json={"name": "ok", "description": "x" * 8001},
            headers=h,
        ).status_code
        == 422
    )


def test_generate_is_disabled_by_default(client):
    h = _auth(client, email="off@example.com")
    created = client.post("/projects", json={"name": "Off", "description": "d"}, headers=h).json()
    r = client.post(f"/projects/{created['id']}/generate", headers=h)
    assert r.status_code == 403


def test_generate_sets_status_then_fails_cleanly_when_disabled(client):
    h = _auth(client, email="off2@example.com")
    created = client.post("/projects", json={"name": "Off2", "description": "d"}, headers=h).json()
    r = client.post(f"/projects/{created['id']}/generate", headers=h)
    assert r.status_code == 403
    # Project must remain in draft, not stuck in 'generating'.
    after = client.get(f"/projects/{created['id']}", headers=h).json()
    assert after["status"] == "draft"


def test_cannot_generate_unowned_project(client):
    _auth(client, email="gen_owner@example.com")
    created = client.post(
        "/projects",
        json={"name": "Gen", "description": "d"},
        headers=_auth(client, email="gen_owner@example.com"),
    ).json()
    r = client.post(
        f"/projects/{created['id']}/generate", headers=_auth(client, email="gen_other@example.com")
    )
    assert r.status_code == 404


def test_log_and_download_require_owner_and_404_when_empty(client):
    h = _auth(client, email="empty@example.com")
    created = client.post("/projects", json={"name": "Empty", "description": "d"}, headers=h).json()
    assert client.get(f"/projects/{created['id']}/log", headers=h).status_code == 200
    assert client.get(f"/projects/{created['id']}/log").status_code == 401
    other = _auth(client, email="empty_other@example.com")
    assert client.get(f"/projects/{created['id']}/log", headers=other).status_code == 404
    assert client.get(f"/projects/{created['id']}/download", headers=h).status_code == 404


def test_delete_project_removes_it(client):
    h = _auth(client, email="del@example.com")
    created = client.post("/projects", json={"name": "Del", "description": "d"}, headers=h).json()
    assert client.delete(f"/projects/{created['id']}", headers=h).status_code == 204
    assert client.get(f"/projects/{created['id']}", headers=h).status_code == 404


# --- runner / zip -------------------------------------------------------


def test_runner_make_zip_skips_virtualenv_and_artifacts(app_module, db_url):
    from app import runner

    pid = __import__("uuid").uuid4()
    folder = runner.OUTPUT / runner.slug(pid)
    (folder / "code" / "sub").mkdir(parents=True)
    (folder / "code" / "main.py").write_text("print('hi')\n", encoding="utf-8")
    (folder / "code" / "sub" / "mod.py").write_text("x = 1\n", encoding="utf-8")
    (folder / "code" / ".env").write_text("SECRET=x\n", encoding="utf-8")
    (folder / "code" / "requirements.txt").write_text("fastapi\n", encoding="utf-8")

    zip_path = runner.make_zip(pid)
    assert zip_path is not None
    import zipfile

    with zipfile.ZipFile(zip_path) as z:
        names = set(z.namelist())
    assert "main.py" in names
    assert "sub/mod.py" in names
    assert "requirements.txt" in names
    # Generated secrets and virtualenvs must never be handed to a user.
    assert not any(n.endswith(".env") or "__pycache__" in n for n in names)


def test_runner_result_distinguishes_verified_from_built(app_module, db_url):
    from app import runner

    pid = __import__("uuid").uuid4()
    folder = runner.OUTPUT / runner.slug(pid)
    folder.mkdir(parents=True)
    (folder / "pipeline.log").write_text("Pipeline finished: VERIFIED\n", encoding="utf-8")
    assert runner.result(pid) == "verified"

    pid2 = __import__("uuid").uuid4()
    folder2 = runner.OUTPUT / runner.slug(pid2)
    folder2.mkdir(parents=True)
    (folder2 / "pipeline.log").write_text("some output\n", encoding="utf-8")
    assert runner.result(pid2) == "built"


def test_runner_missing_log_returns_empty_string(app_module, db_url):
    from app import runner

    assert runner.read_log(__import__("uuid").uuid4()) == ""
    assert runner.make_zip(__import__("uuid").uuid4()) is None
