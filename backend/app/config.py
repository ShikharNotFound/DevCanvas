from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    CORS_ORIGINS: str = "http://localhost:3000"   # comma-separated
    GENERATION_ENABLED: bool = False              # runs generated code on this machine
    GENERATION_TIMEOUT: int = 3600                # seconds
    DB_ECHO: bool = False                         # logs every SQL statement and its values
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()