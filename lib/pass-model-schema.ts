export const DEFAULT_MODEL_NAME = "Stacking SVM + LR + RF"
export const DEFAULT_THRESHOLD = 0.278
export const DEFAULT_SCENARIO_SAMPLE_COUNT = 100

export const FEATURE_ORDER = [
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
] as const

export type FeatureName = (typeof FEATURE_ORDER)[number]
export type FeatureVector = Record<FeatureName, number>
export type FeatureGroupKey = "profile" | "assessment" | "vle"
export type ScenarioMode = "1d" | "2d" | "3d"

export type FeatureMeta = {
  label: string
  helper: string
  unit: string
  group: FeatureGroupKey
  min: number
  max: number
  step: number
  decimals: number
  derived?: boolean
  integer?: boolean
}

export type FeatureGroup = {
  key: FeatureGroupKey
  label: string
  description: string
  features: FeatureName[]
}

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    key: "profile",
    label: "Hồ sơ học tập",
    description: "Nền tảng cá nhân và lịch sử học lại.",
    features: ["num_of_prev_attempts", "has_prior_attempts", "studied_credits"],
  },
  {
    key: "assessment",
    label: "Kết quả đánh giá",
    description: "Các chỉ số tóm tắt từ điểm và bài nộp.",
    features: [
      "assessment_count",
      "assessment_mean_score",
      "assessment_std_score",
      "assessment_min_score",
      "assessment_max_score",
      "assessment_sum_score",
      "assessment_banked_count",
    ],
  },
  {
    key: "vle",
    label: "Tương tác online",
    description: "Hành vi học trên VLE và mức độ gắn kết.",
    features: [
      "total_clicks",
      "mean_clicks_per_day",
      "max_clicks_per_day",
      "min_clicks_per_day",
      "days_active",
      "weeks_of_engagement",
    ],
  },
]

export const FEATURE_META: Record<FeatureName, FeatureMeta> = {
  num_of_prev_attempts: {
    label: "Số lần học lại",
    helper: "Tổng số lần sinh viên đã đăng ký lại môn hoặc thử lại.",
    unit: "lần",
    group: "profile",
    min: 0,
    max: 10,
    step: 1,
    decimals: 0,
    integer: true,
  },
  has_prior_attempts: {
    label: "Đã từng học lại",
    helper: "Feature suy ra từ số lần học lại, model vẫn dùng nó như một tín hiệu riêng.",
    unit: "",
    group: "profile",
    min: 0,
    max: 1,
    step: 1,
    decimals: 0,
    derived: true,
    integer: true,
  },
  studied_credits: {
    label: "Tín chỉ đã học",
    helper: "Tổng số tín chỉ mà sinh viên đã tích lũy.",
    unit: "tín chỉ",
    group: "profile",
    min: 0,
    max: 360,
    step: 1,
    decimals: 0,
    integer: true,
  },
  assessment_count: {
    label: "Số bài đánh giá",
    helper: "Bao nhiêu bài test/nộp bài đã xuất hiện trong chuỗi dữ liệu.",
    unit: "bài",
    group: "assessment",
    min: 0,
    max: 30,
    step: 1,
    decimals: 0,
    integer: true,
  },
  assessment_mean_score: {
    label: "Điểm trung bình",
    helper: "Điểm trung bình của các bài đánh giá.",
    unit: "điểm",
    group: "assessment",
    min: 0,
    max: 100,
    step: 0.5,
    decimals: 2,
  },
  assessment_std_score: {
    label: "Độ lệch điểm",
    helper: "Mức độ dao động giữa các điểm đánh giá.",
    unit: "điểm",
    group: "assessment",
    min: 0,
    max: 45,
    step: 0.5,
    decimals: 2,
  },
  assessment_min_score: {
    label: "Điểm thấp nhất",
    helper: "Điểm nhỏ nhất trong các bài đánh giá.",
    unit: "điểm",
    group: "assessment",
    min: 0,
    max: 100,
    step: 0.5,
    decimals: 2,
  },
  assessment_max_score: {
    label: "Điểm cao nhất",
    helper: "Điểm lớn nhất trong các bài đánh giá.",
    unit: "điểm",
    group: "assessment",
    min: 0,
    max: 100,
    step: 0.5,
    decimals: 2,
  },
  assessment_sum_score: {
    label: "Tổng điểm",
    helper: "Tổng của các điểm đánh giá đã ghi nhận.",
    unit: "điểm",
    group: "assessment",
    min: 0,
    max: 3000,
    step: 1,
    decimals: 2,
  },
  assessment_banked_count: {
    label: "Số bài banked",
    helper: "Số bài được đánh dấu banked trong pipeline.",
    unit: "bài",
    group: "assessment",
    min: 0,
    max: 30,
    step: 1,
    decimals: 0,
    integer: true,
  },
  total_clicks: {
    label: "Tổng click",
    helper: "Tổng số lượt tương tác học online.",
    unit: "click",
    group: "vle",
    min: 0,
    max: 10000,
    step: 10,
    decimals: 0,
    integer: true,
  },
  mean_clicks_per_day: {
    label: "Click trung bình/ngày",
    helper: "Số lượt click trung bình trên một ngày hoạt động.",
    unit: "click/ngày",
    group: "vle",
    min: 0,
    max: 1000,
    step: 1,
    decimals: 2,
  },
  max_clicks_per_day: {
    label: "Click/ngày cao nhất",
    helper: "Ngày có mức tương tác cao nhất.",
    unit: "click/ngày",
    group: "vle",
    min: 0,
    max: 5000,
    step: 10,
    decimals: 2,
  },
  min_clicks_per_day: {
    label: "Click/ngày thấp nhất",
    helper: "Ngày có mức tương tác thấp nhất.",
    unit: "click/ngày",
    group: "vle",
    min: 0,
    max: 1000,
    step: 1,
    decimals: 2,
  },
  days_active: {
    label: "Số ngày hoạt động",
    helper: "Số ngày có tương tác trên VLE.",
    unit: "ngày",
    group: "vle",
    min: 1,
    max: 365,
    step: 1,
    decimals: 0,
    integer: true,
  },
  weeks_of_engagement: {
    label: "Số tuần gắn kết",
    helper: "Khoảng thời gian gắn kết tính theo tuần.",
    unit: "tuần",
    group: "vle",
    min: 0,
    max: 52,
    step: 0.25,
    decimals: 2,
  },
}

