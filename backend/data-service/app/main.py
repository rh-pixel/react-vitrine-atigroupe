"""Microservice de traitement de données — Plateforme contrats BASAN.

Responsabilités :
  - Import massif de contrats (Excel, CSV) avec suivi de job
  - Export des contrats (XLSX, CSV, PDF, DOCX, TXT)
  - Extraction / OCR de documents (PDF, scans) vers texte éditable

Ce service n'est pas exposé directement au frontend : il est appelé
par l'API CodeIgniter 4 qui porte l'authentification utilisateur (JWT).
Les appels inter-services sont protégés par le header X-Service-Token.
"""

from fastapi import FastAPI

from .routers import exports, extraction, health, imports

app = FastAPI(
    title="BASAN Data Service",
    description="Microservice de traitement de données (imports, exports, extraction OCR).",
    version="1.0.0",
)

app.include_router(health.router)
app.include_router(imports.router)
app.include_router(exports.router)
app.include_router(extraction.router)
