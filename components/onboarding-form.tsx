'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { saveInterestThemes } from '@/app/actions'
import { ThemeChips, ThemeCount } from '@/components/theme-chips'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MIN_INTEREST_THEMES } from '@/lib/interest-themes'
import { safeNextPath } from '@/lib/safe-next-path'

/** 관심 테마가 3개 미만인 계정이 로그인 직후 거치는 선택 화면. */
export function OnboardingForm({ initial }: { initial: string[] }) {
  const [picked, setPicked] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSave = async () => {
    setIsLoading(true)
    setError(null)
    const result = await saveInterestThemes(picked)
    if (!result.ok) {
      setError(result.error)
      setIsLoading(false)
      return
    }
    const next = new URLSearchParams(window.location.search).get('next')
    router.push(safeNextPath(next, '/'))
    router.refresh()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-lg">
          <h1>관심 테마를 골라 주세요</h1>
        </CardTitle>
        <CardDescription>
          {MIN_INTEREST_THEMES}개 이상 고르면 홈으로 이동합니다. 나중에 사용자 설정에서 바꿀 수 있습니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ThemeChips picked={picked} onChange={setPicked} />
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ThemeCount count={picked.length} />
          <Button onClick={handleSave} disabled={picked.length < MIN_INTEREST_THEMES || isLoading}>
            {isLoading ? '저장하는 중...' : '시작하기'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
