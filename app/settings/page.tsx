import { BackLink } from '@/components/back-link'
import { InterestForm } from '@/components/interest-form'
import { PageShell } from '@/components/page-shell'
import { ProfileForm } from '@/components/profile-form'
import { getProfile } from '@/lib/home/repository'

export default async function SettingsPage() {
  const profile = await getProfile()

  return (
    <PageShell>
      <BackLink href="/">홈</BackLink>
      <h1 className="font-heading text-[1.625rem] font-bold tracking-tight">사용자 설정</h1>
      <ProfileForm email={profile.email} displayName={profile.displayName} />
      <InterestForm initial={profile.interestThemes} />
    </PageShell>
  )
}
