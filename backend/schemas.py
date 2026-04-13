from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

from constants import MODEL_FEATURES


class FeatureVector(BaseModel):
    num_of_prev_attempts: float = Field(..., ge=0)
    has_prior_attempts: int = Field(..., ge=0, le=1)
    studied_credits: float = Field(..., ge=0)
    assessment_count: float = Field(..., ge=0)
    assessment_mean_score: float = Field(..., ge=0)
    assessment_std_score: float = Field(..., ge=0)
    assessment_min_score: float = Field(..., ge=0)
    assessment_max_score: float = Field(..., ge=0)
    assessment_sum_score: float = Field(..., ge=0)
    assessment_banked_count: float = Field(..., ge=0)
    total_clicks: float = Field(..., ge=0)
    mean_clicks_per_day: float = Field(..., ge=0)
    max_clicks_per_day: float = Field(..., ge=0)
    min_clicks_per_day: float = Field(..., ge=0)
    days_active: float = Field(..., ge=0)
    weeks_of_engagement: float = Field(..., ge=0)

    class Config:
        extra = "forbid"

    def as_ordered_list(self) -> list[float]:
        return [float(getattr(self, name)) for name in MODEL_FEATURES]


class PredictionRequest(BaseModel):
    features: FeatureVector

    class Config:
        extra = "forbid"


class PredictionResponse(BaseModel):
    model_name: str
    threshold: float
    pass_probability: float
    predicted_class: int
    predicted_label: Literal["Pass", "Fail"]
    gap_to_threshold: float
    features: FeatureVector


class ModelMetadataResponse(BaseModel):
    model_name: str
    threshold: float
    feature_order: list[str]
    feature_groups: dict[str, list[str]]
    data_sources: dict[str, str]
    app_version: str


class BaselineResponse(BaseModel):
    student_id: int | None = None
    source_hint: str
    feature_vector: FeatureVector
    pass_fail: int
    pass_probability: float
    predicted_class: int
    predicted_label: Literal["Pass", "Fail"]
    gap_to_threshold: float
    raw_summary: dict[str, Any]


class ScenarioRequest(BaseModel):
    features: FeatureVector | None = None
    hot_features: list[str] = Field(default_factory=list, min_length=1, max_length=2)
    sample_count: int = Field(default=100, ge=5, le=100)

    class Config:
        extra = "forbid"


class ScenarioSample(BaseModel):
    sample_name: str
    source_hint: str
    changed_features: dict[str, float]
    feature_vector: FeatureVector
    pass_probability: float
    predicted_class: int
    predicted_label: Literal["Pass", "Fail"]
    gap_to_threshold: float


class ScenarioChart(BaseModel):
    kind: Literal["line", "heatmap"]
    x_feature: str | None = None
    y_feature: str | None = None
    points: list[dict[str, float | int | str]] | None = None
    x_values: list[float] | None = None
    y_values: list[float] | None = None
    z_values: list[list[float]] | None = None


class ScenarioResponse(BaseModel):
    hot_features: list[str]
    sample_count: int
    samples: list[ScenarioSample]
    chart: ScenarioChart


class ExplainRequest(BaseModel):
    features: FeatureVector | None = None
    top_k: int = Field(default=5, ge=3, le=10)

    class Config:
        extra = "forbid"


class ExplainItem(BaseModel):
    feature_name: str
    current_value: float
    probe_value: float
    prob_down: float
    prob_up: float
    delta_probability: float
    direction: Literal["up", "down"]
    note: str


class ExplainResponse(BaseModel):
    base_probability: float
    items: list[ExplainItem]
