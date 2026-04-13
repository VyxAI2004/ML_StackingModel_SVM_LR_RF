"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useTheme } from "next-themes"
import { Loader2 } from "lucide-react"

import { FEATURE_META } from "@/lib/pass-model-schema"
import type { ScenarioResponse } from "@/lib/pass-model-api"
import { cn } from "@/lib/utils"

type PlotlyModule = {
  default?: {
    react: (...args: any[]) => Promise<any> | any
    purge: (...args: any[]) => void
  }
  react?: (...args: any[]) => Promise<any> | any
  purge?: (...args: any[]) => void
}

type ThemeColors = {
  foreground: string
  border: string
  mutedForeground: string
}

function getThemeColors(): ThemeColors {
  if (typeof window === "undefined") {
    return {
      foreground: "#0f1011",
      border: "rgba(15, 16, 17, 0.12)",
      mutedForeground: "#62666d",
    }
  }

  const styles = window.getComputedStyle(document.documentElement)

  return {
    foreground: styles.getPropertyValue("--foreground").trim() || "#0f1011",
    border: styles.getPropertyValue("--border").trim() || "rgba(15, 16, 17, 0.12)",
    mutedForeground: styles.getPropertyValue("--muted-foreground").trim() || "#62666d",
  }
}

export function ProbabilitySurface3D({
  scenario,
  threshold,
  loading = false,
  className,
}: {
  scenario: ScenarioResponse | null
  threshold: number
  loading?: boolean
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const { resolvedTheme } = useTheme()
  const [isReady, setIsReady] = useState(false)

  const surfaceScenario = scenario?.chart.kind === "heatmap" ? scenario : null
  const showLoading = loading || !surfaceScenario

  const pointData = useMemo(() => {
    if (!surfaceScenario) {
      return []
    }

    const xFeature = surfaceScenario.chart.x_feature
    const yFeature = surfaceScenario.chart.y_feature

    return surfaceScenario.samples.map((sample) => ({
      x: sample.feature_vector[xFeature],
      y: sample.feature_vector[yFeature],
      z: sample.pass_probability,
      classValue: sample.predicted_class,
      label: sample.predicted_label,
      name: sample.sample_name,
      sourceHint: sample.source_hint,
      gapToThreshold: sample.gap_to_threshold,
      xFeature,
      yFeature,
    }))
  }, [surfaceScenario])

  useEffect(() => {
    let cancelled = false
    let plotlyInstance: PlotlyModule["default"] | PlotlyModule | null = null

    async function renderPlot() {
      if (!containerRef.current) {
        return
      }

      if (showLoading) {
        if (containerRef.current) {
          containerRef.current.innerHTML = ""
        }
        setIsReady(true)
        return
      }

      const plotlyModule = (await import("plotly.js-dist-min")) as PlotlyModule
      plotlyInstance = plotlyModule.default ?? plotlyModule

      if (cancelled || !containerRef.current || !plotlyInstance) {
        return
      }

      const colors = getThemeColors()
      const { x_feature: xFeature, y_feature: yFeature, x_values, y_values, z_values } = surfaceScenario.chart
      const planeZ = y_values.map(() => x_values.map(() => threshold))
      const surfaceColorScale = [
        [0, "#dbeafe"],
        [0.45, "#60a5fa"],
        [0.72, "#22c55e"],
        [1, "#166534"],
      ] as const

      const traces = [
        {
          type: "surface",
          name: "Bề mặt xác suất",
          x: x_values,
          y: y_values,
          z: z_values,
          colorscale: surfaceColorScale,
          opacity: 0.92,
          showscale: true,
          colorbar: {
            title: { text: "Xác suất Pass" },
            tickfont: { color: colors.foreground },
          },
          contours: {
            z: {
              show: true,
              usecolormap: true,
              highlightcolor: "#ffffff",
              project: { z: true },
            },
          },
          hovertemplate:
            `${FEATURE_META[xFeature].label}: %{x:.2f}<br>` +
            `${FEATURE_META[yFeature].label}: %{y:.2f}<br>` +
            `Xác suất Pass: %{z:.3f}<extra></extra>`,
        },
        {
          type: "surface",
          name: "Ngưỡng quyết định",
          x: x_values,
          y: y_values,
          z: planeZ,
          colorscale: [
            [0, "rgba(245, 158, 11, 0.22)"],
            [1, "rgba(245, 158, 11, 0.22)"],
          ],
          opacity: 0.22,
          showscale: false,
          hoverinfo: "skip",
          contours: {
            z: {
              show: false,
            },
          },
        },
        {
          type: "scatter3d",
          mode: "markers",
          name: "Các điểm scenario",
          x: pointData.map((point) => point.x),
          y: pointData.map((point) => point.y),
          z: pointData.map((point) => point.z),
          text: pointData.map((point) => point.name),
          customdata: pointData.map((point) => [point.label, point.gapToThreshold, point.sourceHint]),
          marker: {
            size: 5,
            color: pointData.map((point) => point.classValue),
            colorscale: [
              [0, "#ef4444"],
              [1, "#16a34a"],
            ],
            cmin: 0,
            cmax: 1,
            opacity: 0.92,
            line: {
              color: "rgba(255,255,255,0.85)",
              width: 0.5,
            },
          },
          hovertemplate:
            `<b>%{text}</b><br>` +
            `${FEATURE_META[xFeature].label}: %{x:.2f}<br>` +
            `${FEATURE_META[yFeature].label}: %{y:.2f}<br>` +
            `Xác suất Pass: %{z:.3f}<br>` +
            `Nhãn: %{customdata[0]}<br>` +
            `Gap: %{customdata[1]:+.3f}<br>` +
            `Nguồn: %{customdata[2]}<extra></extra>`,
        },
      ] as any[]

      const layout = {
        margin: { l: 0, r: 0, t: 8, b: 0 },
        paper_bgcolor: "transparent",
        plot_bgcolor: "transparent",
        showlegend: true,
        legend: {
          orientation: "h",
          x: 0,
          y: 1.08,
          font: { color: colors.mutedForeground },
        },
        scene: {
          xaxis: {
            title: { text: FEATURE_META[xFeature].label, font: { color: colors.foreground } },
            color: colors.foreground,
            gridcolor: colors.border,
            zerolinecolor: colors.border,
            tickfont: { color: colors.mutedForeground },
          },
          yaxis: {
            title: { text: FEATURE_META[yFeature].label, font: { color: colors.foreground } },
            color: colors.foreground,
            gridcolor: colors.border,
            zerolinecolor: colors.border,
            tickfont: { color: colors.mutedForeground },
          },
          zaxis: {
            title: { text: "Xác suất Pass", font: { color: colors.foreground } },
            range: [0, 1],
            nticks: 6,
            color: colors.foreground,
            gridcolor: colors.border,
            zerolinecolor: colors.border,
            tickfont: { color: colors.mutedForeground },
          },
          camera: {
            eye: { x: 1.6, y: 1.55, z: 1.18 },
          },
          bgcolor: "rgba(0,0,0,0)",
          aspectmode: "cube",
        },
        font: { color: colors.foreground },
        hovermode: "closest",
        uirevision: `${resolvedTheme}-${threshold}`,
      }

      const config = {
        responsive: true,
        displayModeBar: false,
      }

      await plotlyInstance.react(containerRef.current, traces, layout, config)
      if (!cancelled) {
        setIsReady(true)
      }
    }

    setIsReady(false)
    void renderPlot()

    return () => {
      cancelled = true
      if (plotlyInstance && containerRef.current) {
        plotlyInstance.purge(containerRef.current)
      }
    }
  }, [pointData, resolvedTheme, showLoading, surfaceScenario, threshold])

  return (
    <div className={cn("relative min-h-[720px] w-full overflow-hidden rounded-[28px] border border-border/70 bg-background/70 p-3", className)}>
      <div ref={containerRef} className={cn("h-[720px] w-full", showLoading ? "opacity-0" : "opacity-100")} />
      {showLoading || !isReady ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[28px] bg-background/40 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-full border border-border/70 bg-card/90 px-4 py-2 text-sm text-muted-foreground shadow-sm">
            <Loader2 className="size-4 animate-spin text-primary" />
            Đang dựng surface 3D...
          </div>
        </div>
      ) : null}
    </div>
  )
}
