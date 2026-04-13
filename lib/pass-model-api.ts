import { DEFAULT_SCENARIO_SAMPLE_COUNT, type FeatureName, type FeatureVector } from "@/lib/pass-model-schema"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_PASS_MODEL_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/$/, "")

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => "")
    throw new Error(errorText || `Request failed with status ${response.status}`)
  }

  return (await response.json()) as T
}

export type ModelMetadata = {
  model_name: string
  threshold: number
  feature_order: FeatureName[]
  feature_groups: Record<string, string[]>
  data_sources: Record<string, string>
  app_version: string
}

export type PredictionResponse = {
  model_name: string
  threshold: number
  pass_probability: number
  predicted_class: number
  predicted_label: "Pass" | "Fail"
  gap_to_threshold: number
  features: FeatureVector
}

export type BaselineResponse = {
  student_id: number | null
  source_hint: string
  feature_vector: FeatureVector
  pass_fail: number
  pass_probability: number
  predicted_class: number
  predicted_label: "Pass" | "Fail"
  gap_to_threshold: number
  raw_summary: Record<string, unknown>
}

export type ExplainItem = {
  feature_name: FeatureName
  current_value: number
  probe_value: number
  prob_down: number
  prob_up: number
  delta_probability: number
  direction: "up" | "down"
  note: string
}

export type ExplainResponse = {
  base_probability: number
  items: ExplainItem[]
}

export type ScenarioSample = {
  sample_name: string
  source_hint: string
  changed_features: Record<string, number>
  feature_vector: FeatureVector
  pass_probability: number
  predicted_class: number
  predicted_label: "Pass" | "Fail"
  gap_to_threshold: number
}

export type ScenarioChart =
  | {
      kind: "line"
      x_feature: FeatureName | null
      y_feature: null
      points: Array<{
        x: number
        pass_probability: number
        predicted_class: number
        label: string
      }>
    }
  | {
      kind: "heatmap"
      x_feature: FeatureName
      y_feature: FeatureName
      x_values: number[]
      y_values: number[]
      z_values: number[][]
    }

export type ScenarioResponse = {
  hot_features: FeatureName[]
  sample_count: number
  samples: ScenarioSample[]
  chart: ScenarioChart
}

export async function fetchMetadata() {
  return requestJson<ModelMetadata>("/metadata")
}

export async function fetchBaseline() {
  return requestJson<BaselineResponse>("/baseline")
}

export async function fetchAnchor(source: "baseline" | "pass-anchor" | "fail-anchor") {
  return requestJson<BaselineResponse>(`/baseline/${source}`)
}

export async function fetchPrediction(features: FeatureVector) {
  return requestJson<PredictionResponse>("/predict", {
    method: "POST",
    body: JSON.stringify({ features }),
  })
}

export async function fetchExplain(features: FeatureVector, topK = 5) {
  return requestJson<ExplainResponse>("/explain", {
    method: "POST",
    body: JSON.stringify({ features, top_k: topK }),
  })
}

export async function fetchScenario(
  features: FeatureVector,
  hotFeatures: FeatureName[],
  sampleCount = DEFAULT_SCENARIO_SAMPLE_COUNT,
) {
  return requestJson<ScenarioResponse>("/scenario/generate", {
    method: "POST",
    body: JSON.stringify({
      features,
      hot_features: hotFeatures,
      sample_count: sampleCount,
    }),
  })
}
