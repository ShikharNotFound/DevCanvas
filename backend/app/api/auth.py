import asyncio

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.user import User as UserModel                    # SQLAlchemy model
from app.schemas.auth import UserCreate, UserLogin, Token, User  # Pydantic schemas
from app.utils.deps import get_current_active_user
from app.utils.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)

router = APIRouter()

# Used to keep response time similar whether or not the email exists
DUMMY_HASH = get_password_hash("dummy-password-for-timing")


class RefreshRequest(BaseModel):
    refresh_token: str


def build_token_response(email: str) -> dict:
    return {
        "access_token": create_access_token({"sub": email}),
        "refresh_token": create_refresh_token({"sub": email}),
        "token_type": "bearer",
    }


async def authenticate(email: str, password: str, db: AsyncSession) -> UserModel:
    email = email.strip().lower()
    result = await db.execute(select(UserModel).where(UserModel.email == email))
    user = result.scalar_one_or_none()

    if not user:
        # Burn the same time as a real check so attackers can't detect valid emails
        await asyncio.to_thread(verify_password, password, DUMMY_HASH)
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    # bcrypt is CPU-heavy, so run it off the event loop
    password_ok = await asyncio.to_thread(verify_password, password, user.hashed_password)
    if not password_ok:
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")

    return user


@router.post("/register", response_model=Token, status_code=201)
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    email = user_data.email.strip().lower()

    # Friendly early check (the DB unique constraint below is the real guard)
    result = await db.execute(select(UserModel).where(UserModel.email == email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed = await asyncio.to_thread(get_password_hash, user_data.password)
    user = UserModel(
        email=email,
        hashed_password=hashed,
        full_name=user_data.full_name,
    )
    db.add(user)

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Email already registered")

    await db.refresh(user)
    return build_token_response(user.email)


@router.post("/login", response_model=Token)
async def login(login_data: UserLogin, db: AsyncSession = Depends(get_db)):
    user = await authenticate(login_data.email, login_data.password, db)
    return build_token_response(user.email)


# Form-based endpoint so Swagger's "Authorize" button works.
# In deps.py use: OAuth2PasswordBearer(tokenUrl="/auth/token")
@router.post("/token", response_model=Token, include_in_schema=False)
async def login_for_swagger(
    form: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    user = await authenticate(form.username, form.password, db)  # username field holds the email
    return build_token_response(user.email)


@router.post("/refresh", response_model=Token)
async def refresh(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    payload = decode_token(body.refresh_token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    email = payload.get("sub")
    if not email:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    result = await db.execute(select(UserModel).where(UserModel.email == email))
    user = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found")

    return build_token_response(user.email)


@router.get("/me", response_model=User)
async def read_users_me(current_user: UserModel = Depends(get_current_active_user)):
    # Return the Pydantic schema, not the SQLAlchemy model
    return User(
        email=current_user.email,
        full_name=current_user.full_name,
        is_active=current_user.is_active,
    )