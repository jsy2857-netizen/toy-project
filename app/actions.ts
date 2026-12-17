'use server'

import { hasEnoughInterests, normalizeInterestThemes } from '@/lib/interest-themes'
import { getListedStocks } from '@/lib/market/data'
import { createClient } from '@/lib/supabase/server'

export type ActionResult = { ok: true } | { ok: false; error: string }

async function signedInUserId() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return { supabase, userId: data?.claims.sub }
}

/** 종목을 지켜보기에 담거나 뺀다. 같은 종목은 한 번만 담기고, 반복해서 불러도 결과가 같다. */
export async function setWatched(code: string, watched: boolean): Promise<ActionResult> {
  if (!/^\d{6}$/.test(code)) return { ok: false, error: '종목코드가 올바르지 않습니다.' }
  const { supabase, userId } = await signedInUserId()
  if (!userId) return { ok: false, error: '로그인이 필요합니다.' }

  if (!watched) {
    const { error } = await supabase.from('watched_stocks').delete().eq('code', code)
    return error ? { ok: false, error: '지켜보기를 바꾸지 못했습니다.' } : { ok: true }
  }

  const stock = (await getListedStocks()).find((s) => s.code === code)
  if (!stock) return { ok: false, error: '상장 종목 목록에 없는 종목입니다.' }
  const { error } = await supabase
    .from('watched_stocks')
    .upsert({ user_id: userId, code, name: stock.name, market: stock.market }, { onConflict: 'user_id,code', ignoreDuplicates: true })
  return error ? { ok: false, error: '지켜보기를 바꾸지 못했습니다.' } : { ok: true }
}

/** 관심 테마를 저장한다. 테마 목록에 있는 이름만 남기고 3개 미만이면 저장하지 않는다. */
export async function saveInterestThemes(names: string[]): Promise<ActionResult> {
  const themes = normalizeInterestThemes(names)
  if (!hasEnoughInterests(themes)) return { ok: false, error: '관심 테마를 3개 이상 골라 주세요.' }
  const { supabase, userId } = await signedInUserId()
  if (!userId) return { ok: false, error: '로그인이 필요합니다.' }
  const { data, error } = await supabase
    .from('profiles')
    .update({ interest_themes: themes })
    .eq('id', userId)
    .select('id')
  if (error || !data?.length) return { ok: false, error: '관심 테마를 저장하지 못했습니다.' }
  return { ok: true }
}
