'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'

type Article = { title: string; press: string; url: string }

const FIRST_VISIBLE = 3

/** 근거 기사. 3건까지 먼저 보이고 "근거 기사 N건 모두 보기"로 펼친다. 제목은 새 탭에서 열린다. */
export function EvidenceArticles({ articles }: { articles: Article[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? articles : articles.slice(0, FIRST_VISIBLE)
  return (
    <>
      <ul className="mx-2">
        {shown.map((article) => (
          <li key={article.url}>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl px-2 py-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <span className="block text-[0.9375rem] leading-snug">{article.title}</span>
              <span className="text-xs text-muted-foreground">{article.press}</span>
            </a>
          </li>
        ))}
      </ul>
      {articles.length > FIRST_VISIBLE && (
        <Button variant="secondary" className="mx-(--card-spacing) h-10 rounded-xl" onClick={() => setAll(!all)}>
          {all ? '접기' : `근거 기사 ${articles.length}건 모두 보기`}
        </Button>
      )}
    </>
  )
}
