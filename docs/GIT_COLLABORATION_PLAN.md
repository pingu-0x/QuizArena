# QuizArena — Git Collaboration Plan (Team of 2 Contributors)

> **Team Size Note**: While the course specification mentions teams of 3, there are currently **2 active contributors** (Member 1 and Member 2). Each member MUST push the files she worked on from her own feature branch and open a Pull Request for peer review before merging into `main`. If a 3rd member joins later, she can pick up an optional bonus branch (e.g., `feat/i18n-rtl-ar` or `feat/analytics-export`).

---

## 1. Golden Security Rule (Check Before Every Commit!)

**NEVER commit `.env` or real Supabase / JWT credentials.**

Always verify before staging or pushing:
```bash
git status
git check-ignore -v .env
```
`.env` must appear as ignored by `.gitignore`. Only `.env.example` (with dummy placeholders) is committed.

---

## 2. Clean Division of Responsibilities (2 Active Members)

This split gives both contributors substantial, real code, tests, and documentation commits on GitHub:

### Member 1 — Backend Core, Anti-Cheat Engine, Database & CI
Owns:
- Repository bootstrap: `.gitignore`, `.env.example`, `.github/workflows/ci.yml`, `render.yaml`
- Backend infrastructure & models: `backend/requirements.txt`, `backend/pyproject.toml`, `backend/alembic.ini`, `backend/alembic/**`, `backend/seed.py`, `backend/app/core/**`, `backend/app/models/**`, `backend/app/repositories/**`
- Backend business logic & endpoints: `backend/app/schemas/**`, `backend/app/services/**`, `backend/app/routers/**`, `backend/app/main.py`
- Backend test suite: `backend/tests/**`

Recommended branches (logically grouped commits — NO single giant commit):
1. `chore/repo-setup` — `.gitignore`, `.env.example`, `backend/pyproject.toml`, `backend/requirements.txt`
2. `feat/backend-models-migrations` — `backend/app/core/**`, `backend/app/models/**`, `backend/alembic/**`, `backend/seed.py`
3. `feat/backend-services-routers` — `backend/app/schemas/**`, `backend/app/repositories/**`, `backend/app/services/**`, `backend/app/routers/**`, `backend/app/main.py`
4. `test/backend-unit-integration` — `backend/tests/**`, `.github/workflows/ci.yml`

