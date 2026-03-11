from openai import OpenAI
import httpx
from sqlalchemy.orm import Session
from . import crud, schemas, models
import os
import json
import uuid
import pandas as pd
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
        timeout=300.0,
        http_client=httpx.Client(trust_env=False)
    )

async def process_task_content(db: Session, task_id: str):
    global client
    # Re-check env vars dynamically to handle cases where .env wasn't loaded at module level
    if not client:
        # Try loading again
        load_dotenv()
        current_api_key = os.environ.get("AI_API_KEY") or os.environ.get("DASHSCOPE_API_KEY") or os.environ.get("OPENAI_API_KEY")
        if current_api_key:
             client = OpenAI(
                api_key=current_api_key,
                base_url=os.environ.get("AI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
                timeout=300.0,
                http_client=httpx.Client(trust_env=False)
             )
    
    if not client:
        print("AI API Key not found.")
        return {"error": "AI API Key not configured. Please check .env file."}

    # Get all text resources for the task
    resources = crud.get_resources_by_task(db, task_id)
    text_resources = [r for r in resources if r.resource_type == "text"]

    if not text_resources:
        return {"error": "No text resources found to process."}

    processed_results = []
    
    # Track if any processing was successful
    success_count = 0

    for resource in text_resources:
        if not resource.local_path or not os.path.exists(resource.local_path):
            continue

        try:
            with open(resource.local_path, "r", encoding="utf-8") as f:
                content = f.read()
                
            # Truncate extremely large content to avoid context window issues and timeouts
            # Reduced to 50k chars to prevent timeouts with Qwen-plus
            if len(content) > 50000:
                content = content[:50000] + "\n...(truncated)..."

            prompt = f"""
            You are a data extraction assistant. Your goal is to extract structured data from the provided HTML/Text content.
            
            Task: Identify all fitness exercises in the content.
            
            Output Format:
            Return a JSON object containing a list of exercises under the key "items".
            Example: {{ "items": [ {{...}}, {{...}} ] }}
            
            Required Keys for each object in "items":
            - "MuscleWiki_ExerciseName_动作名称": The name of the exercise (Translated to Chinese).
            - "MuscleWiki_Difficulty_难度": The difficulty level (e.g., Beginner, Intermediate) (Translated to Chinese).
            - "MuscleWiki_Description_描述": The instructions or description (Translated to Chinese, no \\n).
            - "MuscleWiki_Equipment_健身器械": The equipment needed (Translated to Chinese).

            Rules:
            1. Extract ALL exercises found in the text.
            2. **Translation**: All extracted values MUST be translated into Simplified Chinese (zh-CN).
            3. **Cleaning**: Remove all newline characters (`\\n`) from the value. The value should be a single continuous string.
            4. If a field is not found, use empty string "".
            
            Output ONLY the valid JSON object, no markdown code blocks.
            
            Content to process:
            {content}
            """

            response = client.chat.completions.create(
                model=AI_MODEL_NAME,
                messages=[
                    {"role": "system", "content": "You are a helpful data extraction assistant. You output only valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"}
            )
            
            result_text = response.choices[0].message.content.strip()
            try:
                result_json = json.loads(result_text)
                
                # Handle OpenAI "json_object" response which might wrap list in a key like "exercises" 
                # or strictly return what was asked. 
                # Since we asked for a JSON ARRAY, but response_format={"type": "json_object"} forces an object,
                # the model might wrap it. Let's ask the model to return a list, but we might need to remove response_format constraint
                # OR handle the wrapper. 
                # Actually, standard practice with response_format={"type": "json_object"} is that the model MUST output a JSON object.
                # So we should ask for an object containing a list, e.g. {"exercises": [...]}.
                
                # Let's adjust prompt slightly in the next step to ensure it returns {"items": [...]}.
                # For now, let's handle what we have.
                
                if isinstance(result_json, dict):
                    # Check if it wrapped it in a key
                    if len(result_json) == 1 and isinstance(list(result_json.values())[0], list):
                        result_items = list(result_json.values())[0]
                        processed_results.extend(result_items)
                    else:
                        # Treat the dict as a single item
                        processed_results.append(result_json)
                elif isinstance(result_json, list):
                    processed_results.extend(result_json)
                
                success_count += 1
            except json.JSONDecodeError:
                print(f"Failed to parse JSON from AI response for resource {resource.resource_id}")
                # Try to salvage JSON from markdown blocks if present
                if "```json" in result_text:
                    try:
                        clean_text = result_text.split("```json")[1].split("```")[0].strip()
                        result_json = json.loads(clean_text)
                        
                        if isinstance(result_json, dict):
                            if len(result_json) == 1 and isinstance(list(result_json.values())[0], list):
                                processed_results.extend(list(result_json.values())[0])
                            else:
                                processed_results.append(result_json)
                        elif isinstance(result_json, list):
                            processed_results.extend(result_json)
                            
                        success_count += 1
                    except:
                        processed_results.append({"raw_ai_response": result_text, "error": "JSON Parse Error"})
                else:
                    processed_results.append({"raw_ai_response": result_text, "error": "JSON Parse Error"})

        except Exception as e:
            print(f"Error processing resource {resource.resource_id}: {e}")
            processed_results.append({"error": str(e), "resource_id": resource.resource_id})

    # Save results to a file
    output_filename = f"processed_data_{task_id}.json"
    output_path = os.path.join("downloads", task_id, output_filename)
    
    # Ensure directory exists
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(processed_results, f, ensure_ascii=False, indent=2)

    # Generate Excel file
    excel_filename = f"processed_data_{task_id}.xlsx"
    excel_path = os.path.join("downloads", task_id, excel_filename)
    
    if processed_results:
        try:
            # Normalize JSON data to flat table
            df = pd.DataFrame(processed_results)
            
            # Define exact column order and names
            required_cols = [
                "MuscleWiki_ExerciseName_动作名称", 
                "MuscleWiki_Difficulty_难度", 
                "MuscleWiki_Description_描述", 
                "MuscleWiki_Equipment_健身器械"
            ]
            
            # Ensure required columns exist
            for col in required_cols:
                if col not in df.columns:
                    df[col] = ""
            
            # Add empty column "肌肉群"
            df["肌肉群"] = ""
            
            # Define final column list in order
            final_cols = ["肌肉群"] + required_cols
            
            # Select and reorder columns (ignore any extra columns from AI)
            df = df[final_cols]
            
            # Save to Excel
            df.to_excel(excel_path, index=False)
        except Exception as e:
            print(f"Failed to generate Excel: {e}")
            excel_path = None
    else:
        excel_path = None

    return {
        "status": "success",
        "output_path": output_path,
        "excel_path": excel_path,
        "data": processed_results
    }
