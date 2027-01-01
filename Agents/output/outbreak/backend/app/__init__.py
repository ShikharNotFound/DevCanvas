"""Zombie outbreak simulator backend package.

This package implements the deterministic zombie-outbreak simulator described in the
System Design Document. It is organized as follows:

- ``models``    : SQLModel database models (``Game``, ``TurnState``).
- ``schemas``   : Pydantic request/response models for the REST API.
- ``crud``      : Database CRUD operations for games and turn snapshots.
- ``simulation``: Core deterministic simulation logic (``run_turn``).
- ``deps``      : FastAPI dependency injection for database sessions.
- ``main``      : FastAPI application entry point and route definitions.

The Python import root is ``app`` (e.g. ``from app.models import Game``), and the
application entrypoint is ``app.main:app``. All backend commands are run from the
``backend/`` working directory.
"""

__version__ = "1.0.0"

__all__ = ["__version__"]