# Student Pass Model Dashboard

Vietnamese dashboard for student pass/fail prediction. The frontend lives in the Next.js app root and the lightweight FastAPI backend lives in `backend/`.

## What is included

- Shared UI primitives under `components/ui`
- Pass model dashboard on the home route
- FastAPI backend scaffold that loads the trained joblib model
- Scenario explorer and explainability panels for the model

## Run the frontend

```bash
pnpm install
pnpm dev
```

## Run the backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Useful checks

```bash
pnpm lint
pnpm build
```

## Deploy on Render

This repo includes a `render.yaml` blueprint that creates two web services:

- `student-pass-api` for the FastAPI backend
- `student-pass-web` for the Next.js frontend

Deploy the blueprint as-is, or keep the service names aligned with these URLs:

- Frontend: `https://student-pass-web.onrender.com`
- Backend: `https://student-pass-api.onrender.com`

If you change the service names or use custom domains, update these env vars accordingly:

- Root frontend env: `NEXT_PUBLIC_PASS_MODEL_API_BASE_URL`
- Backend CORS env: `PASS_MODEL_CORS_ORIGINS`

## Notes

- Set `NEXT_PUBLIC_PASS_MODEL_API_BASE_URL` in the root `.env` if the backend is not running on `http://localhost:8000`.
- The frontend expects the 16-feature joblib contract from `project/test.ipynb`.