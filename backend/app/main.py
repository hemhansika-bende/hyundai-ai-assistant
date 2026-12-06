
import json
import os
import uuid
import shutil
from typing import Optional, List

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    UploadFile,
    File,
    BackgroundTasks,
)
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, validator
from sqlalchemy.orm import Session
from sqlalchemy import func

from .config import settings
from .db import (
    Base,
    engine,
    get_db,
    SessionLocal,
    User,
    Document,
    Conversation,
    Message,
)
from .security import (
    hash_password,
    verify_password,
    validate_password,
    create_token,
    current_user,
)
from . import rag


# ============================================================
# APPLICATION SETUP
# ============================================================

Base.metadata.create_all(engine)

os.makedirs(settings.upload_dir, exist_ok=True)

app = FastAPI(
    title="Hyundai Automotive AI Assistant",
    description="Brochure-powered Hyundai vehicle intelligence",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_PDF_SIZE = 25 * 1024 * 1024  # 25 MB


# ============================================================
# REQUEST MODELS
# ============================================================

class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str

    @validator("password")
    def _check_password(cls, value):
        return validate_password(value)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    name: str
    new_password: Optional[str] = None


class ChatIn(BaseModel):
    question: str
    conversation_id: Optional[int] = None


class CompareIn(BaseModel):
    vehicle_a: str
    vehicle_b: str


# ============================================================
# COMMON HELPERS
# ============================================================

def user_out(user):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
    }


def doc_out(document):
    return {
        "id": document.id,
        "filename": document.filename,
        "status": document.status,
        "chunk_count": document.chunk_count,
        "error": document.error,
        "created_at": document.created_at.isoformat(),
    }


def get_owned_document(doc_id: int, user_id: int, db: Session):
    """Return a document only when it belongs to the logged-in user."""

    document = (
        db.query(Document)
        .filter_by(id=doc_id, user_id=user_id)
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found",
        )

    return document


def safe_document_path(document):
    """Ensure the stored document path stays inside the upload directory."""

    upload_root = os.path.realpath(settings.upload_dir)
    file_path = os.path.realpath(document.path)

    try:
        if os.path.commonpath([upload_root, file_path]) != upload_root:
            raise HTTPException(
                status_code=403,
                detail="Invalid document path",
            )
    except ValueError:
        raise HTTPException(
            status_code=403,
            detail="Invalid document path",
        )

    if not os.path.isfile(file_path):
        raise HTTPException(
            status_code=404,
            detail="The PDF file is no longer available",
        )

    return file_path


# ============================================================
# DOCUMENT PROCESSING
# ============================================================

def process_document(doc_id: int):
    """Process and index an uploaded PDF in the background."""

    db = SessionLocal()

    try:
        document = db.get(Document, doc_id)

        if not document:
            return

        document.status = "processing"
        document.error = None
        db.commit()

        try:
            file_path = safe_document_path(document)

            chunk_count = rag.ingest_pdf(
                document.id,
                document.user_id,
                document.filename,
                file_path,
            )

            document.chunk_count = int(chunk_count or 0)
            document.status = "processed"
            document.error = None

        except Exception as exc:
            document.status = "failed"
            document.error = str(exc)[:500]
            document.chunk_count = 0

        db.commit()

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


# ============================================================
# AUTHENTICATION
# ============================================================

