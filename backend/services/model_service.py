from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from typing import Any, Mapping

import pandas as pd
from joblib import load

from config import MODEL_PATH
from constants import DEFAULT_MODEL_NAME, DEFAULT_THRESHOLD, MODEL_FEATURES


@dataclass(frozen=True)
class ModelContext:
    model: Any
    feature_order: list[str]
    threshold: float
    model_name: str


@lru_cache(maxsize=1)
def get_model_context() -> ModelContext:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model file not found: {MODEL_PATH}")

    package = load(MODEL_PATH)

    if isinstance(package, dict):
        model = package.get("model")
        feature_order = list(package.get("feature_cols") or MODEL_FEATURES)
        threshold = float(package.get("best_threshold") or DEFAULT_THRESHOLD)
        model_name = str(package.get("model_name") or DEFAULT_MODEL_NAME)
    else:
        model = package
        feature_order = list(MODEL_FEATURES)
        threshold = DEFAULT_THRESHOLD
        model_name = DEFAULT_MODEL_NAME

    if model is None:
        raise RuntimeError("Loaded model package does not contain a model object.")

    return ModelContext(
        model=model,
        feature_order=feature_order,
        threshold=threshold,
        model_name=model_name,
    )


def vector_to_frame(feature_values: Mapping[str, float], feature_order: list[str] | None = None) -> pd.DataFrame:
    context = get_model_context()
    order = feature_order or context.feature_order
    row = {name: float(feature_values[name]) for name in order}
    return pd.DataFrame([row], columns=order)


def predict_from_vector(feature_values: Mapping[str, float]) -> dict[str, float | int | str]:
    context = get_model_context()
    frame = vector_to_frame(feature_values, context.feature_order)
    probability = float(context.model.predict_proba(frame)[0, 1])
    predicted_class = int(probability >= context.threshold)
    return {
        "model_name": context.model_name,
        "threshold": context.threshold,
        "pass_probability": probability,
        "predicted_class": predicted_class,
        "predicted_label": "Pass" if predicted_class == 1 else "Fail",
        "gap_to_threshold": probability - context.threshold,
    }
