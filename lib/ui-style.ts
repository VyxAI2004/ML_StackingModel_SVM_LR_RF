export const UI_STYLE_PRESETS = [
  {
    value: 'legacy',
    label: 'Legacy',
    description: 'Original workspace surfaces',
  },
  {
    value: 'linear',
    label: 'Linear',
    description: 'Compact neutral surfaces',
  },
  {
    value: 'clay',
    label: 'Clay',
    description: 'Warm tactile surfaces',
  },
  {
    value: 'supabase',
    label: 'Supabase',
    description: 'Dark developer surfaces',
  },
  {
    value: 'verge',
    label: 'Verge',
    description: 'Editorial hazard canvas',
  },
  {
    value: 'figma',
    label: 'Figma',
    description: 'Monochrome design chrome',
  },
  {
    value: 'opencode',
    label: 'OpenCode',
    description: 'Terminal-native monospace surfaces',
  },
] as const

export type UiStyle = (typeof UI_STYLE_PRESETS)[number]['value']
export type UiStylePreset = (typeof UI_STYLE_PRESETS)[number]

export const DEFAULT_UI_STYLE: UiStyle = 'legacy'
export const UI_STYLE_STORAGE_KEY = 'ui-style'
export const UI_STYLE_VALUES = UI_STYLE_PRESETS.map((preset) => preset.value) as UiStyle[]

export function isUiStyle(value: string | null | undefined): value is UiStyle {
  return UI_STYLE_VALUES.includes(value as UiStyle)
}

export function getUiStylePreset(style: UiStyle) {
  return UI_STYLE_PRESETS.find((preset) => preset.value === style) ?? UI_STYLE_PRESETS[0]
}

export function getNextUiStyle(style: UiStyle) {
  const currentIndex = UI_STYLE_VALUES.indexOf(style)
  const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % UI_STYLE_VALUES.length : 0

  return UI_STYLE_VALUES[nextIndex] ?? DEFAULT_UI_STYLE
}