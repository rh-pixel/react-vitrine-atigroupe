# Backend — Plateforme de gestion des contrats juridiques BASAN

Architecture microservices issue du cahier des charges Groupe BASAN v1.1 :

> **Interface web incluse** : le service `contracts-api` sert aussi un portail web
> complet en **vues CodeIgniter + JavaScript vanilla** (aucun framework front,
> aucune dépendance, pas de build) sur `http://localhost:8000/`.
> Écrans : login/inscription, tableaux de bord par profil, contrats (liste,
> création en 3 étapes, détail, versions + diff, validations), bibliothèque de
> modèles/clauses, calendrier des échéances, notifications, administration
> (utilisateurs, workflows, alertes, imports/exports, logs & audits).
> Sources : `app/Views/portal.php` + `public/assets/{css,js}`.

```
                        ┌──────────────────────┐
   Frontend React ────► │  contracts-api        │  CodeIgniter 4 (PHP 8.3)
   (Ant Design)  JWT    │  API métier :8000     │  Auth JWT, RBAC, contrats,
                        │                       │  workflows, alertes, audit
                        └─────────┬──────┬──────┘
                                  │      │  X-Service-Token
                        PostgreSQL│      ▼
                        ┌─────────┴──────────────┐
                        │  data-service :8001    │  FastAPI (Python 3.11)
                        │  Imports Excel/CSV,    │
                        │  exports PDF/DOCX/XLSX,│
                        │  extraction PDF + OCR  │
                        └────────────────────────┘
```

- **`contracts-api/`** — API REST principale (CodeIgniter 4). Porte l'authentification
  (JWT, inscription libre + validation admin), le RBAC (client / N+1 / juridique / admin),
  le cycle de vie des contrats, les versions avec diff, les workflows de validation
  paramétrables, la bibliothèque de modèles et clauses, les échéances/alertes,
  les notifications in-app et la traçabilité (audit log).
- **`data-service/`** — Microservice de traitement de données (FastAPI). Import massif
  de contrats depuis Excel/CSV avec suivi de job et rapport d'erreurs ligne à ligne,
  exports XLSX/CSV/PDF/DOCX/TXT, extraction de texte des PDF et OCR des scans
  (Tesseract, fra+eng). Jamais exposé au frontend : appelé par l'API principale
  avec un jeton partagé (`X-Service-Token`).
- **PostgreSQL 16** — base partagée `basan_contracts`. Le schéma appartient aux
  migrations CodeIgniter ; le service Python mappe les tables existantes.

## Démarrage rapide (Docker)

```bash
cd backend
docker compose up --build -d

# Créer le schéma et les données initiales
docker compose exec contracts-api php spark migrate
docker compose exec contracts-api php spark db:seed InitialSeeder
```

- API métier : http://localhost:8000/api/v1 — service de données : http://localhost:8001/docs
- Compte admin initial : `admin@basan.local` / `Admin@Basan2026` (**à changer immédiatement**).

## Démarrage manuel (sans Docker)

```bash
# 1. PostgreSQL : créer la base basan_contracts (utilisateur basan/basan)

# 2. API CodeIgniter
cd backend/contracts-api
cp .env.example .env          # adapter DB + secrets
composer install
php spark migrate && php spark db:seed InitialSeeder
php spark serve --port 8000

# 3. Service de données FastAPI
cd backend/data-service
cp .env.example .env          # adapter DATABASE_URL + SERVICE_TOKEN
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8001
```

## Endpoints principaux (contracts-api, préfixe `/api/v1`)

| Domaine | Endpoints |
|---|---|
| Auth | `POST auth/register`, `POST auth/login`, `POST auth/refresh`, `GET auth/me`, `PUT auth/password` |
| Tableaux de bord | `GET dashboard`, `GET dashboard/analytics` |
| Contrats | `GET/POST contracts`, `GET/PUT/DELETE contracts/{id}`, `POST contracts/{id}/submit`, `.../close`, `.../archive`, `.../upload`, `GET .../download`, `GET .../history`, `GET contracts/deadlines` |
| Versions | `GET/POST contracts/{id}/versions`, `GET contracts/{id}/versions/compare?from=1&to=2` (diff ajouts/suppressions) |
| Validation | `GET validations/pending`, `GET validations/team`, `POST contracts/{id}/validations/approve\|reject\|request-changes` |
| Bibliothèque | `GET/POST templates`, `GET/PUT/DELETE templates/{id}`, `POST templates/{id}/archive`, idem `clauses` |
| Échéances | `GET alerts/calendar?month=YYYY-MM`, `GET alerts/upcoming`, `GET/PUT alerts/settings` |
| Notifications | `GET notifications`, `POST notifications/{id}/read`, `POST notifications/read-all` |
| Données | `POST data/imports` (xlsx/csv), `GET data/imports`, `GET data/imports/{id}`, `POST data/exports` (pdf/docx/xlsx/csv/txt), `POST data/extract` (pdf/scan → texte) |
| Admin | `GET/POST admin/users`, `POST admin/users/{id}/activate\|deactivate`, `GET/POST/PUT admin/workflows`, `GET admin/audit-logs` |

Réponses au format `{ "status": "success|error", "message": ..., "data": ... }`.

## Sécurité (exigences §6.2)

- JWT HS256 (access 1 h + refresh 7 j), inscription libre avec compte `pending`
  jusqu'à validation administrateur (§7.2).
- RBAC par filtre de routes (`role:admin,juridique`, etc.) ; périmètre de visibilité
  des contrats par rôle (client → ses contrats, N+1 → son équipe, juridique/admin → tout).
- Journal d'audit systématique (action, ressource, utilisateur, IP) consultable
  par l'admin et par contrat (`contracts/{id}/history`).
- Protection SQL par query builder paramétré, CORS restrictif, en-têtes sécurisés.
- Le service de données n'accepte que les appels porteurs du jeton inter-services.

## Alertes d'échéance (§4.5)

Paliers J-90/J-60/J-30/J-15/J-7 configurables via `PUT alerts/settings`.
Planifier quotidiennement :

```bash
php spark alerts:deadlines   # notifications in-app + email (si SMTP configuré)
```

## Import massif — format de fichier

Colonnes reconnues (FR ou EN, insensibles à la casse) : `reference`, `titre`,
`description`, `type` (code : FOURNISSEUR, CLIENT, VENTE, TRAVAIL, PARTENAIRE,
AVENANT, CONVENTION, INTERNE), `entite` (code), `proprietaire` (email),
`montant`, `devise`, `date_debut`, `date_fin`, `date_renouvellement`, `statut`, `contenu`.
Chaque ligne en erreur est rapportée dans le job (`GET data/imports/{id}`) sans
bloquer le reste du fichier.
