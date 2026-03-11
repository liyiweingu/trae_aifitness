from sqlalchemy.orm import Session
from . import models, schemas
import uuid
from datetime import datetime

def create_scrape_task(db: Session, task: schemas.ScrapeTaskCreate):
    db_task = models.ScrapeTask(
        task_id=str(uuid.uuid4()),
        url=task.url,
        mode=task.mode,
        depth=task.depth,
        resource_types=task.resource_types,
        delay=task.delay,
        status="pending"
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

def get_scrape_task(db: Session, task_id: str):
    return db.query(models.ScrapeTask).filter(models.ScrapeTask.task_id == task_id).first()

def update_task_status(db: Session, task_id: str, status: str):
    db_task = get_scrape_task(db, task_id)
    if db_task:
        db_task.status = status
        db_task.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(db_task)
    return db_task

def create_scraped_resource(db: Session, resource: schemas.ScrapedResourceCreate):
    db_resource = models.ScrapedResource(**resource.dict())
    db.add(db_resource)
    db.commit()
    db.refresh(db_resource)
    return db_resource

def get_resources_by_task(db: Session, task_id: str):
    return db.query(models.ScrapedResource).filter(models.ScrapedResource.task_id == task_id).all()

def get_resource(db: Session, resource_id: str):
    return db.query(models.ScrapedResource).filter(models.ScrapedResource.resource_id == resource_id).first()

def create_ai_analysis(db: Session, analysis: schemas.AIAnalysisResponse):
    db_analysis = models.AIAnalysisResult(
        analysis_id=analysis.analysis_id,
        resource_id=analysis.resource_id,
        suggested_name=analysis.suggested_name,
        confidence_score=analysis.confidence_score,
        context_analysis=analysis.context_analysis,
        analyzed_at=analysis.analyzed_at
    )
    db.add(db_analysis)
    db.commit()
    db.refresh(db_analysis)
    return db_analysis
