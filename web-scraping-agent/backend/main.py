from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from . import crud, models, schemas, database, scraper, ai_service, processing_service
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

# Create database tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount downloads directory to serve files
os.makedirs("downloads", exist_ok=True)
app.mount("/downloads", StaticFiles(directory="downloads"), name="downloads")

# Dependency
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.post("/api/scrape/start", response_model=schemas.ScrapeTaskResponse)
async def start_scrape(task: schemas.ScrapeTaskCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    db_task = crud.create_scrape_task(db, task)
    background_tasks.add_task(scraper.run_scraper, db_task.task_id)
    return db_task

@app.get("/api/scrape/progress/{task_id}")
def get_progress(task_id: str, db: Session = Depends(get_db)):
    task = crud.get_scrape_task(db, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    resources = crud.get_resources_by_task(db, task_id)
    
    return {
        "task_id": task.task_id,
        "status": task.status,
        "total_resources": len(resources),
        "text_count": len([r for r in resources if r.resource_type == "text"]),
        "image_count": len([r for r in resources if r.resource_type == "image"]),
        "video_count": len([r for r in resources if r.resource_type == "video"]),
    }

@app.get("/api/results/{task_id}", response_model=list[schemas.ScrapedResourceResponse])
def get_results(task_id: str, db: Session = Depends(get_db)):
    return crud.get_resources_by_task(db, task_id)

@app.post("/api/ai/analyze/{resource_id}")
def analyze_resource(resource_id: str, db: Session = Depends(get_db)):
    result = ai_service.analyze_resource(db, resource_id)
    if not result:
        raise HTTPException(status_code=400, detail="Analysis failed or resource not found")
    return result

@app.post("/api/process/{task_id}")
async def process_task_content(task_id: str, db: Session = Depends(get_db)):
    result = await processing_service.process_task_content(db, task_id)
    if not result:
        raise HTTPException(status_code=400, detail="Processing failed")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result
