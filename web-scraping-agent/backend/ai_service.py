from openai import OpenAI
import httpx
from sqlalchemy.orm import Session
from . import crud, schemas, models
import os
import uuid
from datetime import datetime
from dotenv import load_dotenv

# Load environment variables explicitly
load_dotenv()

# Configuration
AI_API_KEY = os.environ.get("AI_API_KEY") or os.environ.get("DASHSCOPE_API_KEY") or os.environ.get("OPENAI_API_KEY")
AI_BASE_URL = os.environ.get("AI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
AI_MODEL_NAME = os.environ.get("AI_MODEL_NAME", "qwen-plus")

# Initialize client
client = None
if AI_API_KEY:
    client = OpenAI(
        api_key=AI_API_KEY,
        base_url=AI_BASE_URL,
        http_client=httpx.Client(trust_env=False)
    )

def analyze_resource(db: Session, resource_id: str):
    global client
    # Re-check env vars in case they were set after module load (though unlikely in this architecture)
    if not client:
        load_dotenv()
        current_api_key = os.environ.get("AI_API_KEY") or os.environ.get("DASHSCOPE_API_KEY") or os.environ.get("OPENAI_API_KEY")
        if current_api_key:
             client = OpenAI(
                api_key=current_api_key,
                base_url=os.environ.get("AI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
                http_client=httpx.Client(trust_env=False)
             )
    
    if not client:
        print("AI API Key not found. Please set AI_API_KEY or OPENAI_API_KEY in .env")
        return None

    resource = crud.get_resource(db, resource_id)
    if not resource:
        return None

    # Prepare context for AI
    context = f"Original Name: {resource.original_name}\nURL: {resource.original_url}\nType: {resource.resource_type}"
    
    # If text, add some content preview
    if resource.resource_type == "text" and resource.local_path:
        try:
            with open(resource.local_path, "r") as f:
                content = f.read(1000) # Read first 1000 chars
            context += f"\nContent Preview: {content}"
        except:
            pass

    prompt = f"""
    Suggest a standardized filename for this resource.
    Rules:
    1. Use lowercase, hyphens instead of spaces.
    2. Include a relevant date if found, otherwise omit.
    3. Keep it concise but descriptive.
    4. Return ONLY the filename, no extension (extension will be added later).
    
    Resource Info:
    {context}
    """

    try:
        response = client.chat.completions.create(
            model=AI_MODEL_NAME,
            messages=[
                {"role": "system", "content": "You are a helpful assistant that renames files based on their content and metadata."},
                {"role": "user", "content": prompt}
            ]
        )
        suggested_name = response.choices[0].message.content.strip()
        
        analysis = schemas.AIAnalysisResponse(
            analysis_id=str(uuid.uuid4()),
            resource_id=resource_id,
            suggested_name=suggested_name,
            confidence_score=0.9, # Placeholder
            context_analysis=f"AI generated using {AI_MODEL_NAME}",
            analyzed_at=datetime.utcnow()
        )
        
        return crud.create_ai_analysis(db, analysis)
        
    except Exception as e:
        print(f"AI Analysis failed: {e}")
        return None