### Member 2 — React Frontend UI, Import/Chrono UX, UML & Project Docs
Owns:
- Frontend setup & API/state layer: `frontend/package.json`, `frontend/package-lock.json`, `frontend/vite.config.js`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/eslint.config.js`, `frontend/index.html`, `frontend/.env.example`, `frontend/src/index.css`, `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/src/api/**`, `frontend/src/store/**`
- Frontend components & pages: `frontend/src/components/**`, `frontend/src/pages/**`
- Architecture, UML & project docs: `docs/uml/**`, `docs/architecture.md`, `docs/DEPLOYMENT.md`, `docs/GIT_COLLABORATION_PLAN.md`, `README.md`

Recommended branches:
1. `feat/frontend-core-auth` — frontend config, Axios/Zustand store, `ErrorBoundary`, `ProtectedRoute`, `Navbar`, `ColdStartBanner`, `LoginPage`, `RegisterPage`
2. `feat/frontend-teacher-import` — `TeacherDashboardPage`, `TeacherQuizDetailPage`, `QuizFormModal`, `ImportModal`, `OpenTdbModal`, `LeaderboardTable`
3. `feat/frontend-student-chrono` — `StudentDashboardPage`, `StudentTakeQuizPage`, `StudentResultPage`
4. `docs/uml-architecture-readme` — `docs/uml/**`, `docs/architecture.md`, `docs/DEPLOYMENT.md`, `docs/GIT_COLLABORATION_PLAN.md`, `README.md`

---

## 3. Step-by-Step Git Workflow Commands

### Step A: Initialize Repository & Push Base `main` (Member 1, once)
```bash
git init -b main
git remote add origin https://github.com/<ORG_OR_USER>/<REPO_NAME>.git

# Verify .env is ignored
git check-ignore -v .env

# Initial clean repo bootstrap commit
git add .gitignore .env.example
git commit -m "chore: initialize repository with gitignore and env template"
git push -u origin main
```

### Step B: Member 1 Feature Branches & Pull Requests
```bash
# 1) Database models, core & Alembic migrations
git checkout -b feat/backend-models-migrations
git add backend/requirements.txt backend/pyproject.toml backend/alembic.ini backend/alembic backend/seed.py backend/app/__init__.py backend/app/core backend/app/models
git commit -m "feat(backend): add SQLAlchemy 2.0 models, Alembic migrations, security, and seed"
git push -u origin feat/backend-models-migrations
# -> Open Pull Request on GitHub, request review from Member 2, merge to main.

# 2) Repositories, anti-cheat services, dirty import & routers
git checkout main && git pull origin main
git checkout -b feat/backend-services-routers
git add backend/app/schemas backend/app/repositories backend/app/services backend/app/routers backend/app/main.py
git commit -m "feat(backend): implement anti-cheat chrono grading, dirty CSV/JSON import, OpenTDB, and REST routers"
git push -u origin feat/backend-services-routers
# -> Open Pull Request on GitHub, request review, merge to main.

# 3) Unit/integration tests & CI workflow
git checkout main && git pull origin main
git checkout -b test/backend-unit-integration
git add backend/tests .github/workflows/ci.yml render.yaml
git commit -m "test(backend): add unit/integration test suite and GitHub Actions CI pipeline"
git push -u origin test/backend-unit-integration
# -> Verify CI turns green on PR, request review, merge to main.
```

### Step C: Member 2 Clone, Feature Branches & Pull Requests
```bash
git clone https://github.com/<ORG_OR_USER>/<REPO_NAME>.git
cd <REPO_NAME>

# 1) Frontend scaffold, Axios interceptors, Zustand & Auth pages
git checkout -b feat/frontend-core-auth
git add frontend/package.json frontend/package-lock.json frontend/vite.config.js frontend/tailwind.config.js frontend/postcss.config.js frontend/eslint.config.js frontend/index.html frontend/.env.example frontend/src/index.css frontend/src/main.jsx frontend/src/App.jsx frontend/src/api frontend/src/store frontend/src/components/ErrorBoundary.jsx frontend/src/components/ProtectedRoute.jsx frontend/src/components/Navbar.jsx frontend/src/components/ColdStartBanner.jsx frontend/src/components/LoadingSpinner.jsx frontend/src/pages/LoginPage.jsx frontend/src/pages/RegisterPage.jsx
git commit -m "feat(frontend): scaffold React/Vite app with JWT interceptors, cold-start banner, and auth pages"
git push -u origin feat/frontend-core-auth
# -> Open Pull Request on GitHub, request review from Member 1, merge to main.

# 2) Teacher dashboard, question manager, dirty CSV/JSON report & OpenTDB UI
git checkout main && git pull origin main
git checkout -b feat/frontend-teacher-import
git add frontend/src/components/QuizFormModal.jsx frontend/src/components/ImportModal.jsx frontend/src/components/OpenTdbModal.jsx frontend/src/components/LeaderboardTable.jsx frontend/src/pages/TeacherDashboardPage.jsx frontend/src/pages/TeacherQuizDetailPage.jsx
git commit -m "feat(frontend): add teacher dashboard, CSV/JSON import report modal, OpenTDB modal, and stats UI"
git push -u origin feat/frontend-teacher-import
# -> Open Pull Request, review, merge to main.

# 3) Student dashboard, synced chrono quiz taker & result breakdown
git checkout main && git pull origin main
git checkout -b feat/frontend-student-chrono
git add frontend/src/pages/StudentDashboardPage.jsx frontend/src/pages/StudentTakeQuizPage.jsx frontend/src/pages/StudentResultPage.jsx
git commit -m "feat(frontend): implement student dashboard, server-synced countdown timer, and result breakdown"
git push -u origin feat/frontend-student-chrono
# -> Open Pull Request, review, merge to main.

# 4) Documentation & UML diagrams
git checkout main && git pull origin main
git checkout -b docs/uml-architecture-readme
git add docs README.md
git commit -m "docs: add UML diagrams, architecture guide, deployment guide, git workflow, and README"
git push -u origin docs/uml-architecture-readme
# -> Open Pull Request, verify CI green, merge to main.
```

---

## 4. Pull Request Review Checklist
Before approving and merging any PR into `main`:
- [ ] GitHub Actions CI (`Backend Lint & Tests` + `Frontend Lint & Build`) is green.
- [ ] No `.env`, API keys, or real Supabase passwords appear in `Files changed`.
- [ ] Commit messages follow Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- [ ] Each PR targets a focused set of files belonging to its author.
