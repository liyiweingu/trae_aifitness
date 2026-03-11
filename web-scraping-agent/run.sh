#!/bin/bash
echo "Installing dependencies..."
pip install -r requirements.txt
playwright install

echo "Starting Backend..."
uvicorn backend.main:app --reload --port 8000 &
BACKEND_PID=$!

echo "Starting Frontend..."
streamlit run frontend/Home.py --server.port 8501

# Cleanup
kill $BACKEND_PID
