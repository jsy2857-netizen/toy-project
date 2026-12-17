import { OnboardingForm } from '@/components/onboarding-form'
import { PageShell } from '@/components/page-shell'
import { getProfile } from '@/lib/home/repository'

export default async function OnboardingThemesPage() {
  const profile = await getProfile()
  return (
    <PageShell>
      <OnboardingForm initial={profile.interestThemes} />
    </PageShell>
  )
}
