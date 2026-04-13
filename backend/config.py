from __future__ import annotations

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent
DEFAULT_PROJECT_DIR = REPO_ROOT / "project"

PROJECT_DIR = Path(os.getenv("PASS_MODEL_PROJECT_DIR", DEFAULT_PROJECT_DIR))
MODEL_PATH = Path(os.getenv("PASS_MODEL_PATH", PROJECT_DIR / "stacking_student_pass_model.joblib"))
DATA_DIR = Path(os.getenv("PASS_MODEL_DATA_DIR", PROJECT_DIR / "data"))
APP_NAME = os.getenv("PASS_MODEL_APP_NAME", "Student Pass API")
APP_VERSION = os.getenv("PASS_MODEL_APP_VERSION", "0.1.0")
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "PASS_MODEL_CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]
SCENARIO_SAMPLE_COUNT = int(os.getenv("PASS_MODEL_SCENARIO_POINTS", "100"))
