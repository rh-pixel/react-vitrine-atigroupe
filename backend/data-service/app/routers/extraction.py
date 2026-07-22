from fastapi import APIRouter, Depends, HTTPException, UploadFile

from ..config import settings
from ..security import require_service_token
from ..services.extraction_service import extract_image, extract_pdf

router = APIRouter(
    prefix="/api/extraction",
    tags=["extraction"],
    dependencies=[Depends(require_service_token)],
)

IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".tiff", ".tif", ".bmp")


@router.post("/document")
async def extract_document(file: UploadFile) -> dict:
    """Extrait le texte d'un document (PDF natif, PDF scanné ou image)
    pour le convertir en contrat modifiable."""
    name = (file.filename or "").lower()
    content = await file.read()

    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"Fichier trop volumineux (max {settings.max_upload_mb} Mo)")

    try:
        if name.endswith(".pdf"):
            result = extract_pdf(content)
        elif name.endswith(IMAGE_EXTENSIONS):
            result = extract_image(content)
        else:
            raise HTTPException(422, "Format non supporté : PDF ou image (png, jpg, tiff)")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(500, f"Échec de l'extraction : {exc}") from exc

    result["file_name"] = file.filename
    result["message"] = "Extraction terminée."
    return result