const INTEGER_FEATURES = new Set<FeatureName>([
  "num_of_prev_attempts",
  "has_prior_attempts",
  "studied_credits",
  "assessment_count",
  "assessment_banked_count",
  "total_clicks",
  "days_active",
])

const VI_NUMBER_FORMAT = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 })
const VI_INTEGER_FORMAT = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 })

export const DEFAULT_HOT_FEATURES: [FeatureName, FeatureName] = [
  "assessment_mean_score",
  "total_clicks",
]

export function featureRange(feature: FeatureName) {
  const meta = FEATURE_META[feature]
  return {
    min: meta.min,
    max: meta.max,
    step: meta.step,
  }
}

export function clampFeatureValue(feature: FeatureName, value: number) {
  const { min, max } = featureRange(feature)
  return Math.min(max, Math.max(min, value))
}

export function featureValueIsInteger(feature: FeatureName) {
  return INTEGER_FEATURES.has(feature)
}

export function formatFeatureValue(feature: FeatureName, value: number) {
  if (feature === "has_prior_attempts") {
    return value >= 1 ? "Có" : "Không"
  }

  const meta = FEATURE_META[feature]
  const formatter = meta.integer ? VI_INTEGER_FORMAT : VI_NUMBER_FORMAT
  const baseValue = formatter.format(value)

  return meta.unit ? `${baseValue} ${meta.unit}` : baseValue
}

export function formatProbability(value: number) {
  return `${(value * 100).toFixed(1)}%`
}

export function createEmptyFeatureVector(): FeatureVector {
  return FEATURE_ORDER.reduce((accumulator, feature) => {
    accumulator[feature] = 0
    return accumulator
  }, {} as FeatureVector)
}

