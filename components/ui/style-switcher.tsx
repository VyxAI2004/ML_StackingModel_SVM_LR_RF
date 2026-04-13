'use client'

import { ChevronDownIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useUiStyle } from '@/components/ui-style-provider'
import { getUiStylePreset, UI_STYLE_PRESETS, type UiStyle } from '@/lib/ui-style'

export function StyleSwitcher() {
  const { style, setStyle } = useUiStyle()
  const currentPreset = getUiStylePreset(style)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="default"
          variant="outline"
          className="h-9 rounded-[var(--ui-button-radius)] px-3 text-xs font-medium"
        >
          <span className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
            <span>{currentPreset.label}</span>
          </span>
          <ChevronDownIcon className="size-4 opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="px-2 py-1.5">
          <div className="text-sm font-medium">UI style</div>
          <div className="text-muted-foreground text-xs">Switch the full visual system</div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={style}
          onValueChange={(nextStyle) => setStyle(nextStyle as UiStyle)}
        >
          {UI_STYLE_PRESETS.map((preset) => (
            <DropdownMenuRadioItem key={preset.value} value={preset.value}>
              <span className="flex flex-col items-start gap-0.5">
                <span className="font-medium text-foreground">{preset.label}</span>
                <span className="text-muted-foreground text-xs">{preset.description}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}