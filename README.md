# QuizArena

![CI Status](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=github-actions&logoColor=white)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLAlchemy%202.0-009688?logo=fastapi&logoColor=white)
![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%20%2B%20Tailwind-38BDF8?logo=react&logoColor=white)
![Database](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ECF8E?logo=supabase&logoColor=white)

**QuizArena** is a timed online QCM assessment platform built for universities and instructors (`Enseignant`) and students (`Etudiant`), featuring **server-side anti-cheat chrono enforcement**, **stratified random question draws**, **resilient dirty CSV/JSON bulk import with per-line audit reports**, **Open Trivia DB integration**, and **real-time leaderboards**.

---

## Team Members

Currently **2 active contributors** (with an optional slot if a 3rd member joins later):

| Member | Role & Ownership | GitHub |
|---|---|---|
| **Member 1** *(Replace with Name)* | Backend Architecture, SQLAlchemy Models, Alembic Migrations, Anti-Cheat Grading Engine, Tests & CI | `@member1-handle` |
| **Member 2** *(Replace with Name)* | React 18 / Tailwind Frontend, Teacher & Student Dashboards, Import Report UI, UML Diagrams & Docs | `@member2-handle` |
| *(Optional — Member 3)* | *Available slot if a 3rd contributor joins later (e.g., i18n AR/RTL or advanced analytics)* | *TBD* |

See **[docs/GIT_COLLABORATION_PLAN.md](docs/GIT_COLLABORATION_PLAN.md)** for the full branching, file-ownership, and Pull Request workflow.

---

## Key Features & Engineering Guarantees

- **Strict Layered Backend**: `routers/` (controllers) -> `services/` (business logic & transactions) -> `repositories/` & `models/` (SQLAlchemy 2.0 ORM, zero raw SQL concatenation).
- **Anti-Cheat Server Chrono**:
  - `POST /api/v1/quizzes/{id}/start` snapshots drawn questions (`tentative_questions`) and NEVER exposes `correct_index` or `is_correct`.
  - `POST /api/v1/attempts/{id}/submit` recomputes `started_at + duration_max_seconds + network_margin_seconds` strictly on the server; late submissions are rejected (`409 Conflict`, `status = REJETEE`, `rejection_reason = TIME_EXCEEDED`).
  - Weighted exact decimal scoring (`+2.00` correct, `-0.50` wrong, `0.00` unanswered) and strict submission idempotency (`409 Conflict` on re-submit).
- **Stratified Random Draw**: Draws exact quotas of `FACILE`, `MOYEN`, and `DIFFICILE` questions without replacement.
- **Dirty CSV / JSON Bulk Import**: Cleans and validates line-by-line without crashing, importing valid rows and persisting an `ImportReport` with exact per-line rejection reasons.
- **Open Trivia DB Integration**: Free external API import (`timeout=5s`, HTML entity decoding, 4-choice shuffle, graceful `503` fallback if unavailable).
- **Strict RBAC & Ownership**: JWT authentication + Argon2id password hashing; teachers manage only their own quizzes; students access only published quizzes and their own attempts.
- **11 Subject Categories & Teacher Question Bank**: Normalized categories (`MATHEMATIQUES`, `PHYSIQUE`, `CHIMIE`, `INFORMATIQUE`, `PROGRAMMATION`, `IA`, `CYBERSECURITE`, `RESEAUX`, `BASES_DE_DONNEES`, `ANGLAIS`, `CULTURE_GENERALE`), category filter chips, colored badges, and a searchable teacher Question Bank with bulk delete.
- **Student Profile & Progress Analytics + Profile Management (Both Roles)**: Dedicated `/student/profile` (KPIs, Recharts score trend & subject performance charts, per-category mastery bars, achievements) and `/teacher/profile` pages with self-service profile editing (`PATCH /api/v1/auth/me` for full name, avatar URL with live preview, and bio), plus Navbar avatar menu.
- **Multilingual (FR / EN / AR with RTL) & Dark/Light Mode**: Instant language switcher with full Arabic RTL support (`dir="rtl"`), persistent Dark/Light theme toggle respecting system preference, `sonner` toast notifications, Back buttons & Breadcrumbs, favorites/bookmarks, printable result summaries, and a dedicated 404 page.

