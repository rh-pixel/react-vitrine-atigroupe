"""Import massif de contrats depuis des fichiers Excel (.xlsx/.xls) ou CSV.

Colonnes reconnues (insensibles à la casse, accents ignorés) :
    reference, titre/title, description, type/contract_type (code),
    entite/entity (code), proprietaire/owner_email, montant/amount,
    devise/currency, date_debut/start_date, date_fin/end_date,
    date_renouvellement/renewal_date, statut/status, contenu/content
"""

from __future__ import annotations

import io
import unicodedata
from datetime import datetime, date

import pandas as pd
from sqlalchemy.orm import Session

from ..models import Contract, ContractType, Entity, ImportJob, User

COLUMN_ALIASES: dict[str, str] = {
    "reference": "reference",
    "ref": "reference",
    "titre": "title",
    "title": "title",
    "description": "description",
    "type": "contract_type_code",
    "type_contrat": "contract_type_code",
    "contract_type": "contract_type_code",
    "entite": "entity_code",
    "entity": "entity_code",
    "proprietaire": "owner_email",
    "owner_email": "owner_email",
    "email_proprietaire": "owner_email",
    "montant": "amount",
    "amount": "amount",
    "devise": "currency",
    "currency": "currency",
    "date_debut": "start_date",
    "start_date": "start_date",
    "date_fin": "end_date",
    "end_date": "end_date",
    "date_renouvellement": "renewal_date",
    "renewal_date": "renewal_date",
    "statut": "status",
    "status": "status",
    "contenu": "content",
    "content": "content",
}

VALID_STATUSES = {
    "draft", "submitted", "in_review", "pending_validation",
    "validated", "rejected", "active", "expired", "terminated", "archived",
}


def _normalize(header: str) -> str:
    text = unicodedata.normalize("NFKD", str(header)).encode("ascii", "ignore").decode()
    return text.strip().lower().replace(" ", "_").replace("-", "_")


def read_dataframe(file_name: str, content: bytes) -> pd.DataFrame:
    """Charge le fichier importé dans un DataFrame normalisé."""
    lower = file_name.lower()

    if lower.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(content), sep=None, engine="python", dtype=str)
    elif lower.endswith((".xlsx", ".xls")):
        df = pd.read_excel(io.BytesIO(content), dtype=str)
    else:
        raise ValueError("Format non supporté : utilisez un fichier .xlsx, .xls ou .csv")

    df = df.rename(columns={col: COLUMN_ALIASES.get(_normalize(col), _normalize(col)) for col in df.columns})
    # astype(object) empêche pandas de re-promouvoir None en NaN.
    return df.astype(object).where(pd.notnull(df), None)


def _is_blank(value) -> bool:
    if value is None:
        return True
    if isinstance(value, float) and pd.isna(value):
        return True
    return str(value).strip() == ""


def _parse_date(value) -> date | None:
    if _is_blank(value):
        return None
    parsed = pd.to_datetime(str(value).strip(), dayfirst=True, errors="coerce")
    if pd.isna(parsed):
        raise ValueError(f"date invalide : {value!r}")
    return parsed.date()


def _parse_amount(value) -> float | None:
    if _is_blank(value):
        return None
    try:
        return float(str(value).replace(" ", "").replace(" ", "").replace(",", "."))
    except ValueError as exc:
        raise ValueError(f"montant invalide : {value!r}") from exc


def process_import(db: Session, job_id: int, file_name: str, content: bytes) -> None:
    """Traite un job d'import : parsing, validation ligne à ligne, insertion."""
    job = db.get(ImportJob, job_id)
    if job is None:
        return

    job.status = "processing"
    db.commit()

    errors: list[dict] = []
    processed = 0

    try:
        df = read_dataframe(file_name, content)
    except Exception as exc:
        job.status = "failed"
        job.errors = [{"row": None, "error": str(exc)}]
        job.finished_at = datetime.utcnow()
        db.commit()
        return

    job.total_rows = int(len(df))
    db.commit()

    types_by_code = {t.code.upper(): t.id for t in db.query(ContractType).all()}
    entities_by_code = {e.code.upper(): e.id for e in db.query(Entity).all()}
    users_by_email = {u.email.lower(): u.id for u in db.query(User).all()}
    fallback_owner = job.created_by

    year = datetime.utcnow().year
    seq = db.query(Contract).count()

    for index, row in df.iterrows():
        line = int(index) + 2  # +1 en-tête, +1 indexation humaine
        try:
            title = (row.get("title") or "").strip() if row.get("title") else ""
            if not title:
                raise ValueError("titre manquant")

            type_code = (row.get("contract_type_code") or "").strip().upper()
            contract_type_id = types_by_code.get(type_code)
            if type_code and contract_type_id is None:
                raise ValueError(f"type de contrat inconnu : {type_code}")

            entity_code = (row.get("entity_code") or "").strip().upper()
            entity_id = entities_by_code.get(entity_code)
            if entity_code and entity_id is None:
                raise ValueError(f"entité inconnue : {entity_code}")

            owner_email = (row.get("owner_email") or "").strip().lower()
            owner_id = users_by_email.get(owner_email, fallback_owner)
            if owner_id is None:
                raise ValueError("propriétaire introuvable (owner_email) et aucun importateur par défaut")

            status = (row.get("status") or "active").strip().lower()
            if status not in VALID_STATUSES:
                raise ValueError(f"statut invalide : {status}")

            reference = (row.get("reference") or "").strip()
            if not reference:
                # Génère la prochaine référence libre (les références sont
                # aussi attribuées par l'API CodeIgniter : on saute les prises).
                while True:
                    seq += 1
                    reference = f"CTR-{year}-{seq:06d}"
                    if db.query(Contract).filter(Contract.reference == reference).first() is None:
                        break
            elif db.query(Contract).filter(Contract.reference == reference).first() is not None:
                raise ValueError(f"référence déjà existante : {reference}")

            now = datetime.utcnow()
            db.add(Contract(
                reference=reference,
                title=title,
                description=row.get("description"),
                contract_type_id=contract_type_id,
                entity_id=entity_id,
                status=status,
                owner_id=owner_id,
                created_by=fallback_owner,
                amount=_parse_amount(row.get("amount")),
                currency=(row.get("currency") or "EUR").strip().upper()[:3],
                start_date=_parse_date(row.get("start_date")),
                end_date=_parse_date(row.get("end_date")),
                renewal_date=_parse_date(row.get("renewal_date")),
                content=row.get("content"),
                metadata_={"imported": True, "import_job_id": job_id},
                current_version=1,
                created_at=now,
                updated_at=now,
            ))
            db.commit()
            processed += 1
        except Exception as exc:
            db.rollback()
            errors.append({"row": line, "error": str(exc)})

        if (processed + len(errors)) % 50 == 0:
            job.processed_rows = processed
            job.error_rows = len(errors)
            db.commit()

    job.processed_rows = processed
    job.error_rows = len(errors)
    job.errors = errors or None
    job.status = "completed" if not errors else ("partial" if processed else "failed")
    job.result = {"imported": processed, "rejected": len(errors)}
    job.finished_at = datetime.utcnow()
    db.commit()
