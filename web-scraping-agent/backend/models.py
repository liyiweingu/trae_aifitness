from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class ScrapeTask(Base):
    __tablename__ = "scrape_tasks"

    task_id = Column(String(50), primary_key=True, index=True)
    url = Column(Text, nullable=False)
    status = Column(String(20), default="pending", index=True) # pending, running, completed, failed
    mode = Column(String(20), default="single") # single, recursive
    depth = Column(Integer, default=1)
    resource_types = Column(JSON, nullable=True) # Stored as JSON array
    delay = Column(Integer, default=1000)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    resources = relationship("ScrapedResource", back_populates="task")

class ScrapedResource(Base):
    __tablename__ = "scraped_resources"

    resource_id = Column(String(50), primary_key=True, index=True)
    task_id = Column(String(50), ForeignKey("scrape_tasks.task_id"), index=True)
    resource_type = Column(String(20), index=True) # text, image, video
    original_url = Column(Text, nullable=False)
    original_name = Column(Text, nullable=True)
    local_path = Column(Text, nullable=True)
    file_size = Column(Integer, nullable=True)
    content_type = Column(String(100), nullable=True)
    discovered_at = Column(DateTime, default=datetime.utcnow)

    task = relationship("ScrapeTask", back_populates="resources")
    ai_analysis = relationship("AIAnalysisResult", back_populates="resource", uselist=False)

class AIAnalysisResult(Base):
    __tablename__ = "ai_analysis_results"

    analysis_id = Column(String(50), primary_key=True, index=True)
    resource_id = Column(String(50), ForeignKey("scraped_resources.resource_id"), unique=True, index=True)
    suggested_name = Column(Text, nullable=False)
    confidence_score = Column(Float, nullable=True)
    context_analysis = Column(Text, nullable=True)
    analyzed_at = Column(DateTime, default=datetime.utcnow)

    resource = relationship("ScrapedResource", back_populates="ai_analysis")
