"""
Configuration management for the URL Shortener application.
Loads settings from environment variables with sensible defaults.
"""
import os
from typing import List, Union
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Application
    app_name: str = "URL Shortener Service"
    debug: bool = False
    environment: str = "production"  # development, staging, production
    
    # Database
    database_url: str = "sqlite:///./urls.db"
    database_pool_size: int = 5
    database_max_overflow: int = 10
    
    # Security
    allowed_origins: str = "http://localhost:5173,http://localhost:5174,http://localhost:5175"
    
    # Rate Limiting
    rate_limit_per_minute: int = 30
    
    # URL Generation
    short_url_domain: str = "http://cutin.link"
    short_code_length: int = 7
    
    # Logging
    log_level: str = "INFO"  # DEBUG, INFO, WARNING, ERROR, CRITICAL
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False
    )
    
    def get_allowed_origins(self) -> List[str]:
        """Parse allowed_origins string into a list."""
        return [origin.strip() for origin in self.allowed_origins.split(',')]


@lru_cache()
def get_settings() -> Settings:
    """
    Get cached settings instance.
    Uses lru_cache to ensure settings are only loaded once.
    """
    return Settings()


# Export settings instance
settings = get_settings()
