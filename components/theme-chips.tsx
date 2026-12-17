'use client'

import { Toggle } from '@/components/ui/toggle'
import { MIN_INTEREST_THEMES, THEME_NAMES, interestCountLabel } from '@/lib/interest-themes'
import { cn } from '@/lib/utils'

/** 테마 목록 전체를 칩으로 보여 주고 누를 때마다 선택·해제한다. 최대 개수는 없다. */
export function ThemeChips({
  picked,
  onChange,
}: {
  picked: string[]
  onChange: (next: string[]) => void
}) {
  return (
    <div role="group" aria-label="관심 테마" className="flex flex-wrap gap-2">
      {THEME_NAMES.map((name) => {
        const on = picked.includes(name)
        return (
          <Toggle
            key={name}
            variant="outline"
            pressed={on}
            onPressedChange={(next) => onChange(next ? [...picked, name] : picked.filter((n) => n !== name))}
            className="aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90"
          >
            {name}
          </Toggle>
        )
      })}
    </div>
  )
}

export function ThemeCount({ count }: { count: number }) {
  return (
    <span className={cn('text-[0.8125rem]', count >= MIN_INTEREST_THEMES ? 'text-foreground' : 'text-muted-foreground')}>
      {interestCountLabel(count)}
    </span>
  )
}
