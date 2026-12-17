import { Settings } from 'lucide-react'
import Link from 'next/link'

import { LogoutButton } from '@/components/logout-button'
import { buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'

/** 로그인한 화면의 공통 머리글. 로그인하지 않은 화면(로그인·회원 가입)에는 나오지 않는다. */
export async function SiteHeader() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return null

  return (
    <header className="flex items-center justify-between gap-3 border-b px-3 py-2.5 sm:px-5">
      <Link href="/" className="flex items-baseline gap-2">
        <b className="font-heading text-lg font-bold tracking-tight">국장클라쓰</b>
        <span className="text-xs text-muted-foreground max-sm:hidden">테마주 맛집</span>
      </Link>
      <nav className="flex items-center gap-1">
        <Link href="/settings" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
          <Settings aria-hidden />
          사용자 설정
        </Link>
        <LogoutButton />
      </nav>
    </header>
  )
}