export function normalizeFeatureVector(
  input: FeatureVector,
  changedFeature?: FeatureName,
): FeatureVector {
  const next = { ...input }

  for (const feature of FEATURE_ORDER) {
    const rawValue = Number(next[feature])
    next[feature] = Number.isFinite(rawValue) ? clampFeatureValue(feature, rawValue) : 0
    if (INTEGER_FEATURES.has(feature)) {
      next[feature] = Math.round(next[feature])
    }
  }

  next.num_of_prev_attempts = Math.round(next.num_of_prev_attempts)
  next.has_prior_attempts = next.num_of_prev_attempts > 0 ? 1 : 0
  if (changedFeature === "has_prior_attempts") {
    next.num_of_prev_attempts = next.has_prior_attempts > 0 ? Math.max(next.num_of_prev_attempts, 1) : 0
  }

  next.assessment_count = Math.max(0, Math.round(next.assessment_count))
  next.assessment_banked_count = Math.max(
    0,
    Math.min(Math.round(next.assessment_banked_count), next.assessment_count),
  )

  if (changedFeature === "assessment_sum_score") {
    next.assessment_mean_score = next.assessment_count > 0
      ? next.assessment_sum_score / next.assessment_count
      : next.assessment_mean_score
  } else if (changedFeature === "assessment_mean_score" || changedFeature === "assessment_count") {
    next.assessment_sum_score = next.assessment_mean_score * Math.max(next.assessment_count, 1)
  }

  next.assessment_min_score = clampFeatureValue("assessment_min_score", next.assessment_min_score)
  next.assessment_max_score = clampFeatureValue("assessment_max_score", next.assessment_max_score)
  next.assessment_mean_score = clampFeatureValue("assessment_mean_score", next.assessment_mean_score)
  if (next.assessment_min_score > next.assessment_max_score) {
    const lower = Math.min(next.assessment_min_score, next.assessment_max_score)
    const upper = Math.max(next.assessment_min_score, next.assessment_max_score)
    next.assessment_min_score = lower
    next.assessment_max_score = upper
  }
  next.assessment_mean_score = Math.min(
    Math.max(next.assessment_mean_score, next.assessment_min_score),
    next.assessment_max_score,
  )
  next.assessment_sum_score = clampFeatureValue("assessment_sum_score", next.assessment_sum_score)

  next.total_clicks = Math.max(0, Math.round(next.total_clicks))
  next.days_active = Math.max(1, Math.round(next.days_active))
  if (changedFeature === "mean_clicks_per_day") {
    next.total_clicks = Math.round(next.mean_clicks_per_day * next.days_active)
  } else if (changedFeature === "total_clicks" || changedFeature === "days_active") {
    next.mean_clicks_per_day = next.days_active > 0 ? next.total_clicks / next.days_active : next.mean_clicks_per_day
  }

  next.mean_clicks_per_day = clampFeatureValue("mean_clicks_per_day", next.mean_clicks_per_day)
  next.max_clicks_per_day = clampFeatureValue("max_clicks_per_day", next.max_clicks_per_day)
  next.min_clicks_per_day = clampFeatureValue("min_clicks_per_day", next.min_clicks_per_day)
  if (next.min_clicks_per_day > next.max_clicks_per_day) {
    if (changedFeature === "min_clicks_per_day") {
      next.max_clicks_per_day = next.min_clicks_per_day
    } else {
      next.min_clicks_per_day = next.max_clicks_per_day
    }
  }
  next.max_clicks_per_day = Math.max(
    next.max_clicks_per_day,
    next.mean_clicks_per_day,
    next.min_clicks_per_day,
  )
  next.min_clicks_per_day = Math.min(
    next.min_clicks_per_day,
    next.mean_clicks_per_day,
    next.max_clicks_per_day,
  )

  if (changedFeature === "days_active") {
    next.weeks_of_engagement = next.days_active / 7
  }
  next.weeks_of_engagement = clampFeatureValue("weeks_of_engagement", next.weeks_of_engagement)

  return next
}

export function coerceFeatureVector(
  source: Partial<Record<FeatureName, number>> | null | undefined,
  fallback: FeatureVector,
): FeatureVector {
  if (!source) {
    return normalizeFeatureVector(fallback)
  }

  const next = { ...fallback }
  for (const feature of FEATURE_ORDER) {
    const rawValue = source[feature]
    if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
      next[feature] = rawValue
    }
  }

  return normalizeFeatureVector(next)
}

export function featureOptionGroups(excluded?: FeatureName) {
  return FEATURE_GROUPS.map((group) => ({
    ...group,
    features: group.features.filter((feature) => feature !== excluded),
  })).filter((group) => group.features.length > 0)
}

export function probabilityTone(value: number, threshold: number) {
  const distance = Math.min(1, Math.abs(value - threshold) * 3)
  const base = value >= threshold ? "var(--primary)" : "var(--warning)"
  const intensity = 18 + Math.round(distance * 60)
  return `color-mix(in oklch, ${base} ${intensity}%, var(--background))`
}

export function confidenceNote(value: number, threshold: number) {
  const gap = value - threshold

  if (Math.abs(gap) < 0.03) {
    return "Xác suất đang rất sát ngưỡng, chỉ cần đổi nhẹ một vài feature là kết quả có thể đảo chiều."
  }

  if (gap > 0.12) {
    return "Dữ liệu đang nghiêng rõ về Pass, model có biên an toàn khá rộng so với ngưỡng."
  }

  if (gap > 0) {
    return "Model đang nghiêng về Pass nhưng vẫn còn đủ gần ngưỡng để thay đổi nếu feature quan trọng dịch nhẹ xuống."
  }

  if (gap < -0.12) {
    return "Dữ liệu đang nghiêng rõ về Fail, muốn đảo chiều cần cải thiện nhiều feature cốt lõi cùng lúc."
  }

  return "Model đang nghiêng về Fail nhưng khoảng cách chưa quá xa ngưỡng, nên vẫn còn các điểm có thể cải thiện."
}
