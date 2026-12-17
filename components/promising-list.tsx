'use client'

import { useState } from 'react'

import { PromisingRow } from '@/components/theme-row'
import { Button } from '@/components/ui/button'
import type { PromisingTheme } from '@/lib/home/promising'

const FIRST_VISIBLE = 3

/** 관심 테마를 뺀 유망 테마. 3개까지 먼저 보이고 "N개 더 보기"로 펼친다. */
export function PromisingList({ themes }: { themes: PromisingTheme[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? themes : themes.slice(0, FIRST_VISIBLE)
  return (
    <>
      <ul aria-label="지난 7일 유망 테마">
        {shown.map((theme, i) => (
          <li key={theme.name}>
            <PromisingRow theme={theme} rank={i + 1} />
          </li>
        ))}
      </ul>
      {themes.length > FIRST_VISIBLE && (
        <Button variant="secondary" className="mt-1.5 h-10 w-full rounded-xl" onClick={() => setAll(!all)}>
          {all ? '접기' : `${themes.length - FIRST_VISIBLE}개 더 보기`}
        </Button>
      )}
    </>
  )
}
