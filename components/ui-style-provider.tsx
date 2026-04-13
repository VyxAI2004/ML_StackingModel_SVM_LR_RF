'use client'

import * as React from 'react'
import {
  DEFAULT_UI_STYLE,
  getNextUiStyle,
  isUiStyle,
  UI_STYLE_STORAGE_KEY,
  type UiStyle,
} from '@/lib/ui-style'

type UiStyleContextValue = {
  style: UiStyle
  setStyle: (style: UiStyle) => void
  toggleStyle: () => void
  cycleStyle: () => void
}

const UiStyleContext = React.createContext<UiStyleContextValue | null>(null)

export function UiStyleProvider({
  children,
  defaultStyle = DEFAULT_UI_STYLE,
}: React.PropsWithChildren<{ defaultStyle?: UiStyle }>) {
  const [style, setStyleState] = React.useState<UiStyle>(defaultStyle)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    const storedStyle = window.localStorage.getItem(UI_STYLE_STORAGE_KEY)

    if (isUiStyle(storedStyle)) {
      setStyleState(storedStyle)
    }

    setMounted(true)
  }, [])

  React.useEffect(() => {
    if (!mounted) {
      return
    }

    document.documentElement.dataset.uiStyle = style
    window.localStorage.setItem(UI_STYLE_STORAGE_KEY, style)
  }, [mounted, style])

  const setStyle = React.useCallback((nextStyle: UiStyle) => {
    setStyleState(nextStyle)
  }, [])

  const cycleStyle = React.useCallback(() => {
    setStyleState((currentStyle) => getNextUiStyle(currentStyle))
  }, [])

  const toggleStyle = cycleStyle

  const value = React.useMemo(
    () => ({ style, setStyle, toggleStyle, cycleStyle }),
    [cycleStyle, setStyle, style],
  )

  return <UiStyleContext.Provider value={value}>{children}</UiStyleContext.Provider>
}

export function useUiStyle() {
  const context = React.useContext(UiStyleContext)

  if (!context) {
    throw new Error('useUiStyle must be used within a UiStyleProvider.')
  }

  return context
}