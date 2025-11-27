from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class URLCreate(BaseModel):
    """Schema for creating a new short URL"""
    long_url: str
    custom_code: Optional[str] = None


class URLInfo(BaseModel):
    """Schema for returning URL information"""
    id: int
    short_code: str
    long_url: str
    created_at: datetime
    visit_count: int
    short_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
