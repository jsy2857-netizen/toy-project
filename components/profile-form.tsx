'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Panel } from '@/components/panel'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'

export function ProfileForm({ email, displayName }: { email: string; displayName: string }) {
  const [name, setName] = useState(displayName)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage(null)
    setError(null)

    const supabase = createClient()
    const { data: claims } = await supabase.auth.getClaims()
    const userId = claims?.claims.sub
    if (!userId) {
      setError('로그인이 필요합니다.')
      setIsLoading(false)
      return
    }

    const { data, error } = await supabase.from('profiles').update({ display_name: name }).eq('id', userId).select('id')

    if (error) setError('이름을 저장하지 못했습니다.')
    else if (!data?.length) setError('프로필을 찾지 못했습니다.')
    else {
      setMessage('이름을 저장했습니다.')
      router.refresh()
    }
    setIsLoading(false)
  }

  return (
    <Panel title="프로필">
      <form onSubmit={handleSave} className="px-(--card-spacing)">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">이메일</FieldLabel>
            <Input id="email" type="email" value={email} readOnly disabled />
          </Field>
          <Field>
            <FieldLabel htmlFor="display-name">표시 이름</FieldLabel>
            <Input id="display-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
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
          <div>
            <Button type="submit" variant="outline" disabled={isLoading}>
              {isLoading ? '저장하는 중...' : '이름 저장'}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </Panel>
  )
}
