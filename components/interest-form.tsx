'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { saveInterestThemes } from '@/app/actions'
import { Panel } from '@/components/panel'
import { ThemeChips, ThemeCount } from '@/components/theme-chips'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { MIN_INTEREST_THEMES } from '@/lib/interest-themes'

/** 사용자 설정의 관심 테마 수정. 저장하면 홈의 두 묶음에 바로 반영된다. */
export function InterestForm({ initial }: { initial: string[] }) {
  const [picked, setPicked] = useState(initial)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSave = async () => {
    setIsLoading(true)
    setMessage(null)
    setError(null)
    const result = await saveInterestThemes(picked)
    if (result.ok) {
      setMessage('관심 테마를 저장했습니다.')
      router.refresh()
    } else setError(result.error)
    setIsLoading(false)
  }

  return (
    <Panel title="관심 테마">
      <div className="flex flex-col gap-4 px-(--card-spacing)">
        <p className="text-sm text-muted-foreground">
          {MIN_INTEREST_THEMES}개 이상 골라 주세요. 저장하면 홈의 ‘관심 테마’에 바로 반영됩니다.
        </p>
        <ThemeChips
          picked={picked}
          onChange={(next) => {
            setPicked(next)
            setMessage(null)
          }}
        />
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {message && (
          <Alert className="bg-muted">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ThemeCount count={picked.length} />
          <Button onClick={handleSave} disabled={picked.length < MIN_INTEREST_THEMES || isLoading}>
            {isLoading ? '저장하는 중...' : '관심 테마 저장'}
          </Button>
        </div>
      </div>
    </Panel>
  )
}
