from __future__ import annotations

from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from config import APP_NAME, APP_VERSION, CORS_ORIGINS, SCENARIO_SAMPLE_COUNT
from constants import DEFAULT_HOT_FEATURES
from schemas import (
    BaselineResponse,
    ExplainRequest,
    ExplainResponse,
    FeatureVector,
    ModelMetadataResponse,
    PredictionRequest,
    PredictionResponse,
    ScenarioRequest,
    ScenarioResponse,
)
from services.data_service import build_feature_frame, build_metadata_payload, get_baseline_bundle, row_to_feature_vector
from services.model_service import get_model_context, predict_from_vector
from services.scenario_service import explain_features, generate_scenarios

app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description="FastAPI backend for the student pass/fail stacking model.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _feature_vector_from_row(row: Any) -> FeatureVector:
    return FeatureVector(**row_to_feature_vector(row))


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": APP_NAME, "version": APP_VERSION}


@app.get("/metadata", response_model=ModelMetadataResponse)
def metadata() -> ModelMetadataResponse:
    payload = build_metadata_payload()
    return ModelMetadataResponse(
        model_name=payload["model_name"],
        threshold=payload["threshold"],
        feature_order=payload["feature_order"],
        feature_groups=payload["feature_groups"],
        data_sources=payload["data_sources"],
        app_version=APP_VERSION,
    )


@app.get("/baseline", response_model=BaselineResponse)
def baseline() -> BaselineResponse:
    bundle = get_baseline_bundle()
    baseline_row = bundle["baseline"]
    context = get_model_context()
    feature_vector = _feature_vector_from_row(baseline_row)
    prediction = predict_from_vector(feature_vector.dict())
    return BaselineResponse(
        student_id=int(baseline_row["id_student"]),
        source_hint="nearest_to_global_median",
        feature_vector=feature_vector,
        pass_fail=int(baseline_row["pass_fail"]),
        pass_probability=float(prediction["pass_probability"]),
        predicted_class=int(prediction["predicted_class"]),
        predicted_label=str(prediction["predicted_label"]),
        gap_to_threshold=float(prediction["gap_to_threshold"]),
        raw_summary={
            "model_name": context.model_name,
            "threshold": context.threshold,
            "baseline_probability": bundle["baseline_probability"],
            "pass_anchor_probability": bundle["pass_probability"],
            "fail_anchor_probability": bundle["fail_probability"],
        },
    )


@app.get("/baseline/pass-anchor", response_model=BaselineResponse)
def pass_anchor() -> BaselineResponse:
    bundle = get_baseline_bundle()
    row = bundle["pass_anchor"]
    feature_vector = _feature_vector_from_row(row)
    prediction = predict_from_vector(feature_vector.dict())
    return BaselineResponse(
        student_id=int(row["id_student"]),
        source_hint="pass_anchor",
        feature_vector=feature_vector,
        pass_fail=int(row["pass_fail"]),
        pass_probability=float(prediction["pass_probability"]),
        predicted_class=int(prediction["predicted_class"]),
        predicted_label=str(prediction["predicted_label"]),
        gap_to_threshold=float(prediction["gap_to_threshold"]),
        raw_summary={"note": "Real sample near pass-class median."},
    )


@app.get("/baseline/fail-anchor", response_model=BaselineResponse)
def fail_anchor() -> BaselineResponse:
    bundle = get_baseline_bundle()
    row = bundle["fail_anchor"]
    feature_vector = _feature_vector_from_row(row)
    prediction = predict_from_vector(feature_vector.dict())
    return BaselineResponse(
        student_id=int(row["id_student"]),
        source_hint="fail_anchor",
        feature_vector=feature_vector,
        pass_fail=int(row["pass_fail"]),
        pass_probability=float(prediction["pass_probability"]),
        predicted_class=int(prediction["predicted_class"]),
        predicted_label=str(prediction["predicted_label"]),
        gap_to_threshold=float(prediction["gap_to_threshold"]),
        raw_summary={"note": "Real sample near fail-class median."},
    )


@app.get("/students/{student_id}/feature-vector", response_model=BaselineResponse)
def student_feature_vector(student_id: int) -> BaselineResponse:
    frame = build_feature_frame()
    matches = frame[frame["id_student"] == student_id]
    if matches.empty:
        raise HTTPException(status_code=404, detail=f"Student {student_id} not found in dataset")

    row = matches.iloc[0]
    feature_vector = _feature_vector_from_row(row)
    prediction = predict_from_vector(feature_vector.dict())
    return BaselineResponse(
        student_id=student_id,
        source_hint="student_lookup",
        feature_vector=feature_vector,
        pass_fail=int(row["pass_fail"]),
        pass_probability=float(prediction["pass_probability"]),
        predicted_class=int(prediction["predicted_class"]),
        predicted_label=str(prediction["predicted_label"]),
        gap_to_threshold=float(prediction["gap_to_threshold"]),
        raw_summary={
            "dataset_rows": int(matches.shape[0]),
        },
    )


@app.post("/predict", response_model=PredictionResponse)
def predict(payload: PredictionRequest) -> PredictionResponse:
    context = get_model_context()
    prediction = predict_from_vector(payload.features.dict())
    return PredictionResponse(
        model_name=str(prediction["model_name"]),
        threshold=float(prediction["threshold"]),
        pass_probability=float(prediction["pass_probability"]),
        predicted_class=int(prediction["predicted_class"]),
        predicted_label=str(prediction["predicted_label"]),
        gap_to_threshold=float(prediction["gap_to_threshold"]),
        features=payload.features,
    )


@app.post("/scenario/generate", response_model=ScenarioResponse)
def scenario_generate(payload: ScenarioRequest) -> ScenarioResponse:
    bundle = get_baseline_bundle()
    baseline_row = bundle["baseline"]
    feature_source = payload.features or _feature_vector_from_row(baseline_row)
    result = generate_scenarios(
        features=feature_source,
        hot_features=payload.hot_features or DEFAULT_HOT_FEATURES,
        sample_count=payload.sample_count or SCENARIO_SAMPLE_COUNT,
    )
    return ScenarioResponse(**result)


@app.post("/explain", response_model=ExplainResponse)
def explain(payload: ExplainRequest) -> ExplainResponse:
    bundle = get_baseline_bundle()
    feature_source = payload.features or _feature_vector_from_row(bundle["baseline"])
    result = explain_features(feature_source, top_k=payload.top_k)
    return ExplainResponse(**result)


@app.get("/")
def root() -> dict[str, Any]:
    return {
        "service": APP_NAME,
        "version": APP_VERSION,
        "message": "Student pass/fail backend is running.",
        "endpoints": [
            "/health",
            "/metadata",
            "/baseline",
            "/baseline/pass-anchor",
            "/baseline/fail-anchor",
            "/students/{student_id}/feature-vector",
            "/predict",
            "/scenario/generate",
            "/explain",
        ],
    }
