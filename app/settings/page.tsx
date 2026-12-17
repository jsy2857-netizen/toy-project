import { redirect } from 'next/navigation'

import { ProfileForm } from '@/components/profile-form'
import { createClient } from '@/lib/supabase/server'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: claimsData } = await supabase.auth.getClaims()
  if (!claimsData?.claims) {
    redirect('/auth/login?next=/settings')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, display_name')
    .eq('id', claimsData.claims.sub)
    .single()

  return (
    <main className="flex flex-1 items-start justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <ProfileForm
          email={profile?.email ?? ''}
          displayName={profile?.display_name ?? ''}
        />
      </div>
    </main>
  )
}
