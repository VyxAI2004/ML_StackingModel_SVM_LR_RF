from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

from constants import DEFAULT_HOT_FEATURES, MODEL_FEATURES
from schemas import FeatureVector
from services.model_service import get_model_context, predict_from_vector

NON_NEGATIVE_FEATURES = set(MODEL_FEATURES)


def _ensure_feature_map(features: FeatureVector | dict[str, float] | pd.Series) -> dict[str, float]:
    if isinstance(features, FeatureVector):
        return features.dict()
    if isinstance(features, pd.Series):
        return {name: float(features[name]) for name in MODEL_FEATURES}
    return {name: float(features[name]) for name in MODEL_FEATURES}


def _apply_feature_shift(base: dict[str, float], feature_name: str, value: float) -> dict[str, float]:
    sample = dict(base)
    sample[feature_name] = float(max(0.0, value))

    if feature_name == "num_of_prev_attempts":
        sample["has_prior_attempts"] = 1 if sample[feature_name] > 0 else 0

    if feature_name in {"assessment_count", "assessment_mean_score"}:
        sample["assessment_sum_score"] = float(sample["assessment_mean_score"] * sample["assessment_count"])

    if feature_name == "assessment_sum_score":
        count = max(sample["assessment_count"], 1.0)
        sample["assessment_mean_score"] = float(sample[feature_name] / count)

    if feature_name in {"total_clicks", "days_active"}:
        days = max(sample["days_active"], 1.0)
        clicks = max(sample["total_clicks"], 0.0)
        sample["mean_clicks_per_day"] = float(clicks / days)
        sample["max_clicks_per_day"] = float(max(sample["max_clicks_per_day"], sample["mean_clicks_per_day"]))
        sample["min_clicks_per_day"] = float(min(sample["min_clicks_per_day"], sample["mean_clicks_per_day"]))

    if feature_name == "weeks_of_engagement":
        sample["weeks_of_engagement"] = float(max(0.0, value))

    if feature_name == "mean_clicks_per_day":
        days = max(sample["days_active"], 1.0)
        sample["total_clicks"] = float(max(0.0, sample[feature_name] * days))

    if feature_name == "max_clicks_per_day":
        sample[feature_name] = float(max(sample[feature_name], sample["mean_clicks_per_day"]))

    if feature_name == "min_clicks_per_day":
        sample[feature_name] = float(min(sample[feature_name], sample["mean_clicks_per_day"]))

    if feature_name == "assessment_banked_count":
        sample[feature_name] = float(min(sample[feature_name], sample["assessment_count"]))

    return sample


def _scenario_values(base_value: float, sample_count: int) -> np.ndarray:
    magnitude = max(abs(base_value), 1.0)
    return np.linspace(max(0.0, base_value - magnitude), base_value + magnitude, sample_count)


def _balanced_grid(sample_count: int) -> tuple[int, int]:
    if sample_count <= 1:
        return 1, 1

    root = int(np.sqrt(sample_count))
    for rows in range(root, 0, -1):
        if sample_count % rows == 0:
            columns = sample_count // rows
            return rows, columns

    return 1, sample_count


def generate_scenarios(
    features: FeatureVector | dict[str, float] | pd.Series,
    hot_features: list[str] | None = None,
    sample_count: int = 100,
) -> dict[str, Any]:
    context = get_model_context()
    feature_map = _ensure_feature_map(features)
    selected_features = hot_features or DEFAULT_HOT_FEATURES
    selected_features = [name for name in selected_features if name in MODEL_FEATURES][:2]
    if not selected_features:
        selected_features = DEFAULT_HOT_FEATURES[:1]

    samples: list[dict[str, Any]] = []

    if len(selected_features) == 1:
        feature_name = selected_features[0]
        values = _scenario_values(feature_map[feature_name], sample_count)
        points = []
        for index, value in enumerate(values, start=1):
            sample_features = _apply_feature_shift(feature_map, feature_name, float(value))
            prediction = predict_from_vector(sample_features)
            samples.append(
                {
                    "sample_name": f"scenario_{index:02d}",
                    "source_hint": f"{feature_name} sweep",
                    "changed_features": {feature_name: float(value)},
                    "feature_vector": sample_features,
                    **prediction,
                }
            )
            points.append(
                {
                    "x": float(value),
                    "pass_probability": float(prediction["pass_probability"]),
                    "predicted_class": int(prediction["predicted_class"]),
                    "label": str(prediction["predicted_label"]),
                }
            )

        chart = {
            "kind": "line",
            "x_feature": feature_name,
            "points": points,
        }
    else:
        x_feature, y_feature = selected_features
        row_count, column_count = _balanced_grid(sample_count)
        x_values = _scenario_values(feature_map[x_feature], column_count)
        y_values = _scenario_values(feature_map[y_feature], row_count)
        z_values: list[list[float]] = []

        index = 1
        for y_value in y_values:
            row = []
            for x_value in x_values:
                sample_features = _apply_feature_shift(feature_map, x_feature, float(x_value))
                sample_features = _apply_feature_shift(sample_features, y_feature, float(y_value))
                prediction = predict_from_vector(sample_features)
                samples.append(
                    {
                        "sample_name": f"scenario_{index:02d}",
                        "source_hint": f"{x_feature} x {y_feature} grid",
                        "changed_features": {
                            x_feature: float(x_value),
                            y_feature: float(y_value),
                        },
                        "feature_vector": sample_features,
                        **prediction,
                    }
                )
                row.append(float(prediction["pass_probability"]))
                index += 1
            z_values.append(row)

        chart = {
            "kind": "heatmap",
            "x_feature": x_feature,
            "y_feature": y_feature,
            "x_values": [float(value) for value in x_values],
            "y_values": [float(value) for value in y_values],
            "z_values": z_values,
        }

    return {
        "hot_features": selected_features,
        "sample_count": len(samples),
        "samples": samples,
        "chart": chart,
    }


def explain_features(features: FeatureVector | dict[str, float] | pd.Series, top_k: int = 5) -> dict[str, Any]:
    feature_map = _ensure_feature_map(features)
    base_prediction = predict_from_vector(feature_map)
    context = get_model_context()
    items = []

    for feature_name in context.feature_order:
        current_value = float(feature_map[feature_name])
        if feature_name in {"has_prior_attempts", "num_of_prev_attempts", "assessment_count", "assessment_banked_count", "days_active"}:
            delta = 1.0
        elif feature_name.endswith("_encoded"):
            delta = 1.0
        else:
            delta = max(abs(current_value) * 0.1, 1.0)

        lower_sample = _apply_feature_shift(feature_map, feature_name, current_value - delta)
        upper_sample = _apply_feature_shift(feature_map, feature_name, current_value + delta)
        lower_prediction = predict_from_vector(lower_sample)
        upper_prediction = predict_from_vector(upper_sample)
        delta_probability = float(upper_prediction["pass_probability"] - lower_prediction["pass_probability"])
        direction = "up" if delta_probability >= 0 else "down"
        note = "Tăng feature này làm model nghiêng về Pass." if direction == "up" else "Giảm feature này làm model nghiêng về Pass."
        items.append(
            {
                "feature_name": feature_name,
                "current_value": current_value,
                "probe_value": float(current_value + delta),
                "prob_down": float(lower_prediction["pass_probability"]),
                "prob_up": float(upper_prediction["pass_probability"]),
                "delta_probability": delta_probability,
                "direction": direction,
                "note": note,
            }
        )

    items = sorted(items, key=lambda item: abs(item["delta_probability"]), reverse=True)[:top_k]
    return {
        "base_probability": float(base_prediction["pass_probability"]),
        "items": items,
    }
