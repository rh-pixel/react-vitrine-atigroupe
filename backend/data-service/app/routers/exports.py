from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..database import get_db
from ..security import require_service_token
from ..services.export_service import CONTENT_TYPES, build_export, fetch_contracts

router = APIRouter(
    prefix="/api/exports",
    tags=["exports"],
    dependencies=[Depends(require_service_token)],
)


class ExportRequest(BaseModel):
    format: str = Field(default="xlsx", description="pdf | docx | xlsx | csv | txt")
    filters: dict = Field(default_factory=dict)


@router.post("/contracts")
def export_contracts(payload: ExportRequest, db: Session = Depends(get_db)) -> Response:
    fmt = payload.format.lower()

    if fmt not in CONTENT_TYPES:
        raise HTTPException(422, f"Format non supporté : {fmt} (attendus : {', '.join(CONTENT_TYPES)})")

    rows = fetch_contracts(db, payload.filters)
    content, content_type = build_export(rows, fmt)

    return Response(
        content=content,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="contrats-export.{fmt}"'},
    )
