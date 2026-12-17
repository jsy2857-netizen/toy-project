'use client'

import { useOptimistic, useState, useTransition } from 'react'

import { setWatched } from '@/app/actions'
import { Toggle } from '@/components/ui/toggle'
import { cn } from '@/lib/utils'

/** 지켜보기 담기·빼기. 누르면 문구가 바로 바뀌고, 저장에 실패하면 되돌리고 안내한다. */
export function WatchButton({
  code,
  name,
  watched,
  variant = 'pill',
}: {
  code: string
  name: string
  watched: boolean
  variant?: 'pill' | 'heart'
}) {
  const [saved, setSaved] = useState(watched)
  const [optimistic, setOptimistic] = useOptimistic(saved)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const toggle = (next: boolean) => {
    setError(null)
    startTransition(async () => {
      setOptimistic(next)
      const result = await setWatched(code, next)
      if (result.ok) setSaved(next)
      else setError(result.error)
    })
  }

  const heart = variant === 'heart'
  return (
    <>
      <Toggle
        pressed={optimistic}
        onPressedChange={toggle}
        aria-label={heart ? `${name} ${optimistic ? '지켜보기 해제' : '지켜보기'}` : undefined}
        className={cn(
          'bg-muted text-muted-foreground aria-pressed:bg-rise/10 aria-pressed:text-rise aria-pressed:hover:bg-rise/15',
          heart ? 'size-9 min-w-9 rounded-full p-0 text-base' : 'h-9 px-3.5 font-semibold text-foreground'
        )}
      >
        {heart ? (optimistic ? '♥' : '♡') : optimistic ? '♥ 지켜보는 중' : '♡ 지켜보기'}
      </Toggle>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </>
  )
}
