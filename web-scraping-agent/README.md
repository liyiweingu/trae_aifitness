# Web Scraping Agent

An intelligent web scraping tool that crawls websites, extracts resources (text, images, videos), and uses AI (Qwen/OpenAI) to analyze and rename files.

## Features
- **Web Scraping**: Crawl single pages or recursively with configurable depth.
- **Resource Extraction**: Automatically downloads images, videos, and text content.
- **AI Analysis**: Uses Qwen (via DashScope) or OpenAI to analyze resource content/metadata and suggest standardized filenames.
- **Real-time Monitoring**: Track scraping progress via a Streamlit dashboard.
- **Results Gallery**: Browse, preview, and rename scraped resources.

## Tech Stack
- **Frontend**: Streamlit
- **Backend**: FastAPI, SQLAlchemy, SQLite
- **Scraping**: Playwright, BeautifulSoup4
- **AI**: Qwen (DashScope) / OpenAI API

## Setup

1. **Prerequisites**
   - Python 3.8+
   - Node.js (for Playwright browser dependencies)

2. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   playwright install
   ```

3. **Configuration**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Edit `.env` and configure your AI provider (Default is Qwen):
     ```
     # For Qwen (DashScope)
     AI_API_KEY=your_dashscope_api_key
     AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
     AI_MODEL_NAME=qwen-plus

     # For OpenAI
     # AI_API_KEY=sk-....
     # AI_BASE_URL=https://api.openai.com/v1
     # AI_MODEL_NAME=gpt-3.5-turbo
     ```

## Running the Application

You can use the provided helper script:
```bash
chmod +x run.sh
./run.sh
```

Or run services manually:

**Backend (FastAPI)**
```bash
uvicorn backend.main:app --reload --port 8000
```

**Frontend (Streamlit)**
```bash
streamlit run frontend/Home.py --server.port 8501
```

## Usage
1. Open http://localhost:8501 in your browser.
2. Enter a target URL (e.g., https://example.com).
3. Select resource types and click "Start Scraping".
4. Monitor progress and view results once completed.
5. In Results page, click "AI Rename" to get suggested filenames.