---

## Local Development Setup (Local-First)

### Prerequisites
- Python **3.11+**
- Node.js **20+** & npm
- A free **Supabase PostgreSQL** database URI (or SQLite for immediate local testing)

### 1. Environment Configuration
Copy `.env.example` to `.env` at the project root and set your secrets (never commit `.env`):
```bash
cp .env.example .env
```
Fill in:
- `DATABASE_URL`: your Supabase URI (e.g. `postgresql+psycopg2://postgres.<ref>:<pass>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`)
- `JWT_SECRET`: a strong random secret (`python -c "import secrets; print(secrets.token_urlsafe(48))"`)

### 2. Backend Setup, Migration & Seed
```bash
cd backend
python -m venv .venv

# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
alembic upgrade head
python seed.py
# Recommended (stable local server without file-watch restarts on SQLite writes):
uvicorn app.main:app --port 8000
# Or if actively editing backend code, restrict reload watching strictly to `app/`:
# uvicorn app.main:app --reload --reload-dir app --port 8000
```
- Interactive Swagger API Docs: **http://localhost:8000/docs**
- Health check: **http://localhost:8000/health**

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
- Frontend UI (French): **http://localhost:5173**

---

## Demo Credentials (Seeded by `backend/seed.py`)

The rich seed script populates **11 published quizzes** (covering all 11 categories), **78 QCM questions** across `FACILE` / `MOYEN` / `DIFFICILE`, and realistic completed attempts for leaderboards and student progress charts.

| Role | Email | Password |
|---|---|---|
| **Enseignant 1** (owns demo quizzes) | `teacher@quizarena.dz` | `Teacher123!` |
| **Enseignant 2** | `teacher2@quizarena.dz` | `Teacher123!` |
| **Etudiant 1** (rich profile & charts) | `student1@quizarena.dz` | `Student123!` |
| **Etudiant 2** | `student2@quizarena.dz` | `Student123!` |
| **Etudiant 3** | `student3@quizarena.dz` | `Student123!` |
| **Etudiant 4** | `student4@quizarena.dz` | `Student123!` |
| **Etudiant 5** | `student5@quizarena.dz` | `Student123!` |
| **Etudiant 6** | `student6@quizarena.dz` | `Student123!` |

---

## Quality Checks & Automated Tests

### Backend (Black, Ruff, Pytest)
```bash
cd backend
black --check .
ruff check .
pytest -v
```
Tests run against an isolated in-memory SQLite database and never touch Supabase data.

### Frontend (ESLint, Vite Production Build)
```bash
cd frontend
npm run lint
npm run build
```

---

## Documentation & UML

- **Architecture & Constraints**: [docs/architecture.md](docs/architecture.md)
- **Git Collaboration Workflow (2 Members)**: [docs/GIT_COLLABORATION_PLAN.md](docs/GIT_COLLABORATION_PLAN.md)
- **Deferred Free-Tier Deployment Guide (Render + Vercel + Supabase)**: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- **UML Diagrams (Mermaid)**: [docs/uml/README.md](docs/uml/README.md)
  - [Sequence Diagram — Start & Server Chrono Submit](docs/uml/sequence_attempt_chrono.mmd)
  - [State-Transition Diagram — Tentative Lifecycle](docs/uml/state_tentative.mmd)
  - [Activity Diagram — Dirty CSV/JSON Line-by-Line Import](docs/uml/activity_csv_import.mmd)

---

## Production Deployment Links (Deferred Until After Local Review)

- **Frontend (Vercel)**: *Pending final deployment — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)*
- **Backend API (Render)**: *Pending final deployment — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)*
- **Swagger UI (`/docs`)**: *Pending final deployment*
