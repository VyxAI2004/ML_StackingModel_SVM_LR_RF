"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useTheme } from "next-themes"
import {
  AlertCircle,
  Gauge,
  Grid2x2,
  Loader2,
  ChevronDown,
  MoonStar,
  PlayCircle,
  RotateCcw,
  Sparkles,
  SunMedium,
  TrendingDown,
  TrendingUp,
  WandSparkles,
  LineChart as LineChartIcon,
  Pointer,
  PointerIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent as ChartTooltipContentPrimitive,
  type ChartConfig,
} from "@/components/ui/chart"
import { StyleSwitcher } from "@/components/ui/style-switcher"
import { ProbabilitySurface3D } from "@/components/pass-model/probability-surface-3d"
import { cn } from "@/lib/utils"
import {
  DEFAULT_HOT_FEATURES,
  DEFAULT_MODEL_NAME,
  DEFAULT_SCENARIO_SAMPLE_COUNT,
  DEFAULT_THRESHOLD,
  FEATURE_GROUPS,
  FEATURE_META,
  FEATURE_ORDER,
  type FeatureGroupKey,
  type FeatureName,
  type FeatureVector,
  type ScenarioMode,
  clampFeatureValue,
  confidenceNote,
  formatFeatureValue,
  formatProbability,
  normalizeFeatureVector,
  probabilityTone,
} from "@/lib/pass-model-schema"
import {
  fetchAnchor,
  fetchBaseline,
  fetchExplain,
  fetchMetadata,
  fetchPrediction,
  fetchScenario,
  type ExplainResponse,
  type ModelMetadata,
  type PredictionResponse,
  type ScenarioResponse,
  type ScenarioSample,
} from "@/lib/pass-model-api"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { toast } from "sonner"

type SampleSource = "baseline" | "pass-anchor" | "fail-anchor"

type Snapshot = {
  features: FeatureVector
  prediction: PredictionResponse
  explain: ExplainResponse | null
  studentId: number | null
  sourceHint: string
  sourceKey: SampleSource
}

const scenarioChartConfig = {
  probability: {
    label: "Xác suất Pass",
    theme: {
      light: "hsl(var(--primary))",
      dark: "hsl(var(--primary))",
    },
  },
} satisfies ChartConfig

const sourceButtonMeta: Array<{
  key: SampleSource
  title: string
  description: string
}> = [
  {
    key: "baseline",
    title: "Mốc trung vị",
    description: "Mẫu baseline từ dataset",
  },
  {
    key: "pass-anchor",
    title: "Mẫu nghiêng Pass",
    description: "Mẫu gần phân phối Pass",
  },
  {
    key: "fail-anchor",
    title: "Mẫu nghiêng Fail",
    description: "Mẫu gần phân phối Fail",
  },
]

function getSourceLabel(sourceKey: SampleSource) {
  return sourceButtonMeta.find((item) => item.key === sourceKey)?.title ?? sourceKey
}

function getFallbackFeature(excluded: FeatureName) {
  return FEATURE_ORDER.find((feature) => feature !== excluded) ?? excluded
}

function formatProbabilityPoints(value: number) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : ""
  return `${sign}${(Math.abs(value) * 100).toFixed(1)} điểm %`
}

function featureValueForInput(feature: FeatureName, value: number) {
  if (Number.isFinite(value)) {
    return value
  }

  return FEATURE_META[feature].min
}

function setFeatureValue(
  current: FeatureVector,
  feature: FeatureName,
  value: number,
) {
  return normalizeFeatureVector({ ...current, [feature]: value }, feature)
}

function getMetricTone(isPositive: boolean) {
  return isPositive ? "text-primary" : "text-destructive"
}

function buildScenarioCacheKey(
  mode: ScenarioMode,
  hotFeatures: FeatureName[],
  anchor: FeatureVector,
) {
  const featureKey = hotFeatures.join("|")
  const anchorKey = FEATURE_ORDER.map((feature) => `${feature}:${anchor[feature]}`).join("|")

  return `${mode}::${featureKey}::${anchorKey}`
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const currentTheme = mounted ? theme ?? "dark" : "dark"

  return (
    <div className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-border/70 bg-card/80 p-1 shadow-sm">
      <Button
        type="button"
        size="sm"
        variant={currentTheme === "light" ? "default" : "outline"}
        className="h-9 px-3"
        aria-pressed={currentTheme === "light"}
        onClick={() => setTheme("light")}
      >
        <SunMedium className="size-4" />
      </Button>
      <Button
        type="button"
        size="sm"
        variant={currentTheme === "dark" ? "default" : "outline"}
        className="h-9 px-3"
        aria-pressed={currentTheme === "dark"}
        onClick={() => setTheme("dark")}
      >
        <MoonStar className="size-4" />
      </Button>
    </div>
  )
}

function MiniStatCard({
  label,
  value,
  hint,
  className,
}: {
  label: string
  value: string
  hint: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/70 bg-background/70 p-4 shadow-sm",
        className,
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{hint}</p>
    </div>
  )
}

function FeatureField({
  feature,
  value,
  onChange,
}: {
  feature: FeatureName
  value: number
  onChange: (feature: FeatureName, value: number) => void
}) {
  const meta = FEATURE_META[feature]
  const range = {
    min: meta.min,
    max: meta.max,
    step: meta.step,
  }
  const currentValue = featureValueForInput(feature, value)

  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 p-3 shadow-sm transition-colors hover:border-border">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <Label htmlFor={`feature-${feature}`} className="text-sm font-medium">
            {meta.label}
          </Label>
          <p className="text-xs leading-5 text-muted-foreground">{meta.helper}</p>
        </div>
        <Badge variant={meta.derived ? "secondary" : "outline"} className="shrink-0">
          {formatFeatureValue(feature, currentValue)}
        </Badge>
      </div>
      <Input
        id={`feature-${feature}`}
        type="number"
        inputMode="decimal"
        min={range.min}
        max={range.max}
        step={range.step}
        value={currentValue}
        readOnly={meta.derived}
        onChange={(event) => {
          if (meta.derived) {
            return
          }

          const nextValue = event.currentTarget.valueAsNumber
          if (!Number.isFinite(nextValue)) {
            return
          }

          onChange(feature, clampFeatureValue(feature, nextValue))
        }}
        className={cn(
          "mt-3 h-10",
          meta.derived ? "bg-muted/50 text-muted-foreground" : "",
        )}
      />
    </div>
  )
}

