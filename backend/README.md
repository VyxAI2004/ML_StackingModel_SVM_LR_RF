# Student Pass Backend

FastAPI backend for the student pass/fail stacking model.

## What it does

- Loads the trained `joblib` model from `project/stacking_student_pass_model.joblib`.
- Rebuilds feature rows from the CSV files in `project/data/`.
- Returns baseline data, predictions, scenario sweeps, and simple local explanations for the frontend.
- Uses no database.

## Folder layout

```text
backend/
  main.py
  config.py
  constants.py
  schemas.py
  services/
  requirements.txt
  .env.example
```

## Run locally

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Environment overrides

Copy `.env.example` to `.env` if needed and override these values:

- `PASS_MODEL_PROJECT_DIR`
- `PASS_MODEL_PATH`
- `PASS_MODEL_DATA_DIR`
- `PASS_MODEL_CORS_ORIGINS`
- `PASS_MODEL_SCENARIO_POINTS`

## Deploy on Render

Render can run the backend as a Python web service with:

- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

Make sure `PASS_MODEL_CORS_ORIGINS` includes the public frontend URL, for example:

- `https://student-pass-web.onrender.com`

## API endpoints

- `GET /health`
- `GET /metadata`
- `GET /baseline`
- `GET /baseline/pass-anchor`
- `GET /baseline/fail-anchor`
- `GET /students/{student_id}/feature-vector`
- `POST /predict`
- `POST /scenario/generate`
- `POST /explain`

## Notes

- The model artifact currently exposes a 16-feature contract with threshold `0.278`.
- The backend follows the artifact, not the older 22-feature brief.
