from __future__ import annotations

from functools import lru_cache
from typing import Any

import pandas as pd
from sklearn.preprocessing import LabelEncoder

from config import DATA_DIR, MODEL_PATH, PROJECT_DIR
from constants import FEATURE_GROUPS, MODEL_FEATURES
from services.model_service import get_model_context


RAW_TABLES = {
    "student_info": "studentInfo.csv",
    "student_assessment": "studentAssessment.csv",
    "student_vle": "studentVle.csv",
}


@lru_cache(maxsize=1)
def load_raw_tables() -> dict[str, pd.DataFrame]:
    missing = [name for name, filename in RAW_TABLES.items() if not (DATA_DIR / filename).exists()]
    if missing:
        raise FileNotFoundError(
            f"Missing required dataset files in {DATA_DIR}: {', '.join(missing)}"
        )

    return {
        key: pd.read_csv(DATA_DIR / filename)
        for key, filename in RAW_TABLES.items()
    }


@lru_cache(maxsize=1)
def build_feature_frame() -> pd.DataFrame:
    tables = load_raw_tables()
    info = tables["student_info"].copy()
    assess = tables["student_assessment"].copy()
    vle = tables["student_vle"].copy()

    info["pass_fail"] = info["final_result"].apply(lambda value: 1 if value in ["Distinction", "Pass"] else 0)

    assess["score"] = assess["score"].fillna(0)
    assess_features = assess.groupby("id_student").agg(
        {
            "score": ["count", "mean", "std", "min", "max", "sum"],
            "is_banked": "sum",
        }
    ).reset_index()
    assess_features.columns = [
        "id_student",
        "assessment_count",
        "assessment_mean_score",
        "assessment_std_score",
        "assessment_min_score",
        "assessment_max_score",
        "assessment_sum_score",
        "assessment_banked_count",
    ]
    assess_features["assessment_std_score"] = assess_features["assessment_std_score"].fillna(0)

    vle["date"] = pd.to_numeric(vle["date"], errors="coerce")
    vle_features = vle.groupby("id_student").agg(
        {
            "sum_click": ["sum", "mean", "max", "min"],
            "date": "count",
        }
    ).reset_index()
    vle_features.columns = [
        "id_student",
        "total_clicks",
        "mean_clicks_per_day",
        "max_clicks_per_day",
        "min_clicks_per_day",
        "days_active",
    ]
    vle_date_range = vle.groupby("id_student")["date"].agg(["min", "max"]).reset_index()
    vle_date_range["weeks_of_engagement"] = (vle_date_range["max"] - vle_date_range["min"]) / 7
    vle_features = vle_features.merge(
        vle_date_range[["id_student", "weeks_of_engagement"]], on="id_student", how="left"
    )
    vle_features["weeks_of_engagement"] = vle_features["weeks_of_engagement"].fillna(0)

    info_features = info.copy()
    info_features["imd_band"] = info_features["imd_band"].fillna("Unknown")
    for column in ["gender", "region", "highest_education", "imd_band", "age_band", "disability"]:
        encoder = LabelEncoder()
        info_features[f"{column}_encoded"] = encoder.fit_transform(info_features[column].astype(str))

    info_features["has_prior_attempts"] = (info_features["num_of_prev_attempts"] > 0).astype(int)
    info_features["studied_credits"] = info_features["studied_credits"].astype(int)

    frame = info_features[
        [
            "id_student",
            "pass_fail",
            "gender_encoded",
            "region_encoded",
            "highest_education_encoded",
            "imd_band_encoded",
            "age_band_encoded",
            "disability_encoded",
            "num_of_prev_attempts",
            "has_prior_attempts",
            "studied_credits",
        ]
    ].copy()
    frame = frame.merge(assess_features, on="id_student", how="left")
    frame = frame.merge(vle_features, on="id_student", how="left")
    return frame.fillna(0)


def _nearest_row(frame: pd.DataFrame, target: pd.Series, feature_order: list[str]) -> pd.Series:
    diff = frame[feature_order].sub(target[feature_order], axis=1).abs().sum(axis=1)
    return frame.loc[diff.idxmin()]


@lru_cache(maxsize=1)
def get_baseline_bundle() -> dict[str, Any]:
    context = get_model_context()
    frame = build_feature_frame()
    feature_order = context.feature_order

    overall_median = frame[feature_order].median()
    baseline_row = _nearest_row(frame, overall_median, feature_order)

    pass_frame = frame[frame["pass_fail"] == 1]
    fail_frame = frame[frame["pass_fail"] == 0]
    pass_row = _nearest_row(pass_frame, pass_frame[feature_order].median(), feature_order)
    fail_row = _nearest_row(fail_frame, fail_frame[feature_order].median(), feature_order)

    baseline_prediction = context.model.predict_proba(
        pd.DataFrame([baseline_row[feature_order].to_dict()], columns=feature_order)
    )[0, 1]
    pass_prediction = context.model.predict_proba(
        pd.DataFrame([pass_row[feature_order].to_dict()], columns=feature_order)
    )[0, 1]
    fail_prediction = context.model.predict_proba(
        pd.DataFrame([fail_row[feature_order].to_dict()], columns=feature_order)
    )[0, 1]

    return {
        "baseline": baseline_row,
        "pass_anchor": pass_row,
        "fail_anchor": fail_row,
        "baseline_probability": float(baseline_prediction),
        "pass_probability": float(pass_prediction),
        "fail_probability": float(fail_prediction),
    }


def row_to_feature_vector(row: pd.Series, feature_order: list[str] | None = None) -> dict[str, float]:
    context = get_model_context()
    order = feature_order or context.feature_order
    return {name: float(row[name]) for name in order}


def build_metadata_payload() -> dict[str, Any]:
    context = get_model_context()
    return {
        "model_name": context.model_name,
        "threshold": context.threshold,
        "feature_order": context.feature_order,
        "feature_groups": FEATURE_GROUPS,
        "data_sources": {
            "model": str(MODEL_PATH),
            "project_dir": str(PROJECT_DIR),
            "data_dir": str(DATA_DIR),
        },
    }