function FeatureGroupSection({
  groupKey,
  valueMap,
  onChange,
}: {
  groupKey: FeatureGroupKey
  valueMap: FeatureVector
  onChange: (feature: FeatureName, value: number) => void
}) {
  const group = FEATURE_GROUPS.find((item) => item.key === groupKey)

  if (!group) {
    return null
  }

  return (
    <Collapsible defaultOpen>
      <section className="overflow-hidden rounded-3xl border border-border/70 bg-background/60 shadow-sm">
        <CollapsibleTrigger className="group flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/30">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">{group.label}</h3>
            <p className="text-xs leading-5 text-muted-foreground">{group.description}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{group.features.length} features</Badge>
            <ChevronDown className="size-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="px-4 pb-4">
          <div className="grid gap-3 md:grid-cols-2">
            {group.features.map((feature) => (
              <FeatureField
                key={feature}
                feature={feature}
                value={valueMap[feature]}
                onChange={onChange}
              />
            ))}
          </div>
        </CollapsibleContent>
      </section>
    </Collapsible>
  )
}

function ProbabilityGauge({
  probability,
  threshold,
  label,
}: {
  probability: number
  threshold: number
  label: string
}) {
  const percent = Math.max(0, Math.min(100, probability * 100))
  const tone = probabilityTone(probability, threshold)
  const arc = `${percent * 3.6}deg`

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="relative flex aspect-square w-full max-w-[280px] items-center justify-center rounded-full border border-border/70 p-4 shadow-xl"
        style={{ background: `conic-gradient(${tone} 0deg ${arc}, color-mix(in oklch, var(--muted) 85%, var(--background)) ${arc} 360deg)` }}
      >
        <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-border/70 bg-background/90 text-center shadow-inner">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-muted-foreground">
            Xác suất Pass
          </p>
          <p className="mt-3 text-5xl font-semibold tracking-tight text-foreground">
            {percent.toFixed(1)}%
          </p>
          <Badge variant={label === "Pass" ? "default" : "destructive"} className="mt-3">
            {label}
          </Badge>
          <p className="mt-3 text-xs text-muted-foreground">
            Ngưỡng quyết định {formatProbability(threshold)}
          </p>
        </div>
      </div>
      <div className="w-full max-w-[280px] space-y-2">
        <Progress value={percent} />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>0%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  )
}

function FeatureSelect({
  value,
  onChange,
  exclude,
  label,
}: {
  value: FeatureName
  onChange: (feature: FeatureName) => void
  exclude?: FeatureName
  label: string
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select value={value} onValueChange={(nextValue) => onChange(nextValue as FeatureName)}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Chọn feature" />
        </SelectTrigger>
        <SelectContent>
          {FEATURE_GROUPS.map((group) => {
            const options = group.features.filter((feature) => feature !== exclude)
            if (options.length === 0) {
              return null
            }

            return (
              <SelectGroup key={group.key}>
                <SelectLabel>{group.label}</SelectLabel>
                {options.map((feature) => (
                  <SelectItem key={feature} value={feature}>
                    {FEATURE_META[feature].label}
                  </SelectItem>
                ))}
              </SelectGroup>
            )
          })}
        </SelectContent>
      </Select>
    </div>
  )
}

function FeatureSliderControl({
  feature,
  value,
  onChange,
}: {
  feature: FeatureName
  value: number
  onChange: (feature: FeatureName, value: number) => void
}) {
  const meta = FEATURE_META[feature]
  const range = {
    min: meta.min,
    max: meta.max,
    step: meta.step,
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/70 bg-card/70 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-foreground">{meta.label}</p>
            {meta.derived ? <Badge variant="secondary">Tự suy ra</Badge> : null}
          </div>
          <p className="text-xs leading-5 text-muted-foreground">{meta.helper}</p>
        </div>
        <Badge variant="outline">{formatFeatureValue(feature, value)}</Badge>
      </div>
      <Slider
        value={[value]}
        min={range.min}
        max={range.max}
        step={range.step}
        onValueChange={(nextValues) => {
          const nextValue = nextValues[0]
          if (typeof nextValue === "number") {
            onChange(feature, clampFeatureValue(feature, nextValue))
          }
        }}
      />
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{formatFeatureValue(feature, range.min)}</span>
        <span>{formatFeatureValue(feature, range.max)}</span>
      </div>
    </div>
  )
}

function ExplainItemCard({
  item,
  maxDelta,
}: {
  item: ExplainResponse["items"][number]
  maxDelta: number
}) {
  const isPositive = item.direction === "up"
  const strength = Math.min(100, Math.max(10, (Math.abs(item.delta_probability) / maxDelta) * 100))

  return (
    <div className="rounded-2xl border border-border/70 bg-background/70 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {isPositive ? (
              <TrendingUp className="size-4 text-primary" />
            ) : (
              <TrendingDown className="size-4 text-warning" />
            )}
            <p className="text-sm font-medium text-foreground">
              {FEATURE_META[item.feature_name].label}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Hiện tại: {formatFeatureValue(item.feature_name, item.current_value)} ·
            Probe: {formatFeatureValue(item.feature_name, item.probe_value)}
          </p>
        </div>
        <Badge variant={isPositive ? "default" : "secondary"}>
          {formatProbabilityPoints(item.delta_probability)}
        </Badge>
      </div>
      <div className="mt-3 space-y-2">
        <Progress value={strength} />
        <p className="text-sm leading-6 text-muted-foreground">{item.note}</p>
      </div>
    </div>
  )
}

function scenarioHint(sample: ScenarioSample) {
  const changedEntries = Object.entries(sample.changed_features) as Array<[FeatureName, number]>
  if (changedEntries.length === 1) {
    return `Quét ${FEATURE_META[changedEntries[0][0]].label.toLowerCase()}`
  }

  if (changedEntries.length >= 2) {
    return `Lưới ${FEATURE_META[changedEntries[0][0]].label} × ${FEATURE_META[changedEntries[1][0]].label}`
  }

  return sample.source_hint
}

function scenarioChangeSummary(sample: ScenarioSample) {
  const changedEntries = Object.entries(sample.changed_features) as Array<[FeatureName, number]>
  if (changedEntries.length === 0) {
    return sample.source_hint
  }

  return changedEntries
    .map(([feature, value]) => `${FEATURE_META[feature].label}: ${formatFeatureValue(feature, value)}`)
    .join(" · ")
}

function ScenarioLoadingCard({
  title,
  description,
  bodyHeight,
}: {
  title: string
  description: string
  bodyHeight: string
}) {
  return (
    <Card className="border-border/70 bg-background/70 shadow-sm">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant="secondary" className="gap-1">
            <Loader2 className="size-3.5 animate-spin" />
            Đang tải
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 rounded-3xl border border-border/70 bg-muted/20 p-4">
          <div className="h-5 w-1/2 rounded-full bg-muted/60" />
          <div className={cn("rounded-3xl bg-muted/40", bodyHeight)} />
        </div>
      </CardContent>
    </Card>
  )
}

