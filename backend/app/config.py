import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    ENVIRONMENT: str = "development"
    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_URL: str = "http://localhost:8000"

    # Database
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "scheduler_db"

    # JWT
    JWT_SECRET: str = "super_secret_jwt_key_change_in_production_123456789"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 43200  # 30 days

    # Google Integrations
    GOOGLE_CLIENT_ID: Optional[str] = ""
    GOOGLE_CLIENT_SECRET: Optional[str] = ""
    GOOGLE_REDIRECT_URI: Optional[str] = "http://localhost:5173/auth/google/callback"
    GOOGLE_MAPS_API_KEY: Optional[str] = ""
    GOOGLE_PEOPLE_API_ENABLED: bool = True

    # GitHub OAuth
    GITHUB_CLIENT_ID: Optional[str] = ""
    GITHUB_CLIENT_SECRET: Optional[str] = ""
    GITHUB_REDIRECT_URI: Optional[str] = "http://localhost:5173/auth/github/callback"

    # Email
    EMAIL_PROVIDER: str = "mock"  # resend, smtp, or mock
    EMAIL_API_KEY: Optional[str] = ""
    EMAIL_FROM: str = "Scheduler <notifications@scheduler.app>"
    SMTP_HOST: Optional[str] = ""
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = ""
    SMTP_PASSWORD: Optional[str] = ""

    # SMS
    SMS_PROVIDER: str = "mock"  # twilio, vonage, or mock
    TWILIO_ACCOUNT_SID: Optional[str] = ""
    TWILIO_AUTH_TOKEN: Optional[str] = ""
    TWILIO_PHONE_NUMBER: Optional[str] = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
