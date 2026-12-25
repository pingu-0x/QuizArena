# QuizArena — System Architecture & Engineering Design

## 1. High-Level Layered Backend Architecture

QuizArena enforces a strict 3-layer backend architecture inside `backend/app/`:

```text
HTTP Request (React SPA / Swagger UI)
        │
        ▼
┌─────────────────────────────────────────┐
│  routers/  (HTTP Controllers Only)      │  Pydantic validation, RBAC Depends, HTTP status codes
└───────────────────┬─────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│  services/ (Business Logic & Tx)        │  Anti-cheat chrono, grading engine, stratified draw,
│                                         │  dirty CSV/JSON parser, OpenTDB client, ownership checks
└───────────────────┬─────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│  repositories/ & models/ (ORM Layer)    │  SQLAlchemy 2.0 typed ORM queries, selectinload/joinedload
└───────────────────┬─────────────────────┘
                    │
                    ▼
      PostgreSQL (Supabase, sslmode=require)
      or SQLite (isolated in-memory tests / local dev)
```

### Key Architectural Guarantees
- **Zero business logic in routers**: Route handlers in `app/routers/` strictly delegate to services.
- **Zero raw SQL string concatenation**: Every database query uses parameterized SQLAlchemy 2.0 ORM statements.
- **Pure domain core**: `app/services/grading_engine.py` and `app/services/import_parser.py` have zero database dependencies, enabling fast, deterministic unit tests.

---

## 2. Security, Authentication & RBAC + Ownership

- **Password Hashing**: Argon2id via `argon2-cffi` (memory-hard, modern standard).
- **Authentication**: Stateless JWT access tokens (`PyJWT`, configurable secret, algorithm, and expiry via `.env`).
- **Role-Based Access Control (RBAC)**:
  - `ENSEIGNANT`: Can create/edit/delete quizzes, manage questions, run bulk CSV/JSON & OpenTDB imports, view quiz statistics, and view leaderboards **strictly for quizzes they created** (`quiz.created_by_id == teacher.id`).
  - `ETUDIANT`: Can list published quizzes, start/resume attempts, submit own attempts, view own attempt results, and view leaderboards of published quizzes.
  - Cross-user isolation: Any student attempting to access or submit another student's `Tentative` receives `403 Forbidden`. Any teacher attempting to modify another teacher's quiz receives `403 Forbidden`.
- **CORS**: Strictly restricted to `FRONTEND_URL`, `CORS_ORIGINS`, and `http://localhost:5173`.
- **Consistent Error Envelopes**: Global exception handlers (`app/core/exceptions.py`) serialize all errors into `{"detail": "...", "code": "..."}` without leaking internal tracebacks.

---

## 3. Core Business Constraints

### A. Server-Side Chrono & Anti-Cheat Grading
1. **No Answer Key Leak**: `QuestionStudentResponse` (`extra="forbid"`) and `sanitize_question_for_student()` strip `correct_index` and `is_correct` from `POST /api/v1/quizzes/{id}/start`. Furthermore, `GET /api/v1/attempts/{id}` withholds `correct_index` and `is_correct` until `status == CORRIGEE`.
2. **Question Snapshot**: Drawn question IDs are persisted in `tentative_questions` with `order_index` and a unique constraint `(tentative_id, question_id)`. Refreshing or re-calling `/start` resumes the existing `EN_COURS` attempt without reshuffling.
3. **Authoritative Server Clock**: Client timestamps are never accepted. On submit, the server computes:
   $$\text{deadline} = \text{started\_at} + \text{duration\_max\_seconds} + \text{network\_margin\_seconds}$$
   If $\text{server\_now} > \text{deadline}$, the attempt is persisted as `status = REJETEE`, `rejection_reason = TIME_EXCEEDED`, and the API responds `409 Conflict`.
4. **Weighted Exact Scoring**: Configurable per quiz (default `+2.00` correct, `-0.50` wrong, `0.00` unanswered), computed and stored with exact `Decimal` (`Numeric(10, 2)`).
5. **Idempotency**: Submitting an attempt whose status is not `EN_COURS` returns `409 Conflict`.

### B. Stratified Random Draw
- Before starting an attempt, `draw_stratified_questions()` verifies the quiz pool satisfies `facile_count`, `moyen_count`, and `difficile_count`, samples without replacement per difficulty bucket, and shuffles the final order.

### C. Dirty CSV / JSON Bulk Import
- `POST /api/v1/quizzes/{id}/questions/import` cleans and validates every row individually (whitespace trimming, case normalization for difficulty, 4 non-empty unique choices, `correct_index` in `0..3`, positive `points`, malformed JSON protection).
- Valid rows are bulk-inserted; invalid rows are recorded with `{ line_number, raw_content, error_reason }` in both the HTTP response and the persistent `import_reports` table.