function ScenarioLineView({
  scenario,
  threshold,
  loading = false,
}: {
  scenario: ScenarioResponse | null
  threshold: number
  loading?: boolean
}) {
  if (loading) {
    return (
      <ScenarioLoadingCard
        title="Đường phản ứng 1 feature"
        description="Đang chờ dữ liệu scenario từ backend."
        bodyHeight="h-[320px]"
      />
    )
  }

  if (!scenario) {
    return (
      <ScenarioLoadingCard
        title="Đường phản ứng 1 feature"
        description="Đang chờ dữ liệu scenario từ backend."
        bodyHeight="h-[320px]"
      />
    )
  }

  if (scenario.chart.kind !== "line") {
    return null
  }

  const chartData = scenario.chart.points.map((point, index) => ({
    index: index + 1,
    x: point.x,
    probability: point.pass_probability,
  }))
  const xFeature = scenario.chart.x_feature ?? scenario.hot_features[0] ?? "assessment_mean_score"

  return (
    <Card className="border-border/70 bg-background/70 shadow-sm">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base">Đường phản ứng 1 feature</CardTitle>
            <CardDescription>
              Kéo một slider và quan sát xác suất Pass thay đổi theo từng nấc.
            </CardDescription>
          </div>
          <Badge variant="outline">{FEATURE_META[xFeature].label}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={scenarioChartConfig} className="h-[320px] w-full">
          <LineChart data={chartData} margin={{ left: 12, right: 16, top: 12, bottom: 12 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="x"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tickFormatter={(value) => formatFeatureValue(xFeature, Number(value))}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              domain={[0, 1]}
              tickFormatter={(value) => formatProbability(Number(value))}
            />
            <ChartTooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={
                <ChartTooltipContentPrimitive
                  indicator="line"
                  labelFormatter={(_, payload) => {
                    const value = payload?.[0]?.payload?.x
                    return formatFeatureValue(xFeature, Number(value))
                  }}
                  formatter={(value) => formatProbability(Number(value))}
                />
              }
            />
            <Line
              type="monotone"
              dataKey="probability"
              stroke="var(--color-probability)"
              strokeWidth={3}
              dot={{ r: 3, fill: "var(--color-probability)" }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="border-t border-border/70 pt-4 text-xs text-muted-foreground">
        Màu đường và tỷ lệ tooltip được giữ cố định theo ngưỡng {formatProbability(threshold)}.
      </CardFooter>
    </Card>
  )
}

function ScenarioSurfaceView({
  scenario,
  threshold,
  threeDimensional,
  loading = false,
}: {
  scenario: ScenarioResponse | null
  threshold: number
  threeDimensional: boolean
  loading?: boolean
}) {
  if (loading) {
    return (
      <ScenarioLoadingCard
        title={threeDimensional ? "Response surface 3D" : "Heatmap 2D"}
        description="Đang chờ dữ liệu scenario từ backend."
        bodyHeight="h-[320px]"
      />
    )
  }

  if (!scenario) {
    return (
      <ScenarioLoadingCard
        title={threeDimensional ? "Response surface 3D" : "Heatmap 2D"}
        description="Đang chờ dữ liệu scenario từ backend."
        bodyHeight="h-[320px]"
      />
    )
  }

  if (scenario.chart.kind !== "heatmap") {
    return null
  }

  const xFeature = scenario.chart.x_feature
  const yFeature = scenario.chart.y_feature
  const xValues = scenario.chart.x_values
  const yValues = scenario.chart.y_values
  const zValues = scenario.chart.z_values

  return (
    <Card className={cn("border-border/70 bg-background/70 shadow-sm", threeDimensional ? "" : "rounded-none") }>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base">
              {threeDimensional ? "Response surface 3D" : "Heatmap 2D"}
            </CardTitle>
            <CardDescription>
              {threeDimensional
                ? "Cùng dữ liệu heatmap, nhưng dựng nghiêng để thấy mặt phản ứng rõ hơn."
                : "Mỗi ô là một sample, màu càng xanh thì xác suất Pass càng cao."}
            </CardDescription>
          </div>
          <Badge variant="outline">{scenario.sample_count} mẫu</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            threeDimensional
              ? "overflow-hidden rounded-[28px] border border-border/70 bg-gradient-to-br from-background via-secondary/20 to-background p-4"
              : "overflow-hidden border border-border/70 bg-background p-0",
            threeDimensional ? "[perspective:1200px]" : "",
          )}
        >
          <div
            className={cn(
              threeDimensional ? "space-y-3" : "space-y-0",
              threeDimensional ? "mx-auto w-full max-w-none" : "",
            )}
            style={threeDimensional ? { transformStyle: "preserve-3d" } : undefined}
          >
            <div
              className={cn(
                threeDimensional ? "grid gap-2" : "grid gap-0",
                threeDimensional ? "origin-center [transform:rotateX(58deg)_rotateZ(-32deg)]" : "",
              )}
              style={{
                gridTemplateColumns: `auto repeat(${xValues.length}, minmax(0, 1fr))`,
                transformStyle: threeDimensional ? "preserve-3d" : undefined,
              }}
            >
              <div />
              {xValues.map((value) => (
                <div
                  key={value}
                  className="px-2 pb-1 text-center text-[11px] font-medium text-muted-foreground"
                >
                  {xFeature ? formatFeatureValue(xFeature, value) : value.toFixed(2)}
                </div>
              ))}
              {yValues.map((yValue, rowIndex) => (
                <div key={yValue} className="contents">
                  <div className="flex items-center justify-end pr-2 text-[11px] font-medium text-muted-foreground">
                    {yFeature ? formatFeatureValue(yFeature, yValue) : yValue.toFixed(2)}
                  </div>
                  {xValues.map((xValue, columnIndex) => {
                    const probability = zValues[rowIndex]?.[columnIndex] ?? 0
                    const zHeight = Math.max(0, Math.round(probability * 52))

                    return (
                      <div
                        key={`${yValue}-${xValue}`}
                        className={cn(
                          "group flex aspect-square min-h-[72px] items-center justify-center border border-white/10 text-center shadow-sm transition-all duration-300",
                          threeDimensional ? "rounded-2xl shadow-2xl" : "rounded-none",
                        )}
                        style={{
                          backgroundColor: probabilityTone(probability, threshold),
                          transform: threeDimensional
                            ? `translateZ(${zHeight}px)`
                            : undefined,
                        }}
                      >
                        <div className="space-y-0.5 px-2 text-[11px] font-semibold text-foreground/90">
                          <div>{formatProbability(probability)}</div>
                          <div className="text-[10px] text-foreground/70">
                            {probability >= threshold ? "Pass" : "Fail"}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3 py-1.5">
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          Vùng xanh nhạt dần khi gần ngưỡng {formatProbability(threshold)}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3 py-1.5">
          <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
          Vùng vàng biểu thị khu vực sát ngưỡng, dễ đổi lớp
        </span>
      </CardFooter>
    </Card>
  )
}

function ScenarioTableView({
  scenario,
  threshold,
  loading = false,
}: {
  scenario: ScenarioResponse | null
  threshold: number
  loading?: boolean
}) {
  if (loading) {
    return (
      <ScenarioLoadingCard
        title="Bảng 100 mẫu biến thiên"
        description="Đang chờ dữ liệu scenario từ backend."
        bodyHeight="h-[520px]"
      />
    )
  }

  if (!scenario) {
    return (
      <ScenarioLoadingCard
        title="Bảng 100 mẫu biến thiên"
        description="Đang chờ dữ liệu scenario từ backend."
        bodyHeight="h-[520px]"
      />
    )
  }

  return (
    <Card className="border-border/70 bg-background/70 shadow-sm">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base">Bảng 100 mẫu biến thiên</CardTitle>
            <CardDescription>
              Mỗi dòng cho thấy sample name, nguồn, feature được thay đổi và gap so với ngưỡng.
            </CardDescription>
          </div>
          <Badge variant="secondary">{scenario.sample_count} rows</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[520px] pr-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sample</TableHead>
                <TableHead>Nguồn</TableHead>
                <TableHead>Feature thay đổi</TableHead>
                <TableHead className="text-right">Pass probability</TableHead>
                <TableHead>Nhãn</TableHead>
                <TableHead className="text-right">Gap</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scenario.samples.map((sample) => (
                <TableRow key={sample.sample_name}>
                  <TableCell className="font-medium">{sample.sample_name}</TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        {scenarioHint(sample)}
                      </p>
                      <p className="text-xs text-muted-foreground">{sample.source_hint}</p>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[240px] whitespace-normal text-sm text-muted-foreground">
                    {scenarioChangeSummary(sample)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatProbability(sample.pass_probability)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={sample.predicted_label === "Pass" ? "default" : "destructive"}>
                      {sample.predicted_label}
                    </Badge>
                  </TableCell>
                  <TableCell className={cn("text-right font-mono tabular-nums", getMetricTone(sample.gap_to_threshold >= 0))}>
                    {formatProbabilityPoints(sample.gap_to_threshold)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
      <CardFooter className="border-t border-border/70 pt-4 text-xs text-muted-foreground">
        Cột gap dùng cùng ngưỡng quyết định {formatProbability(threshold)} để người xem dễ đọc.
      </CardFooter>
    </Card>
  )
}

export function PassModelDashboard() {
  const [metadata, setMetadata] = useState<ModelMetadata | null>(null)
  const [draftFeatures, setDraftFeatures] = useState<FeatureVector | null>(null)
  const [scenarioAnchor, setScenarioAnchor] = useState<FeatureVector | null>(null)
  const [currentStudentId, setCurrentStudentId] = useState<number | null>(null)
  const [currentSourceHint, setCurrentSourceHint] = useState<string>("Mốc trung vị")
  const [activeSource, setActiveSource] = useState<SampleSource>("baseline")
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null)
  const [explain, setExplain] = useState<ExplainResponse | null>(null)
  const [scenario, setScenario] = useState<ScenarioResponse | null>(null)
  const [dashboardTab, setDashboardTab] = useState<"prediction" | "explain" | "scenario">("prediction")
  const [scenarioMode, setScenarioMode] = useState<ScenarioMode>("2d")
  const [hotFeatureA, setHotFeatureA] = useState<FeatureName>(DEFAULT_HOT_FEATURES[0])
  const [hotFeatureB, setHotFeatureB] = useState<FeatureName>(DEFAULT_HOT_FEATURES[1])
  const [scenarioXYDraft, setScenarioXYDraft] = useState<FeatureVector | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [isPredictionLoading, setIsPredictionLoading] = useState(false)
  const [isScenarioLoading, setIsScenarioLoading] = useState(false)
  const [bootstrapError, setBootstrapError] = useState<string | null>(null)
  const [scenarioError, setScenarioError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isInputPanelCollapsed, setIsInputPanelCollapsed] = useState(false)

  const initialSnapshotRef = useRef<Snapshot | null>(null)
  const scenarioRequestRef = useRef(0)
  const scenarioCacheRef = useRef(new Map<string, ScenarioResponse>())

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      setIsBootstrapping(true)
      setBootstrapError(null)

      try {
        const [metadataResult, baselineResult] = await Promise.all([
          fetchMetadata().catch(() => null),
          fetchBaseline(),
        ])

        if (!isMounted) {
          return
        }

        const normalizedBaseline = normalizeFeatureVector(baselineResult.feature_vector)
        const modelName = metadataResult?.model_name ??
          (typeof baselineResult.raw_summary.model_name === "string"
            ? baselineResult.raw_summary.model_name
            : DEFAULT_MODEL_NAME)
        const threshold = metadataResult?.threshold ??
          (typeof baselineResult.raw_summary.threshold === "number"
            ? baselineResult.raw_summary.threshold
            : DEFAULT_THRESHOLD)

        const predictionSnapshot: PredictionResponse = {
          model_name: modelName,
          threshold,
          pass_probability: baselineResult.pass_probability,
          predicted_class: baselineResult.predicted_class,
          predicted_label: baselineResult.predicted_label,
          gap_to_threshold: baselineResult.gap_to_threshold,
          features: normalizedBaseline,
        }

        const explainSnapshot = await fetchExplain(normalizedBaseline, 5).catch(() => null)

        if (!isMounted) {
          return
        }

        setMetadata(metadataResult)
        setDraftFeatures(normalizedBaseline)
        setScenarioAnchor(normalizedBaseline)
        setScenarioXYDraft(normalizedBaseline)
        setCurrentStudentId(baselineResult.student_id)
        setCurrentSourceHint(getSourceLabel("baseline"))
        setActiveSource("baseline")
        setPrediction(predictionSnapshot)
        setExplain(explainSnapshot)

        initialSnapshotRef.current = {
          features: normalizedBaseline,
          prediction: predictionSnapshot,
          explain: explainSnapshot,
          studentId: baselineResult.student_id,
          sourceHint: getSourceLabel("baseline"),
          sourceKey: "baseline",
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Không tải được dữ liệu baseline."
        if (isMounted) {
          setBootstrapError(message)
          toast.error(message)
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false)
        }
      }
    }

    void bootstrap()

    return () => {
      isMounted = false
    }
  }, [reloadKey])

  useEffect(() => {
    if (!scenarioAnchor) {
      return
    }

    const selectedHotFeatures =
      scenarioMode === "1d"
        ? [hotFeatureA]
        : [hotFeatureA, hotFeatureB === hotFeatureA ? getFallbackFeature(hotFeatureA) : hotFeatureB]
    const cacheKey = buildScenarioCacheKey(scenarioMode, selectedHotFeatures, scenarioAnchor)
    const cachedScenario = scenarioCacheRef.current.get(cacheKey)

    if (cachedScenario) {
      scenarioRequestRef.current += 1
      setScenario(cachedScenario)
      setScenarioError(null)
      setIsScenarioLoading(false)
      return
    }

    const timeoutId = window.setTimeout(() => {
      const requestId = ++scenarioRequestRef.current
      setIsScenarioLoading(true)
      setScenarioError(null)

      void fetchScenario(scenarioAnchor, selectedHotFeatures, DEFAULT_SCENARIO_SAMPLE_COUNT)
        .then((response) => {
          if (requestId !== scenarioRequestRef.current) {
            return
          }

          scenarioCacheRef.current.set(cacheKey, response)
          setScenario(response)
        })
        .catch((error) => {
          if (requestId !== scenarioRequestRef.current) {
            return
          }

          const message = error instanceof Error ? error.message : "Không sinh được scenario."
          setScenarioError(message)
          toast.error(message)
        })
        .finally(() => {
          if (requestId === scenarioRequestRef.current) {
            setIsScenarioLoading(false)
          }
        })
    }, 250)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [scenarioAnchor, scenarioMode, hotFeatureA, hotFeatureB])

  useEffect(() => {
    if (scenarioMode !== "1d" && hotFeatureA === hotFeatureB) {
      setHotFeatureB(getFallbackFeature(hotFeatureA))
    }
  }, [scenarioMode, hotFeatureA, hotFeatureB])

  const modelName = metadata?.model_name ?? prediction?.model_name ?? DEFAULT_MODEL_NAME
  const threshold = metadata?.threshold ?? prediction?.threshold ?? DEFAULT_THRESHOLD
  const activeLabel = prediction?.predicted_label ?? "Fail"
  const activeProbability = prediction?.pass_probability ?? 0
  const activeGap = prediction?.gap_to_threshold ?? activeProbability - threshold
  const confidence = confidenceNote(activeProbability, threshold)
  const activeScenarioHotFeatures =
    scenarioMode === "1d"
      ? [hotFeatureA]
      : [hotFeatureA, hotFeatureB === hotFeatureA ? getFallbackFeature(hotFeatureA) : hotFeatureB]
  const currentExplainMaxDelta = Math.max(
    ...(explain?.items.map((item) => Math.abs(item.delta_probability)) ?? [1]),
    0.0001,
  )

  const currentStatusTone = bootstrapError ? "destructive" : prediction ? "default" : "secondary"
  const currentStatusLabel = bootstrapError
    ? "Không kết nối được backend"
    : isBootstrapping
      ? "Đang tải dữ liệu thật"
      : "API online"

  const handleLoadSource = async (sourceKey: SampleSource) => {
    setIsPredictionLoading(true)
    setBootstrapError(null)

    try {
      const response = sourceKey === "baseline" ? await fetchBaseline() : await fetchAnchor(sourceKey)
      const normalized = normalizeFeatureVector(response.feature_vector)
      const modelNameFromSource = metadata?.model_name ??
        (typeof response.raw_summary.model_name === "string" ? response.raw_summary.model_name : DEFAULT_MODEL_NAME)
      const thresholdFromSource = metadata?.threshold ??
        (typeof response.raw_summary.threshold === "number" ? response.raw_summary.threshold : DEFAULT_THRESHOLD)

      const predictionSnapshot: PredictionResponse = {
        model_name: modelNameFromSource,
        threshold: thresholdFromSource,
        pass_probability: response.pass_probability,
        predicted_class: response.predicted_class,
        predicted_label: response.predicted_label,
        gap_to_threshold: response.gap_to_threshold,
        features: normalized,
      }

      const explainSnapshot = await fetchExplain(normalized, 5).catch(() => null)

      setActiveSource(sourceKey)
      setDraftFeatures(normalized)
      setScenarioAnchor(normalized)
      setScenarioXYDraft(normalized)
      setCurrentStudentId(response.student_id)
      setCurrentSourceHint(getSourceLabel(sourceKey))
      setPrediction(predictionSnapshot)
      setExplain(explainSnapshot)

      if (sourceKey === "baseline") {
        initialSnapshotRef.current = {
          features: normalized,
          prediction: predictionSnapshot,
          explain: explainSnapshot,
          studentId: response.student_id,
          sourceHint: response.source_hint,
          sourceKey,
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không tải được sample."
      toast.error(message)
    } finally {
      setIsPredictionLoading(false)
    }
  }

  const handleRunPrediction = async () => {
    if (!draftFeatures) {
      return
    }

    setIsPredictionLoading(true)

    try {
      const [predictionResult, explainResult] = await Promise.all([
        fetchPrediction(draftFeatures),
        fetchExplain(draftFeatures, 5),
      ])

      setPrediction(predictionResult)
      setExplain(explainResult)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không chạy được dự đoán."
      toast.error(message)
    } finally {
      setIsPredictionLoading(false)
    }
  }

  const handleResetBaseline = () => {
    const snapshot = initialSnapshotRef.current
    if (!snapshot) {
      return
    }

    setActiveSource(snapshot.sourceKey)
    setDraftFeatures(snapshot.features)
    setScenarioAnchor(snapshot.features)
    setScenarioXYDraft(snapshot.features)
    setCurrentStudentId(snapshot.studentId)
    setCurrentSourceHint(snapshot.sourceHint)
    setPrediction(snapshot.prediction)
    setExplain(snapshot.explain)
    toast.success("Đã quay về baseline ban đầu.")
  }

  const handleGenerateScenarios = () => {
    if (!draftFeatures) {
      return
    }

    setScenarioAnchor(draftFeatures)
    setScenarioXYDraft(draftFeatures)
    setCurrentSourceHint("Anchor từ input hiện tại")
    toast.success("Đã đưa input hiện tại vào scenario explorer.")
  }

  const handleScenarioDraftChange = (feature: FeatureName, nextValue: number) => {
    setScenarioXYDraft((current) => {
      if (!current) {
        if (!scenarioAnchor) {
          return current
        }

        return setFeatureValue(scenarioAnchor, feature, nextValue)
      }

      return setFeatureValue(current, feature, nextValue)
    })
  }

  const handleConfirmScenarioXY = () => {
    if (!scenarioXYDraft) {
      return
    }

    setScenarioAnchor(scenarioXYDraft)
    toast.success("Đã xác nhận XY và cập nhật scenario.")
  }

  const handleDraftChange = (feature: FeatureName, nextValue: number) => {
    setDraftFeatures((current) => {
      if (!current) {
        return current
      }

      return setFeatureValue(current, feature, nextValue)
    })
  }

  const handleScenarioChange = (feature: FeatureName, nextValue: number) => {
    setScenarioAnchor((current) => {
      if (!current) {
        return current
      }

      return setFeatureValue(current, feature, nextValue)
    })
  }

  const handleModeChange = (mode: string) => {
    setScenarioMode(mode as ScenarioMode)
  }

  const heroSummary = useMemo(() => {
    return [
      {
        label: "Nguồn mẫu",
        value: currentSourceHint,
        hint: currentStudentId ? `Student #${currentStudentId}` : "Chưa có student id",
      },
      {
        label: "Pass probability",
        value: prediction ? formatProbability(activeProbability) : "--",
        hint: `Gap so với ngưỡng: ${formatProbabilityPoints(activeGap)}`,
      },
      {
        label: "Ngưỡng quyết định",
        value: formatProbability(threshold),
        hint: `Model: ${modelName}`,
      },
      {
        label: "Số feature",
        value: String(FEATURE_ORDER.length),
        hint: "Contract đang dùng từ joblib",
      },
    ]
  }, [activeGap, activeProbability, currentSourceHint, currentStudentId, modelName, prediction, threshold])

  return (
    <main className="relative isolate flex min-h-[100dvh] flex-col overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-primary/12 blur-3xl" />
        <div className="absolute right-0 top-28 h-96 w-96 rounded-full bg-secondary/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-warning/12 blur-3xl" />
      </div>

      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="flex w-full flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-[var(--radius)] border border-border/70 bg-primary/10 text-primary shadow-sm">
              <Sparkles className="size-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                Student pass model
              </p>
              <p className="text-base font-semibold tracking-tight text-foreground">
                Dashboard dự đoán Pass / Fail
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Model: {modelName}</Badge>
            <Badge variant="outline">Threshold: {formatProbability(threshold)}</Badge>
            <Badge variant={currentStatusTone === "destructive" ? "destructive" : "default"}>
              {currentStatusLabel}
            </Badge>
            <ThemeToggle />
            <StyleSwitcher />
          </div>
        </div>
      </header>

      <section className="w-full flex-1 min-h-0 px-4 py-4 pb-4 sm:px-6 lg:px-8 xl:px-10">
        <div
          className={cn(
            "mx-auto grid h-full w-full max-w-[1800px] gap-6 xl:items-stretch",
            isInputPanelCollapsed ? "xl:grid-cols-1" : "xl:grid-cols-[minmax(320px,1fr)_minmax(0,2fr)]",
          )}
        >
          {!isInputPanelCollapsed ? (
            <div className="flex min-h-0 flex-col lg:sticky lg:top-24 lg:h-full lg:self-start lg:overflow-hidden">
              <div className="flex items-start justify-between gap-3 pb-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-semibold uppercase tracking-tight text-foreground">
                    Input mẫu sinh viên
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{FEATURE_ORDER.length} features</Badge>
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                <ScrollArea className="h-full pr-3">
                <div className="space-y-4 pb-4">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {sourceButtonMeta.map((sourceMeta) => {
                      const isActive = activeSource === sourceMeta.key

                      return (
                        <Button
                          key={sourceMeta.key}
                          type="button"
                          variant={isActive ? "default" : "outline"}
                          className="h-auto items-start justify-start gap-1.5 px-3 py-3 text-left"
                          disabled={isBootstrapping || isPredictionLoading}
                          onClick={() => void handleLoadSource(sourceMeta.key)}
                        >
                          <span className="flex flex-col items-start gap-1">
                            <span className="text-xs font-medium uppercase tracking-[0.18em]">
                              {sourceMeta.title}
                            </span>
                            <span className="text-left text-sm font-normal leading-5 text-inherit/80">
                              {sourceMeta.description}
                            </span>
                          </span>
                        </Button>
                      )
                    })}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10"
                      onClick={handleResetBaseline}
                      disabled={!initialSnapshotRef.current || isBootstrapping}
                    >
                      <RotateCcw className="size-4" />
                      Đặt lại baseline
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-10"
                      onClick={handleGenerateScenarios}
                      disabled={!draftFeatures || isBootstrapping}
                    >
                      <WandSparkles className="size-4" />
                      Sinh kịch bản
                    </Button>
                    <Button
                      type="button"
                      className="h-10"
                      onClick={handleRunPrediction}
                      disabled={!draftFeatures || isPredictionLoading || isBootstrapping}
                    >
                      {isPredictionLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <PlayCircle className="size-4" />
                      )}
                      Chạy dự đoán
                    </Button>
                  </div>

                  <Separator />

                  {draftFeatures ? (
                    <div className="space-y-4">
                      {FEATURE_GROUPS.map((group) => (
                        <FeatureGroupSection
                          key={group.key}
                          groupKey={group.key}
                          valueMap={draftFeatures}
                          onChange={handleDraftChange}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-3xl border border-border/70 bg-background/70 p-4 shadow-sm">
                      <div className="h-5 w-1/2 rounded-full bg-muted/60" />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="h-20 rounded-2xl bg-muted/50" />
                        <div className="h-20 rounded-2xl bg-muted/50" />
                        <div className="h-20 rounded-2xl bg-muted/50" />
                        <div className="h-20 rounded-2xl bg-muted/50" />
                      </div>
                    </div>
                  )}
                </div>
                </ScrollArea>
              </div>
            </div>
          ) : null}

          <div className="flex min-h-0 flex-col lg:h-full lg:overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl uppercase font-semibold tracking-tight text-foreground">
                  Phân tích model
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isInputPanelCollapsed ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 px-3"
                    onClick={() => setIsInputPanelCollapsed(false)}
                  >
                    <ChevronDown className="size-4 rotate-90" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 px-3"
                    onClick={() => setIsInputPanelCollapsed(true)}
                  >
                    <ChevronDown className="size-4 -rotate-90" />
                  </Button>
                )}
                <Badge variant="secondary">Anchor: {currentSourceHint}</Badge>
                <Badge variant="outline">{DEFAULT_SCENARIO_SAMPLE_COUNT} mẫu</Badge>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <Tabs value={dashboardTab} onValueChange={(value) => setDashboardTab(value as "prediction" | "explain" | "scenario")} className="flex h-full min-h-0 flex-col gap-4">
                <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-2xl bg-muted/70 p-1">
                  <TabsTrigger value="prediction" className="h-10 rounded-xl">
                    <Gauge className="size-4" />
                    Kết quả dự đoán
                  </TabsTrigger>
                  <TabsTrigger value="scenario" className="h-10 rounded-xl">
                    <LineChartIcon className="size-4" />
                    Scenario Explorer
                  </TabsTrigger>
                  <TabsTrigger value="explain" className="h-10 rounded-xl">
                    <Sparkles className="size-4" />
                    Giải thích cục bộ
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="prediction" className="min-h-0 flex-1 overflow-hidden pt-0">
                  <ScrollArea className="h-full pr-3">
                    <div className="grid gap-4 xl:grid-cols-[minmax(240px,0.95fr)_minmax(0,1.05fr)] xl:items-center pb-4">
                      <div className="rounded-3xl border border-border/70 bg-background/70 p-4 shadow-sm">
                        {prediction ? (
                          <ProbabilityGauge
                            probability={activeProbability}
                            threshold={threshold}
                            label={activeLabel}
                          />
                        ) : (
                          <div className="flex aspect-square w-full max-w-[280px] items-center justify-center rounded-full border border-border/70 bg-muted/20 shadow-inner">
                            <Loader2 className="size-10 animate-spin text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        {prediction ? (
                          <>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <MiniStatCard
                                label="Threshold"
                                value={formatProbability(threshold)}
                                hint="Ngưỡng quyết định lưu trong model"
                              />
                              <MiniStatCard
                                label="Gap to threshold"
                                value={formatProbabilityPoints(activeGap)}
                                hint="Dương là nghiêng về Pass"
                              />
                            </div>
                            <div className="rounded-3xl border border-border/70 bg-background/70 p-4 shadow-sm">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                                    Ghi chú
                                  </p>
                                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{confidence}</p>
                                </div>
                                <Badge variant={activeLabel === "Pass" ? "default" : "destructive"}>
                                  {activeLabel === "Pass" ? "Model nghiêng về Pass" : "Model nghiêng về Fail"}
                                </Badge>
                              </div>
                            </div>
                            <div className="space-y-2 rounded-3xl border border-border/70 bg-background/70 p-4 shadow-sm">
                              <div className="flex items-center justify-between text-sm text-muted-foreground">
                                <span>Xác suất Pass</span>
                                <span>{formatProbability(activeProbability)}</span>
                              </div>
                              <Progress value={activeProbability * 100} />
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                              <Badge variant="outline">Source: {currentSourceHint}</Badge>
                              <Badge variant="outline">
                                Student {currentStudentId ? `#${currentStudentId}` : "--"}
                              </Badge>
                              <Badge variant="outline">{prediction.model_name}</Badge>
                            </div>
                          </>
                        ) : (
                          <div className="space-y-3 rounded-3xl border border-border/70 bg-background/70 p-4 shadow-sm">
                            <div className="h-6 w-2/3 rounded-full bg-muted/60" />
                            <div className="h-4 w-full rounded-full bg-muted/40" />
                            <div className="h-4 w-5/6 rounded-full bg-muted/40" />
                            <div className="h-28 rounded-3xl bg-muted/30" />
                          </div>
                        )}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="explain" className="min-h-0 flex-1 overflow-hidden pt-0">
                  <ScrollArea className="h-full pr-3">
                    <div className="space-y-4 pb-4">
                      {explain ? (
                        <>
                          <div className="rounded-3xl border border-border/70 bg-background/70 p-4 shadow-sm">
                            <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                              Base probability
                            </p>
                            <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
                              {formatProbability(explain.base_probability)}
                            </p>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground">
                              Giải thích này đến từ xáo trộn từng feature quanh current sample.
                            </p>
                          </div>
                          <div className="space-y-3">
                            {explain.items.map((item) => (
                              <ExplainItemCard
                                key={item.feature_name}
                                item={item}
                                maxDelta={currentExplainMaxDelta}
                              />
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-3 rounded-3xl border border-border/70 bg-background/70 p-4 shadow-sm">
                          <div className="h-5 w-1/2 rounded-full bg-muted/60" />
                          <div className="h-20 rounded-2xl bg-muted/40" />
                          <div className="h-20 rounded-2xl bg-muted/40" />
                          <div className="h-20 rounded-2xl bg-muted/40" />
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="scenario" className="min-h-0 flex-1 overflow-hidden pt-0">
                  <ScrollArea className="h-full pr-3">
                    <div className="space-y-6 pb-4">
                      <Tabs value={scenarioMode} onValueChange={handleModeChange} className="space-y-6">
                        <TabsList className="grid w-fit grid-cols-3 gap-1 rounded-2xl bg-muted/70 p-1 h-13">
                          <TabsTrigger value="1d" className="h-10 rounded-xl">
                            <LineChartIcon className="size-4" />
                            1 feature
                          </TabsTrigger>
                          <TabsTrigger value="2d" className="h-10 rounded-xl">
                            <Grid2x2 className="size-4" />
                            2 features
                          </TabsTrigger>
                          <TabsTrigger value="3d" className="h-10 rounded-xl">
                          
                            3D demo
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="1d" className="space-y-6">
                          <div className="grid gap-4 xl:grid-cols-[minmax(220px,0.5fr)_minmax(0,1.5fr)]">
                            <Card className="border-border/70 bg-background/70 shadow-sm">
                              <CardHeader>
                                <div className="space-y-1">
                                  <CardTitle className="text-base">Kéo 1 slider</CardTitle>
                                  <CardDescription>
                                    Chọn feature hot nhất và quan sát đường phản ứng trên 100 điểm.
                                  </CardDescription>
                                </div>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <FeatureSelect
                                  label="Feature hot"
                                  value={hotFeatureA}
                                  onChange={setHotFeatureA}
                                />
                                <FeatureSliderControl
                                  feature={hotFeatureA}
                                  value={scenarioAnchor?.[hotFeatureA] ?? 0}
                                  onChange={handleScenarioChange}
                                />
                                <div className="rounded-2xl border border-border/70 bg-secondary/20 p-4 text-sm text-muted-foreground">
                                  Kéo slider để model phản ứng ngay trên cùng một anchor. Khi muốn đổi baseline,
                                  bấm <span className="font-medium text-foreground">Sinh kịch bản</span> từ panel
                                  bên trái.
                                </div>
                              </CardContent>
                            </Card>

                            <ScenarioLineView scenario={scenario} threshold={threshold} loading={isScenarioLoading} />
                          </div>

                          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                            <ScenarioTableView scenario={scenario} threshold={threshold} loading={isScenarioLoading} />
                            <Card className="border-border/70 bg-background/70 shadow-sm">
                              <CardHeader>
                                <CardTitle className="text-base">Thông tin hiện tại</CardTitle>
                                <CardDescription>
                                  Mỗi lần đổi slider, bảng và chart đều chạy lại theo mẫu anchor hiện tại.
                                </CardDescription>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <MiniStatCard
                                  label="Anchor"
                                  value={FEATURE_META[hotFeatureA].label}
                                  hint={`Giá trị hiện tại: ${formatFeatureValue(hotFeatureA, scenarioAnchor?.[hotFeatureA] ?? 0)}`}
                                />
                                <MiniStatCard
                                  label="Sample count"
                                  value={String(scenario?.sample_count ?? 0)}
                                  hint="100 mẫu trải đều quanh anchor"
                                />
                                <MiniStatCard
                                  label="Model label"
                                  value={activeLabel}
                                  hint={`Probability: ${formatProbability(activeProbability)}`}
                                />
                              </CardContent>
                            </Card>
                          </div>
                        </TabsContent>

                        <TabsContent value="2d" className="space-y-6">
                          <div className="grid gap-4 xl:grid-cols-[minmax(220px,0.5fr)_minmax(0,1.5fr)]">
                            <Card className="border-border/70 bg-background/70 shadow-sm">
                              <CardHeader>
                                <div className="space-y-1">
                                  <CardTitle className="text-base">Kéo 2 slider</CardTitle>
                                  <CardDescription>
                                    Đây là chế độ chính để xem heatmap và response surface rõ ràng nhất.
                                  </CardDescription>
                                </div>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <div className="grid gap-4 md:grid-cols-2">
                                  <FeatureSelect
                                    label="Feature trục X"
                                    value={hotFeatureA}
                                    onChange={setHotFeatureA}
                                    exclude={hotFeatureB}
                                  />
                                  <FeatureSelect
                                    label="Feature trục Y"
                                    value={hotFeatureB}
                                    onChange={(nextValue) => setHotFeatureB(nextValue === hotFeatureA ? getFallbackFeature(hotFeatureA) : nextValue)}
                                    exclude={hotFeatureA}
                                  />
                                </div>
                                <div className="grid gap-4">
                                  <FeatureSliderControl
                                    feature={hotFeatureA}
                                    value={scenarioXYDraft?.[hotFeatureA] ?? scenarioAnchor?.[hotFeatureA] ?? 0}
                                    onChange={handleScenarioDraftChange}
                                  />
                                  <FeatureSliderControl
                                    feature={hotFeatureB}
                                    value={scenarioXYDraft?.[hotFeatureB] ?? scenarioAnchor?.[hotFeatureB] ?? 0}
                                    onChange={handleScenarioDraftChange}
                                  />
                                </div>
                                <Button
                                  type="button"
                                  className="h-10 w-full"
                                  onClick={handleConfirmScenarioXY}
                                  disabled={!scenarioXYDraft || isScenarioLoading}
                                >
                                  <PlayCircle className="size-4" />
                                  Xác nhận
                                </Button>
                              </CardContent>
                            </Card>

                            <ScenarioSurfaceView scenario={scenario} threshold={threshold} threeDimensional={false} loading={isScenarioLoading} />
                          </div>

                          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                            <ScenarioTableView scenario={scenario} threshold={threshold} loading={isScenarioLoading} />
                            <Card className="border-border/70 bg-background/70 shadow-sm">
                              <CardHeader>
                                <CardTitle className="text-base">Thông tin heatmap</CardTitle>
                                <CardDescription>
                                  Các ô càng xanh thì khả năng Pass càng cao so với ngưỡng.
                                </CardDescription>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <MiniStatCard
                                  label="Trục X"
                                  value={FEATURE_META[hotFeatureA].label}
                                  hint={formatFeatureValue(hotFeatureA, scenarioAnchor?.[hotFeatureA] ?? 0)}
                                />
                                <MiniStatCard
                                  label="Trục Y"
                                  value={FEATURE_META[hotFeatureB].label}
                                  hint={formatFeatureValue(hotFeatureB, scenarioAnchor?.[hotFeatureB] ?? 0)}
                                />
                                <MiniStatCard
                                  label="Samples"
                                  value={String(scenario?.sample_count ?? 0)}
                                  hint="Backend giữ 100 điểm cho heatmap mặc định"
                                />
                              </CardContent>
                            </Card>
                          </div>
                        </TabsContent>

                        <TabsContent value="3d" className="space-y-6">
                          <div className="grid gap-4 xl:grid-cols-[minmax(220px,0.5fr)_minmax(0,1.5fr)]">
                            <Card className="border-border/70 bg-background/70 shadow-sm">
                              <CardHeader>
                                <div className="space-y-1">
                                  <CardTitle className="text-base">Surface demo 3D</CardTitle>
                                  <CardDescription>
                                    Bề mặt xác suất, ranh giới ngưỡng và các điểm scenario được dựng giống hình báo cáo 3D.
                                  </CardDescription>
                                </div>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <div className="grid gap-4 md:grid-cols-2">
                                  <FeatureSelect
                                    label="Feature trục X"
                                    value={hotFeatureA}
                                    onChange={setHotFeatureA}
                                    exclude={hotFeatureB}
                                  />
                                  <FeatureSelect
                                    label="Feature trục Y"
                                    value={hotFeatureB}
                                    onChange={(nextValue) => setHotFeatureB(nextValue === hotFeatureA ? getFallbackFeature(hotFeatureA) : nextValue)}
                                    exclude={hotFeatureA}
                                  />
                                </div>
                                <div className="grid gap-4">
                                  <FeatureSliderControl
                                    feature={hotFeatureA}
                                    value={scenarioXYDraft?.[hotFeatureA] ?? scenarioAnchor?.[hotFeatureA] ?? 0}
                                    onChange={handleScenarioDraftChange}
                                  />
                                  <FeatureSliderControl
                                    feature={hotFeatureB}
                                    value={scenarioXYDraft?.[hotFeatureB] ?? scenarioAnchor?.[hotFeatureB] ?? 0}
                                    onChange={handleScenarioDraftChange}
                                  />
                                </div>
                                <Button
                                  type="button"
                                  className="h-10 w-full"
                                  onClick={handleConfirmScenarioXY}
                                  disabled={!scenarioXYDraft || isScenarioLoading}
                                >
                                  <PlayCircle className="size-4" />
                                  Xác nhận XY
                                </Button>
                              </CardContent>
                            </Card>

                            <Card className="border-border/70 bg-background/70 shadow-sm">
                              <CardHeader>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="space-y-1">
                                    <CardTitle className="text-base">Probability surface 3D</CardTitle>
                                    <CardDescription>
                                      Surface màu biểu thị xác suất Pass, mặt phẳng vàng là ngưỡng quyết định, các chấm là sample scenario.
                                    </CardDescription>
                                  </div>
                                  <CardAction>
                                    <Badge variant="outline">Contour boundary</Badge>
                                  </CardAction>
                                </div>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <ProbabilitySurface3D scenario={scenario} threshold={threshold} loading={isScenarioLoading} />
                                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                                  <Badge variant="secondary">Surface = xác suất Pass</Badge>
                                  <Badge variant="outline">Plane = ngưỡng {formatProbability(threshold)}</Badge>
                                  <Badge variant="outline">Points = samples thực tế</Badge>
                                </div>
                              </CardContent>
                              <CardFooter className="border-t border-border/70 pt-4 text-xs text-muted-foreground">
                                Các contour trên surface cho thấy vùng sát ngưỡng, còn chấm đỏ/xanh cho biết sample đang nghiêng Fail hay Pass.
                              </CardFooter>
                            </Card>
                          </div>

                          <div className="gap-6">
                            <ScenarioTableView scenario={scenario} threshold={threshold} loading={isScenarioLoading} />

                          </div>
                        </TabsContent>
                      </Tabs>

                      {scenarioError ? (
                        <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-muted-foreground">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                            <div className="space-y-1">
                              <p className="font-medium text-foreground">Scenario đang lỗi</p>
                              <p>{scenarioError}</p>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
