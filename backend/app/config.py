import os
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BASE_DIR, ".env"), override=True)

class Settings:
    database_url = os.getenv("DATABASE_URL", "")
    jwt_secret = os.getenv("JWT_SECRET", "")
    jwt_expire_minutes = int(os.getenv("JWT_EXPIRE_MINUTES", "720"))
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    embedding_model = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
    chroma_dir = os.getenv("CHROMA_DIR", "./chroma_data")
    upload_dir = os.getenv("UPLOAD_DIR", "./uploads")
    cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")]

settings = Settings()
if not settings.database_url or not settings.jwt_secret:
    raise RuntimeError("DATABASE_URL and JWT_SECRET must be set in the environment")
