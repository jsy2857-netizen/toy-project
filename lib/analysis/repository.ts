import { createClient } from "@/lib/supabase/server";

import type { AnalysisRow } from "./view-model";

export const SELECT_ANALYSIS = `
  target_date, period_start, period_end,
  analysis_themes (
    id, rank, name, direction, summary, mention_count,
    analysis_articles ( title, press, url, published_at ),
    analysis_stocks ( code, name, market, relevance, reason )
  )
`;

/** 대상 일자가 가장 최근인 분석 하나. 저장된 분석이 없으면 null. */
export async function getLatestAnalysisRow(): Promise<AnalysisRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("analyses")
    .select(SELECT_ANALYSIS)
    .order("target_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`분석을 불러오지 못했습니다: ${error.message}`);
  return (data as AnalysisRow | null) ?? null;
}
