"""
Production Configuration for FastAPI Application
"""

import os
import secrets
from typing import List, Optional
from pydantic import BaseSettings


class Settings(BaseSettings):
    """Application settings with environment variable support"""
    
    # Application
    app_name: str = "Emotion Recognition Platform"
    app_version: str = "1.0.0"
    debug: bool = False
    environment: str = "production"
    
    # API Configuration
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    api_workers: int = 4
    reload: bool = False
    
    # Security
    secret_key: str = secrets.token_urlsafe(32)
    access_token_expire_minutes: int = 30
    algorithm: str = "HS256"
    
    # CORS
    allowed_origins: List[str] = ["*"]
    allowed_methods: List[str] = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allowed_headers: List[str] = ["*"]
    
    # Database
    database_url: str = "sqlite:///./production.db"
    
    # File Storage
    max_file_size: int = 10 * 1024 * 1024  # 10MB
    upload_directory: str = "./uploads"
    model_directory: str = "./models"
    
    # Model Settings
    default_detection_method: str = "opencv"
    model_file: str = "latest_model.h5"
    
    # Logging
    log_level: str = "INFO"
    log_file: str = "logs/app.log"
    
    # Rate Limiting
    rate_limit_requests: int = 100
    rate_limit_window: int = 60
    
    # Cache
    cache_ttl: int = 3600
    
    # SSL/TLS
    ssl_cert_file: Optional[str] = None
    ssl_key_file: Optional[str] = None
    
    # Monitoring
    enable_metrics: bool = True
    metrics_port: int = 9090
    
    # Data Retention
    data_retention_days: int = 30
    cleanup_interval_hours: int = 24
    
    class Config:
        env_file = ".env"
        case_sensitive = False
        
        @classmethod
        def customise_sources(
            cls,
            init_settings,
            env_settings,
            file_secret_settings,
        ):
            # Prioritize environment-specific files
            env_file = f".env.{os.getenv('ENVIRONMENT', 'development')}"
            if os.path.exists(env_file):
                return (
                    init_settings,
                    env_settings,
                    file_secret_settings,
                )
            return (
                init_settings,
                env_settings,
                file_secret_settings,
            )


# Global settings instance
settings = Settings()


def get_settings() -> Settings:
    """Get application settings"""
    return settings


# Production-specific configurations
PRODUCTION_CONFIG = {
    "log_config": {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "default": {
                "format": "%(asctime)s - %(name)s - %(levelname)s - %(message)s",
            },
            "detailed": {
                "format": "%(asctime)s - %(name)s - %(levelname)s - %(module)s - %(funcName)s - %(message)s",
            },
        },
        "handlers": {
            "default": {
                "formatter": "default",
                "class": "logging.StreamHandler",
                "stream": "ext://sys.stdout",
            },
            "file": {
                "formatter": "detailed",
                "class": "logging.handlers.RotatingFileHandler",
                "filename": settings.log_file,
                "maxBytes": 10485760,  # 10MB
                "backupCount": 5,
            },
        },
        "root": {
            "level": settings.log_level,
            "handlers": ["default", "file"],
        },
    }
}