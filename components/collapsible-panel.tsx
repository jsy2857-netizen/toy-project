'use client'

import { useState } from 'react'

import { Card } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'

/** 제목을 누르면 접히고 다시 누르면 펼쳐지는 묶음. 접은 상태는 이 화면에 머무는 동안만 유지된다. */
export function CollapsiblePanel({
  title,
  sub,
  action,
  children,
}: {
  title: string
  sub?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <Collapsible open={open} onOpenChange={setOpen} render={<Card className="gap-2 rounded-[1.25rem] py-5 shadow-none ring-0 [--card-spacing:--spacing(5)] max-sm:[--card-spacing:--spacing(4)]" />}>
      <div className="flex items-center gap-1 px-[calc(var(--card-spacing)-0.5rem)]">
        <CollapsibleTrigger className="flex min-w-0 flex-1 cursor-pointer items-baseline gap-2 rounded-xl px-2 py-1.5 text-left hover:bg-muted">
          <h2 className="flex items-baseline gap-2 font-heading text-[1.1875rem] font-bold tracking-tight">
            {title}
            {sub && <small className="font-sans text-[0.8125rem] font-normal text-muted-foreground">{sub}</small>}
          </h2>
          <span aria-hidden className={cn('ml-auto self-center text-xs text-muted-foreground transition-transform', !open && '-rotate-90')}>
            ▼
          </span>
        </CollapsibleTrigger>
        {action}
      </div>
      <CollapsibleContent className="px-[calc(var(--card-spacing)-0.5rem)]">{children}</CollapsibleContent>
    </Collapsible>
  )
}
