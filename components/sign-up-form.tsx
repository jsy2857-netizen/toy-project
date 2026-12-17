'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { saveInterestThemes } from '@/app/actions'
import { AuthHero } from '@/components/auth-hero'
import { ThemeChips, ThemeCount } from '@/components/theme-chips'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { MIN_INTEREST_THEMES } from '@/lib/interest-themes'
import { safeNextPath } from '@/lib/safe-next-path'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

function Steps({ current }: { current: 1 | 2 }) {
  return (
    <p className="flex gap-1.5 text-xs text-muted-foreground" aria-label={`2단계 중 ${current}단계`}>
      <span className={cn(current === 1 && 'font-semibold text-foreground')}>1 계정</span>
      <span aria-hidden>›</span>
      <span className={cn(current === 2 && 'font-semibold text-foreground')}>2 관심 테마</span>
    </p>
  )
}

/** 회원 가입 두 단계. 계정은 관심 테마까지 고른 뒤 "가입 완료"에서 한꺼번에 만든다. */
export function SignUpForm({ className, ...props }: React.ComponentPropsWithoutRef<'div'>) {
  const [step, setStep] = useState<1 | 2>(1)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== repeatPassword) {
      setError('비밀번호가 서로 맞지 않습니다.')
      return
    }
    setError(null)
    setStep(2)
  }

  const handleComplete = async () => {
    setIsLoading(true)
    setError(null)
    const supabase = createClient()

    const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
    if (signUpError || !data.session) {
      setError(
        signUpError
          ? `가입하지 못했습니다: ${signUpError.message}`
          : '이메일 확인이 켜져 있어 바로 가입할 수 없습니다.'
      )
      setStep(1)
      setIsLoading(false)
      return
    }
    const saved = await saveInterestThemes(picked)
    if (!saved.ok) {
      // 계정은 만들어졌으므로 관심 테마 선택 화면에서 이어서 고르게 한다.
      router.push('/onboarding/themes')
      router.refresh()
      return
    }
    const next = new URLSearchParams(window.location.search).get('next')
    router.push(safeNextPath(next, '/'))
    router.refresh()
  }

  return (
    <div className={cn('mx-auto flex w-full flex-col gap-6', step === 1 ? 'max-w-sm' : 'max-w-2xl', className)} {...props}>
      <AuthHero />
      {step === 1 ? (
        <Card>
          <CardHeader className="gap-2">
            <Steps current={1} />
            <CardTitle className="font-heading text-lg">
              <h2>회원 가입</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleNext}>
              <FieldGroup>
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <Field>
                  <FieldLabel htmlFor="email">이메일</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">비밀번호</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="repeat-password">비밀번호 확인</FieldLabel>
                  <Input
                    id="repeat-password"
                    type="password"
                    required
                    value={repeatPassword}
                    onChange={(e) => setRepeatPassword(e.target.value)}
                  />
                </Field>
                <Button type="submit" className="w-full">
                  다음
                </Button>
                <p className="text-center text-sm">
                  이미 계정이 있나요?{' '}
                  <Link href="/auth/login" className="underline underline-offset-4">
                    로그인
                  </Link>
                </p>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="gap-2">
            <Steps current={2} />
            <CardTitle className="font-heading text-lg">
              <h2>관심 테마를 골라 주세요</h2>
            </CardTitle>
            <CardDescription>
              {MIN_INTEREST_THEMES}개 이상 고르면 홈에서 따로 모아 보여 드립니다. 나중에 사용자 설정에서 바꿀 수 있습니다.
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
              <div className="flex gap-1">
                <Button variant="ghost" onClick={() => setStep(1)} disabled={isLoading}>
                  이전
                </Button>
                <Button onClick={handleComplete} disabled={picked.length < MIN_INTEREST_THEMES || isLoading}>
                  {isLoading ? '가입하는 중...' : '가입 완료'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