### D. Open Trivia DB Integration
- `POST /api/v1/quizzes/{id}/questions/import-opentdb` calls `OPEN_TRIVIA_BASE_URL` with `timeout=5.0s`, unescapes HTML entities (`html.unescape`), shuffles the 4 QCM choices, tags `source = OPENTDB`, and degrades gracefully (`503 Service Unavailable`) if OpenTDB is down or slow.

---

## 4. Database Schema, Performance & Supabase Notes

### Tables & Indexes
- `users`: `email` (unique index), `avatar_url` (nullable `VARCHAR(500)`), `bio` (nullable `VARCHAR(500)`)
- `quizzes`: `created_by_id` (indexed FK), `is_published` (indexed), `category` (indexed enum: `MATHEMATIQUES`, `PHYSIQUE`, `CHIMIE`, `INFORMATIQUE`, `PROGRAMMATION`, `IA`, `CYBERSECURITE`, `RESEAUX`, `BASES_DE_DONNEES`, `ANGLAIS`, `CULTURE_GENERALE`)
- `questions`: `quiz_id` (indexed FK), `difficulty` (indexed), `category` (indexed enum), `choices_json` (`JSONB` on PostgreSQL, `JSON` on SQLite)
- `tentatives`: `quiz_id`, `student_id`, `score`, `status`, plus composite index `ix_tentatives_leaderboard (quiz_id, status, score, submitted_at)`
- `tentative_questions`: `tentative_id`, `question_id`, unique constraint `(tentative_id, question_id)`
- `import_reports`: `quiz_id`, `created_by_id`, `rejected_details_json` (`JSONB` on PostgreSQL)

### Extended API Endpoints (UX, Profile & Analytics Upgrade)
- `GET /api/v1/auth/me` & `PATCH /api/v1/auth/me` — Authenticated self-service profile view/update (`full_name`, `avatar_url` http/https validated, `bio` <= 500 chars; strictly forbids changing `email`, `role`, or `password`).
- `GET /api/v1/categories` — Normalized subject catalog with FR/EN/AR labels.
- `GET /api/v1/quizzes?category=&search=` — Role-aware quiz listing filtered by subject category and search query.
- `GET /api/v1/questions?category=&difficulty=&quiz_id=&search=` — Teacher Question Bank strictly scoped to quizzes owned by the authenticated teacher (zero N+1 via `joinedload`).
- `POST /api/v1/questions/bulk-delete` — Teacher-only bulk deletion enforcing ownership on every requested ID.
- `GET /api/v1/students/me/stats` — Student-only profile analytics: overall KPIs (`total_quizzes_taken`, `average_score`, `best_score`, `total_points`, `success_rate`), per-category progress, chronological score trend, recent attempts, and deterministic achievement badges.
- `GET /api/v1/leaderboard?category=` — Global and per-category leaderboard aggregating each student's best score per published quiz.

### Frontend UX Architecture
- **Theme System**: Class-based Tailwind Dark/Light mode (`useThemeStore`) persisted in `localStorage` with automatic `prefers-color-scheme` detection and pre-paint bootstrap script.
- **Multilingual i18n + RTL**: Lightweight JSON-backed i18n store (`fr.json`, `en.json`, `ar.json`) dynamically updating `<html lang="..." dir="rtl|ltr">` with logical spacing utilities (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `text-end`).
- **Navigation & Usability**: Persistent Home link in Navbar, `NavigationHeader` (Back button + Breadcrumb) on every inner page, dedicated 404 page, `sonner` toast notifications, Recharts dark-mode-friendly analytics charts, printable results, and confetti celebrations on scores >= 75%.

### Query Efficiency
- All collection relationships use `selectinload` / `joinedload` to eliminate N+1 queries.
- Leaderboard queries filter `status = 'CORRIGEE'` and sort `ORDER BY score DESC, submitted_at ASC`.

### Supabase Connection Configuration
- Set `DATABASE_URL` in `.env` using your Supabase URI with `?sslmode=require` (either direct connection port `5432` or Supavisor session/transaction pooler port `6543`).
- `app/core/config.py` automatically normalizes `postgres://` and `postgresql://` to `postgresql+psycopg2://`.
- `app/core/database.py` enables `pool_pre_ping=True` to recover gracefully from idle pooler disconnects.
- Tests (`backend/tests/conftest.py`) always use an isolated SQLite in-memory engine so Supabase data is never touched or polluted.
