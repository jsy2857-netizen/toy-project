import type { AnalysisPeriod } from "./period";
import { validateAnalysis, type AnalysisDraft, type CollectedArticles, type ThemeStockCodes } from "./validate";

export type SaveResult =
  | { status: "skipped" }
  | { status: "invalid"; errors: string[] }
  | { status: "saved"; id: string };

/**
 * 분석 절차의 저장 단계. 대상 일자의 분석이 이미 있으면 건너뛰고, 없으면 초안을
 * 검증하고 모든 종목코드의 시세가 조회되는지 확인한 뒤에만 한 번에 저장한다.
 * 언급 횟수는 저장 쪽(DB 함수)이 근거 기사 수로 계산하므로 초안에 쓰지 않는다.
 */
export async function saveAnalysis(options: {
  targetDate: string;
  period: AnalysisPeriod;
  draft: AnalysisDraft;
  collected: CollectedArticles;
  hasAnalysis: (targetDate: string) => Promise<boolean>;
  verifyStock: (code: string) => Promise<unknown>;
  getThemeStocks: () => Promise<ThemeStockCodes>;
  save: (payload: unknown) => Promise<string>;
}): Promise<SaveResult> {
  const { targetDate, period, draft, collected } = options;
  if (await options.hasAnalysis(targetDate)) return { status: "skipped" };

  const errors = validateAnalysis(draft, collected, period, await options.getThemeStocks());
  for (const theme of draft.themes) {
    for (const stock of theme.stocks) {
      try {
        await options.verifyStock(stock.code);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        errors.push(`[${theme.name}] 시세가 조회되지 않는 종목코드입니다: ${stock.name} ${stock.code} (${reason})`);
      }
    }
  }
  if (errors.length > 0) return { status: "invalid", errors };

  const themes = [...draft.themes]
    .sort((a, b) => b.articles.length - a.articles.length)
    .map((theme) => ({
      name: theme.name,
      direction: theme.direction,
      summary: theme.summary,
      articles: theme.articles.map((a) => ({
        title: a.title,
        press: a.press,
        url: a.url,
        published_at: a.publishedAt,
      })),
      stocks: [...theme.stocks]
        .sort((a, b) => b.relevance - a.relevance)
        .map((s) => ({ code: s.code, name: s.name, market: s.market, relevance: s.relevance, reason: s.reason })),
    }));

  const id = await options.save({
    target_date: targetDate,
    period_start: period.startDate,
    period_end: period.endDate,
    themes,
  });
  return { status: "saved", id };
}
