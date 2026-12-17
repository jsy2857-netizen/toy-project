import { cache } from "react";

import { SELECT_ANALYSIS } from "@/lib/analysis/repository";
import type { AnalysisRow } from "@/lib/analysis/view-model";
import { normalizeInterestThemes } from "@/lib/interest-themes";
import { createClient } from "@/lib/supabase/server";

export type ThemeStockRow = { theme_name: string; code: string; name: string; market: string };
export type WatchedRow = { code: string; name: string; market: string };

/** 대상 일자가 주어진 날짜들 안에 있는 분석을 모두 불러온다. */
export async function getAnalysisRows(targetDates: string[]): Promise<AnalysisRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("analyses")
    .select(SELECT_ANALYSIS)
    .in("target_date", targetDates)
    .order("target_date", { ascending: false });
  if (error) throw new Error(`분석을 불러오지 못했습니다: ${error.message}`);
  return (data ?? []) as unknown as AnalysisRow[];
}

export const getThemeStocks = cache(async (): Promise<ThemeStockRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("theme_stocks").select("theme_name, code, name, market");
  if (error) throw new Error(`테마 종목을 불러오지 못했습니다: ${error.message}`);
  return data ?? [];
});

export const getProfile = cache(async () => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("로그인이 필요합니다.");
  const { data, error } = await supabase
    .from("profiles")
    .select("email, display_name, interest_themes")
    .eq("id", userId)
    .single();
  if (error) throw new Error(`프로필을 불러오지 못했습니다: ${error.message}`);
  return {
    userId,
    email: data.email as string,
    displayName: (data.display_name as string | null) ?? "",
    interestThemes: normalizeInterestThemes(data.interest_themes),
  };
});

/** 지켜보는 종목, 담은 순서대로(먼저 담은 종목이 위). */
export const getWatched = cache(async (): Promise<WatchedRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("watched_stocks")
    .select("code, name, market")
    .order("created_at", { ascending: true });
  if (error) throw new Error(`지켜보는 종목을 불러오지 못했습니다: ${error.message}`);
  return data ?? [];
});