@app.post("/api/auth/register", status_code=201)
def register(
    data: RegisterIn,
    db: Session = Depends(get_db),
):
    email = data.email.lower()

    existing_user = (
        db.query(User)
        .filter_by(email=email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists",
        )

    user = User(
        name=data.name.strip(),
        email=email,
        password_hash=hash_password(data.password),
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "token": create_token(user.id),
        "user": user_out(user),
    }


@app.post("/api/auth/login")
def login(
    data: LoginIn,
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .filter_by(email=data.email.lower())
        .first()
    )

    if not user or not verify_password(
        data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
        )

    return {
        "token": create_token(user.id),
        "user": user_out(user),
    }


@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@app.put("/api/auth/me")
def update_me(
    data: ProfileIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    name = data.name.strip()

    if not name:
        raise HTTPException(
            status_code=422,
            detail="Name cannot be empty",
        )

    user.name = name

    if data.new_password:
        try:
            validate_password(data.new_password)
        except ValueError as exc:
            raise HTTPException(
                status_code=422,
                detail=str(exc),
            )

        user.password_hash = hash_password(data.new_password)

    db.commit()

    return user_out(user)


# ============================================================
# DOCUMENT UPLOAD
# ============================================================

@app.post("/api/documents", status_code=201)
def upload(
    bg: BackgroundTasks,
    files: List[UploadFile] = File(...),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(
            status_code=400,
            detail="Select at least one PDF",
        )

    results = []

    for uploaded_file in files:
        filename = os.path.basename(uploaded_file.filename or "")

        if not filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail=f"{filename}: only PDF files are accepted",
            )

        if uploaded_file.content_type not in (
            "application/pdf",
            "application/octet-stream",
            None,
        ):
            raise HTTPException(
                status_code=400,
                detail=f"{filename}: invalid file type",
            )

        stored_path = os.path.join(
            settings.upload_dir,
            f"{uuid.uuid4().hex}.pdf",
        )

        total_size = 0
        first_bytes = b""

        try:
            with open(stored_path, "wb") as output_file:
                while True:
                    chunk = uploaded_file.file.read(1024 * 1024)

                    if not chunk:
                        break

                    if not first_bytes:
                        first_bytes = chunk[:1024]

                    total_size += len(chunk)

                    if total_size > MAX_PDF_SIZE:
                        raise HTTPException(
                            status_code=413,
                            detail=f"{filename}: PDF exceeds the 25 MB limit",
                        )

                    output_file.write(chunk)

            if b"%PDF-" not in first_bytes:
                raise HTTPException(
                    status_code=400,
                    detail=f"{filename}: file does not appear to be a valid PDF",
                )

            document = Document(
                user_id=user.id,
                filename=filename,
                path=stored_path,
            )

            db.add(document)
            db.commit()
            db.refresh(document)

            bg.add_task(process_document, document.id)

            results.append(doc_out(document))

        except Exception:
            if os.path.exists(stored_path):
                os.remove(stored_path)

            db.rollback()
            raise

        finally:
            uploaded_file.file.close()

    return results


# ============================================================
# LIST DOCUMENTS
# ============================================================

@app.get("/api/documents")
def list_docs(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    documents = (
        db.query(Document)
        .filter_by(user_id=user.id)
        .order_by(Document.created_at.desc())
        .all()
    )

    return [doc_out(document) for document in documents]


# ============================================================
# DOCUMENT DETAILS
# ============================================================

@app.get("/api/documents/{doc_id}")
def document_details(
    doc_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    document = get_owned_document(
        doc_id,
        user.id,
        db,
    )

    return doc_out(document)


# ============================================================
# VIEW PDF IN BROWSER
# ============================================================

@app.get("/api/documents/{doc_id}/view")
def view_document(
    doc_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    document = get_owned_document(
        doc_id,
        user.id,
        db,
    )

    if not document.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="This document is not a PDF",
        )

    file_path = safe_document_path(document)

    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=document.filename,
        content_disposition_type="inline",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


# ============================================================
# DOWNLOAD PDF
# ============================================================

@app.get("/api/documents/{doc_id}/download")
def download_document(
    doc_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    document = get_owned_document(
        doc_id,
        user.id,
        db,
    )

    file_path = safe_document_path(document)

    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=document.filename,
        content_disposition_type="attachment",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


# ============================================================
# DELETE DOCUMENT
# ============================================================

@app.delete("/api/documents/{doc_id}", status_code=204)
def delete_doc(
    doc_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    document = get_owned_document(
        doc_id,
        user.id,
        db,
    )

    try:
        rag.delete_doc_vectors(document.id)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Could not remove document from the search index: {exc}",
        )

    file_path = os.path.realpath(document.path)

    if os.path.isfile(file_path):
        os.remove(file_path)

    db.delete(document)
    db.commit()

    return None


# ============================================================
# DASHBOARD
# ============================================================

@app.get("/api/dashboard")
def dashboard(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Document).filter_by(user_id=user.id)

    def count_status(status):
        return query.filter(
            Document.status == status
        ).count()

    chunks = (
        db.query(
            func.coalesce(func.sum(Document.chunk_count), 0)
        )
        .filter_by(user_id=user.id)
        .scalar()
    )

    conversations = (
        db.query(Conversation)
        .filter_by(user_id=user.id)
        .order_by(Conversation.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "total": query.count(),
        "processed": count_status("processed"),
        "pending": (
            count_status("pending")
            + count_status("processing")
        ),
        "failed": count_status("failed"),
        "chunks": int(chunks or 0),
        "recent_documents": [
            doc_out(document)
            for document in query.order_by(
                Document.created_at.desc()
            ).limit(5).all()
        ],
        "recent_conversations": [
            {
                "id": conversation.id,
                "title": conversation.title,
                "created_at": conversation.created_at.isoformat(),
            }
            for conversation in conversations
        ],
    }


# ============================================================
# AI CHAT
# ============================================================

@app.post("/api/chat")
def chat(
    data: ChatIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    question = data.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Enter a question",
        )

    conversation = None

    if data.conversation_id:
        conversation = (
            db.query(Conversation)
            .filter_by(
                id=data.conversation_id,
                user_id=user.id,
            )
            .first()
        )

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found",
            )

    if not conversation:
        conversation = Conversation(
            user_id=user.id,
            title=question[:80],
        )

        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    history = [
        {
            "role": message.role,
            "content": message.content,
        }
        for message in (
            db.query(Message)
            .filter_by(conversation_id=conversation.id)
            .order_by(Message.id)
            .all()
        )
    ]

    try:
        answer, sources = rag.answer(
            user.id,
            question,
            history,
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="The AI service could not answer this question. Please try again.",
        )

    db.add_all([
        Message(
            conversation_id=conversation.id,
            role="user",
            content=question,
        ),
        Message(
            conversation_id=conversation.id,
            role="assistant",
            content=answer,
            sources=json.dumps(sources),
        ),
    ])

    db.commit()

    return {
        "conversation_id": conversation.id,
        "answer": answer,
        "sources": sources,
    }


# ============================================================
# CONVERSATION LIST
# ============================================================

@app.get("/api/conversations")
def conversations(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(Conversation)
        .filter_by(user_id=user.id)
        .order_by(Conversation.created_at.desc())
        .limit(50)
        .all()
    )

    return [
        {
            "id": item.id,
            "title": item.title,
        }
        for item in items
    ]


# ============================================================
# CONVERSATION HISTORY
# ============================================================

@app.get("/api/conversations/{cid}")
def conversation_history(
    cid: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    conversation = (
        db.query(Conversation)
        .filter_by(
            id=cid,
            user_id=user.id,
        )
        .first()
    )

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )

    messages = (
        db.query(Message)
        .filter_by(conversation_id=conversation.id)
        .order_by(Message.id)
        .all()
    )

    return [
        {
            "role": message.role,
            "content": message.content,
            "sources": json.loads(message.sources or "[]"),
        }
        for message in messages
    ]


# ============================================================
# VEHICLE COMPARISON
# ============================================================

@app.post("/api/compare")
def compare(
    data: CompareIn,
    user: User = Depends(current_user),
):
    vehicle_a = data.vehicle_a.strip()
    vehicle_b = data.vehicle_b.strip()

    if not vehicle_a or not vehicle_b:
        raise HTTPException(
            status_code=400,
            detail="Enter two vehicle names",
        )

    if vehicle_a.casefold() == vehicle_b.casefold():
        raise HTTPException(
            status_code=400,
            detail="Choose two different vehicles to compare",
        )

    try:
        return rag.compare(
            user.id,
            vehicle_a,
            vehicle_b,
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="The vehicle comparison could not be completed. Please try again.",
        )
