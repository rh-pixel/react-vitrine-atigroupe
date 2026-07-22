"""Export de contrats aux formats XLSX, CSV, PDF, DOCX et TXT."""

from __future__ import annotations

import io

import pandas as pd
from sqlalchemy.orm import Session

from ..models import Contract, ContractType, Entity

EXPORT_COLUMNS = [
    ("reference", "Référence"),
    ("title", "Titre"),
    ("contract_type", "Type de contrat"),
    ("entity", "Entité"),
    ("status", "Statut"),
    ("amount", "Montant"),
    ("currency", "Devise"),
    ("start_date", "Date de début"),
    ("end_date", "Date de fin"),
    ("renewal_date", "Renouvellement"),
]

CONTENT_TYPES = {
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "csv": "text/csv; charset=utf-8",
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "txt": "text/plain; charset=utf-8",
}


def fetch_contracts(db: Session, filters: dict) -> list[dict]:
    query = db.query(Contract)

    if filters.get("owner_id"):
        query = query.filter(Contract.owner_id == int(filters["owner_id"]))
    if filters.get("contract_type_id"):
        query = query.filter(Contract.contract_type_id == int(filters["contract_type_id"]))
    if filters.get("entity_id"):
        query = query.filter(Contract.entity_id == int(filters["entity_id"]))
    if filters.get("status"):
        statuses = filters["status"] if isinstance(filters["status"], list) else str(filters["status"]).split(",")
        query = query.filter(Contract.status.in_(statuses))
    if filters.get("end_date_from"):
        query = query.filter(Contract.end_date >= filters["end_date_from"])
    if filters.get("end_date_to"):
        query = query.filter(Contract.end_date <= filters["end_date_to"])
    if filters.get("q"):
        like = f"%{filters['q']}%"
        query = query.filter(Contract.title.ilike(like) | Contract.reference.ilike(like))

    types = {t.id: t.name for t in db.query(ContractType).all()}
    entities = {e.id: e.name for e in db.query(Entity).all()}

    rows = []
    for contract in query.order_by(Contract.reference).all():
        rows.append({
            "reference": contract.reference,
            "title": contract.title,
            "contract_type": types.get(contract.contract_type_id, ""),
            "entity": entities.get(contract.entity_id, ""),
            "status": contract.status,
            "amount": float(contract.amount) if contract.amount is not None else None,
            "currency": contract.currency,
            "start_date": str(contract.start_date or ""),
            "end_date": str(contract.end_date or ""),
            "renewal_date": str(contract.renewal_date or ""),
        })
    return rows


def build_export(rows: list[dict], fmt: str) -> tuple[bytes, str]:
    """Renvoie (contenu binaire, content-type) pour le format demandé."""
    if fmt not in CONTENT_TYPES:
        raise ValueError(f"Format non supporté : {fmt}")

    df = pd.DataFrame(rows, columns=[key for key, _ in EXPORT_COLUMNS])
    df.columns = [label for _, label in EXPORT_COLUMNS]

    if fmt == "xlsx":
        buffer = io.BytesIO()
        with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Contrats")
        return buffer.getvalue(), CONTENT_TYPES[fmt]

    if fmt == "csv":
        return df.to_csv(index=False).encode("utf-8-sig"), CONTENT_TYPES[fmt]

    if fmt == "txt":
        return df.to_string(index=False).encode("utf-8"), CONTENT_TYPES[fmt]

    if fmt == "docx":
        return _build_docx(df), CONTENT_TYPES[fmt]

    return _build_pdf(df), CONTENT_TYPES[fmt]


def _build_docx(df: pd.DataFrame) -> bytes:
    from docx import Document

    document = Document()
    document.add_heading("Export des contrats — Groupe BASAN", level=1)
    document.add_paragraph(f"{len(df)} contrat(s) exporté(s).")

    table = document.add_table(rows=1, cols=len(df.columns))
    table.style = "Light Grid Accent 1"

    for i, column in enumerate(df.columns):
        table.rows[0].cells[i].text = str(column)

    for _, row in df.iterrows():
        cells = table.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = "" if value is None else str(value)

    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def _build_pdf(df: pd.DataFrame) -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4, landscape
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import cm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        title="Export des contrats — Groupe BASAN",
        leftMargin=1 * cm,
        rightMargin=1 * cm,
    )

    styles = getSampleStyleSheet()
    body_style = styles["BodyText"]
    body_style.fontSize = 7

    data = [[Paragraph(str(col), body_style) for col in df.columns]]
    for _, row in df.iterrows():
        data.append([Paragraph("" if v is None else str(v), body_style) for v in row])

    table = Table(data, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1F3864")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F2F5FA")]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))

    doc.build([
        Paragraph("Export des contrats — Groupe BASAN", styles["Title"]),
        Paragraph(f"{len(df)} contrat(s) exporté(s).", styles["Normal"]),
        Spacer(1, 12),
        table,
    ])
    return buffer.getvalue()
