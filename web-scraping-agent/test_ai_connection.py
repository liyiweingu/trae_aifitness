
import os
import httpx
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

api_key = os.environ.get("AI_API_KEY") or os.environ.get("DASHSCOPE_API_KEY") or "sk-ad915ab3ab0a4d3ba38f4f13ed111982"
base_url = os.environ.get("AI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")

print(f"Testing connection to: {base_url}")

try:
    # Create a custom httpx client with trust_env=False to ignore system proxies
    http_client = httpx.Client(trust_env=False)
    
    client = OpenAI(
        api_key=api_key,
        base_url=base_url,
        timeout=30.0,
        http_client=http_client
    )

    response = client.chat.completions.create(
        model="qwen-plus",
        messages=[
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": "Hello, say 'Connection Successful' if you can read this."}
        ]
    )
    print("Response:")
    print(response.choices[0].message.content)

except Exception as e:
    print(f"Connection failed: {e}")
    import traceback
    traceback.print_exc()
