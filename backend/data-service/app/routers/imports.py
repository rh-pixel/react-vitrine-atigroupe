from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, Depends, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..config import settings
from ..database import SessionLocal, get_db
from ..models import ImportJob
from ..security import require_service_token
from ..services.import_service import process_import

router = APIRouter(
    prefix="/api/imports",
    tags=["imports"],
    dependencies=[Depends(require_service_token)],
)

ALLOWED_EXTENSIONS = (".xlsx", ".xls", ".csv")


def _run_import(job_id: int, file_name: str, content: bytes) -> None:
    """Exécution en tâche de fond avec sa propre session DB."""
    db = SessionLocal()
    try:
        process_import(db, job_id, file_name, content)
    finally:
        db.close()


@router.post("/contracts", status_code=202)
async def import_contracts(
    file: UploadFile,
    background: BackgroundTasks,
    created_by: int | None = Form(default=None),
    db: Session = Depends(get_db),
) -> dict:
    """Import massif de contrats depuis un fichier Excel ou CSV.

    Crée un job d'import traité en arrière-plan ; l'avancement se suit
    via GET /api/imports/jobs/{id} (ou côté API CodeIgniter).
    """
    name = file.filename or "import"

    if not name.lower().endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(422, "Format non supporté : utilisez .xlsx, .xls ou .csv")

    content = await file.read()

    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"Fichier trop volumineux (max {settings.max_upload_mb} Mo)")

    now = datetime.utcnow()
    job = ImportJob(
        job_type="contracts",
        file_name=name,
        status="pending",
        created_by=created_by,
        created_at=now,
        updated_at=now,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background.add_task(_run_import, job.id, name, content)

    return {
        "message": "Import accepté, traitement en cours.",
        "job_id": job.id,
        "status": job.status,
    }


@router.get("/jobs/{job_id}")
def get_job(job_id: int, db: Session = Depends(get_db)) -> dict:
    job = db.get(ImportJob, job_id)

    if job is None:
        raise HTTPException(404, "Job d'import introuvable.")

    return {
        "id": job.id,
        "file_name": job.file_name,
        "status": job.status,
        "total_rows": job.total_rows,
        "processed_rows": job.processed_rows,
        "error_rows": job.error_rows,
        "errors": job.errors,
        "result": job.result,
        "finished_at": job.finished_at.isoformat() if job.finished_at else None,
    }
