'use client'

import { Search, X } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

const DEBOUNCE_MS = 250

/** 검색어를 쓰면 주소의 ?q=가 바뀌어 서버가 다시 그린다. 시장 거르기는 그대로 둔다. */
export function SearchInput({ query, market }: { query: string; market: string }) {
  const [value, setValue] = useState(query)
  const router = useRouter()
  const pathname = usePathname()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const go = (q: string) => {
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (market !== 'all') params.set('market', market)
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname)
  }

  const change = (next: string) => {
    setValue(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go(next), DEBOUNCE_MS)
  }

  return (
    <form
      role="search"
      action="/stocks"
      onSubmit={(e) => {
        e.preventDefault()
        clearTimeout(timer.current)
        go(value)
      }}
      className="flex h-13 items-center gap-2.5 rounded-2xl bg-card px-4"
    >
      <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <input
        name="q"
        type="search"
        value={value}
        onChange={(e) => change(e.target.value)}
        placeholder="종목 이름이나 코드로 검색"
        aria-label="종목 검색"
        autoComplete="off"
        autoFocus
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={() => {
            clearTimeout(timer.current)
            setValue('')
            go('')
          }}
          className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
        >
          <X aria-hidden className="size-3" />
        </button>
      )}
    </form>
  )
}
