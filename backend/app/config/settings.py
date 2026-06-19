from pydantic_settings import BaseSettings
from typing import Literal


class Settings(BaseSettings):
    # Gemini
    GEMINI_API_KEY: str = ""

    # Firebase
    FIREBASE_CREDENTIALS_PATH: str = "serviceAccountKey.json"
    FIREBASE_STORAGE_BUCKET: str = ""

    # Feature flags
    ENABLE_DEMO_MODE: bool = False
    FIREBASE_MOCK: bool = False

    # App
    APP_ENV: Literal["development", "production"] = "development"
    LOG_LEVEL: str = "INFO"

    model_config = {"env_file": ".env", "extra": "allow"}


settings = Settings()
