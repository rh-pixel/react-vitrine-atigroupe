"""Extraction de contenu de documents : PDF texte natif et OCR d'images/scans.

Convertit un contrat papier/scanné en texte éditable (cf. cahier des
charges §3.8 « Conversion d'un fichier image en contrat modifiable »).
"""

from __future__ import annotations

import io


def extract_pdf(content: bytes) -> dict:
    import pdfplumber

    pages: list[str] = []
    tables_count = 0

    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for page in pdf.pages:
            pages.append(page.extract_text() or "")
            tables_count += len(page.find_tables())

    text = "\n\n".join(pages).strip()

    result = {
        "source": "pdf",
        "pages": len(pages),
        "tables_detected": tables_count,
        "text": text,
    }

    # PDF scanné (aucune couche texte) : bascule OCR si disponible.
    if not text:
        ocr = _ocr_pdf_fallback(content)
        if ocr is not None:
            result.update(ocr)

    return result


def extract_image(content: bytes) -> dict:
    """OCR d'une image (scan, photo) via Tesseract."""
    from PIL import Image

    image = Image.open(io.BytesIO(content))

    try:
        import pytesseract

        text = pytesseract.image_to_string(image, lang="fra+eng")
        return {
            "source": "image_ocr",
            "pages": 1,
            "text": text.strip(),
        }
    except Exception as exc:  # tesseract absent ou erreur OCR
        return {
            "source": "image",
            "pages": 1,
            "text": "",
            "warning": f"OCR indisponible : {exc}",
            "image_size": list(image.size),
        }


def _ocr_pdf_fallback(content: bytes) -> dict | None:
    """OCR page à page d'un PDF scanné, si pdfplumber + tesseract le permettent."""
    try:
        import pdfplumber
        import pytesseract

        texts: list[str] = []
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            for page in pdf.pages:
                image = page.to_image(resolution=200).original
                texts.append(pytesseract.image_to_string(image, lang="fra+eng"))

        return {"source": "pdf_ocr", "text": "\n\n".join(texts).strip()}
    except Exception:
        return None
