from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class ScrapeTaskCreate(BaseModel):
    url: str
    mode: str = "single"
    depth: int = 1
    resource_types: List[str] = ["text", "image", "video"]
    delay: int = 1000

class ScrapeTaskResponse(BaseModel):
    task_id: str
    url: str
    status: str
    mode: str
    depth: int
    resource_types: List[str]
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        orm_mode = True

class ScrapedResourceBase(BaseModel):
    resource_type: str
    original_url: str
    original_name: Optional[str] = None
    local_path: Optional[str] = None
    file_size: Optional[int] = None
    content_type: Optional[str] = None

class ScrapedResourceCreate(ScrapedResourceBase):
    task_id: str
    resource_id: str

class ScrapedResourceResponse(ScrapedResourceBase):
    resource_id: str
    task_id: str
    discovered_at: datetime

    class Config:
        orm_mode = True

class AIAnalysisRequest(BaseModel):
    resource_id: str
    resource_data: dict # content, context, etc.
    resource_type: str

class AIAnalysisResponse(BaseModel):
    analysis_id: str
    resource_id: str
    suggested_name: str
    confidence_score: float
    context_analysis: Optional[str] = None
    analyzed_at: datetime

    class Config:
        orm_mode = True
