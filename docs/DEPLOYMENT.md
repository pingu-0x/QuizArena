# QuizArena — Deferred Production Deployment Guide (100% Free Tier)

> **Important**: Develop, migrate, seed, and test everything **locally first**. Follow this guide only after both team members have reviewed and validated the project locally and merged to `main`.

---

## Architecture Summary (Free Tier)

| Layer | Provider | Tier | Notes |
|---|---|---|---|
| **Database** | Supabase (PostgreSQL) | Free | SSL required (`sslmode=require`) |
| **Backend API** | Render (Web Service) | Free | Cold start ~30s after 15m inactivity; `/health` endpoint configured |
| **Frontend SPA** | Vercel | Free | Automatic CDN & HTTPS; points to Render API via `VITE_API_BASE_URL` |

---

## Step 1: Prepare Supabase PostgreSQL

1. Create a free project on [supabase.com](https://supabase.com).
2. Go to **Project Settings -> Database -> Connection string -> URI**.
3. Copy the URI and ensure it uses `postgresql+psycopg2://` and ends with `?sslmode=require`:
   ```env
   DATABASE_URL=postgresql+psycopg2://postgres.<project-ref>:<PASSWORD>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
   ```
4. Apply migrations and seed demo data locally against Supabase (once):
   ```bash
   cd backend
   alembic upgrade head
   python seed.py
   ```

---

## Step 2: Deploy Backend to Render (Manual / Blueprint)

A ready-to-use `render.yaml` blueprint is included at the repository root.

1. Log in to [render.com](https://render.com) (no credit card required for Free Web Services).
2. Click **New -> Web Service** (or **New -> Blueprint** using `render.yaml`) and connect your GitHub repository.
3. Configure:
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install --upgrade pip && pip install -r requirements.txt`
   - **Pre-Deploy Command** (optional, or run locally): `alembic upgrade head`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
4. Set the **Environment Variables** in Render Dashboard (never commit real secrets to Git):
   - `DATABASE_URL`: your Supabase PostgreSQL URI (`?sslmode=require`)
   - `JWT_SECRET`: generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`
   - `JWT_ALGORITHM`: `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `60`
   - `OPEN_TRIVIA_BASE_URL`: `https://opentdb.com/api.php`
   - `FRONTEND_URL`: *(set after Step 3, e.g. `https://quizarena-app.vercel.app`)*
   - `CORS_ORIGINS`: *(same Vercel URL)*
5. Deploy and verify `https://<your-render-service>.onrender.com/health` returns `{"status": "ok"}` and `/docs` loads Swagger UI.

---

## Step 3: Deploy Frontend to Vercel

1. Log in to [vercel.com](https://vercel.com) and click **Add New -> Project**.
2. Import your GitHub repository and configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable:
   - `VITE_API_BASE_URL`: `https://<your-render-service>.onrender.com` (no trailing slash)
4. Deploy and copy your live Vercel URL (e.g., `https://quizarena-app.vercel.app`).

---

## Step 4: Finalize CORS on Render

1. Return to Render Dashboard -> Environment Variables.
2. Update `FRONTEND_URL` and `CORS_ORIGINS` to your exact Vercel URL (`https://quizarena-app.vercel.app`).
3. Trigger a redeploy on Render.
4. Test end-to-end: login, create quiz, start timed quiz, submit, check leaderboard, and verify the cold-start waiting banner if waking Render after sleep.
