DEFAULT_MODEL_NAME = "Stacking SVM + LR + RF"
DEFAULT_THRESHOLD = 0.278

MODEL_FEATURES = [
    "num_of_prev_attempts",
    "has_prior_attempts",
    "studied_credits",
    "assessment_count",
    "assessment_mean_score",
    "assessment_std_score",
    "assessment_min_score",
    "assessment_max_score",
    "assessment_sum_score",
    "assessment_banked_count",
    "total_clicks",
    "mean_clicks_per_day",
    "max_clicks_per_day",
    "min_clicks_per_day",
    "days_active",
    "weeks_of_engagement",
]

DEFAULT_HOT_FEATURES = ["assessment_mean_score", "total_clicks"]
FEATURE_GROUPS = {
    "profile": ["num_of_prev_attempts", "has_prior_attempts", "studied_credits"],
    "assessment": [
        "assessment_count",
        "assessment_mean_score",
        "assessment_std_score",
        "assessment_min_score",
        "assessment_max_score",
        "assessment_sum_score",
        "assessment_banked_count",
    ],
    "vle": [
        "total_clicks",
        "mean_clicks_per_day",
        "max_clicks_per_day",
        "min_clicks_per_day",
        "days_active",
        "weeks_of_engagement",
    ],
}
