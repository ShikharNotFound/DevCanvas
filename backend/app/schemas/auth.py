from pydantic import BaseModel, EmailStr, Field

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    email: str | None = None




class UserBase(BaseModel):
    email: EmailStr
    full_name: str | None = None
    is_active: bool = True

class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=128)   # min matches the signup form




class UserLogin(BaseModel):
    email: EmailStr
    password: str



class User(UserBase):
    pass

class UserInDB(UserBase):
    hashed_password: str