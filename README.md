# Hyundai Automotive AI Assistant
RAG app: FastAPI + PostgreSQL + ChromaDB + Sentence Transformers + Gemini; React + TypeScript + Tailwind frontend.

## Live Demo
https://hyundai-ai-assistant-1-97cn.onrender.com

## Backend
    cd backend && python -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    cp .env.example .env   # set DATABASE_URL, JWT_SECRET, GEMINI_API_KEY
    uvicorn app.main:app --reload --port 8000

## Frontend
    cd frontend && cp .env.example .env && npm install && npm run dev

Deploy independently: set `VITE_API_URL` at frontend build time and `CORS_ORIGINS` on the backend.
Tables are created on startup. Uploaded PDFs and ChromaDB data need persistent disk storage in production.
