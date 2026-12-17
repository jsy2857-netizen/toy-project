import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { decideAccess } from '@/lib/access'
import { MIN_INTEREST_THEMES, normalizeInterestThemes } from '@/lib/interest-themes'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims

  // Every screen requires a signed-in user with at least three interest themes.
  let interestCount = 0
  if (user) {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('interest_themes')
      .eq('id', user.sub)
      .maybeSingle()
    // A failed lookup says nothing about the interest themes, so do not send the user to the picker.
    interestCount = error ? MIN_INTEREST_THEMES : normalizeInterestThemes(profile?.interest_themes).length
  }

  const { pathname, search } = request.nextUrl
  const target = decideAccess({
    pathname,
    search,
    signedIn: Boolean(user),
    interestCount,
    isNavigation: request.method === 'GET' || request.method === 'HEAD',
  })
  if (target) {
    const redirect = NextResponse.redirect(new URL(target, request.url))
    // Keep refreshed auth cookies on the redirect so the session is not dropped.
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse
}
