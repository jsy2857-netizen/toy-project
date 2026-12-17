import type { Article } from "./news";
import type { AnalysisPeriod } from "./period";
import { THEME_LIST } from "./themes";

export type CollectedArticles = Record<string, Article[]>;

export type StockDraft = {
  code: string;
  name: string;
  market: "KOSPI" | "KOSDAQ";
  relevance: number;
  reason: string;
};

export type ThemeDraft = {
  name: string;
  direction: "direct" | "opposite";
  summary: string;
  articles: Article[];
  stocks: StockDraft[];
};

export type AnalysisDraft = { themes: ThemeDraft[] };

/** 테마 이름 → 그 테마의 테마 종목 코드들 */
export type ThemeStockCodes = Record<string, string[]>;

/** 분석 초안이 스펙의 데이터 규칙을 지키는지 확인하고, 어긴 항목을 설명하는 목록을 돌려준다. */
export function validateAnalysis(
  draft: AnalysisDraft,
  collected: CollectedArticles,
  period: AnalysisPeriod,
  themeStocks: ThemeStockCodes
): string[] {
  const errors: string[] = [];
  const themeNames = new Set(THEME_LIST.map((t) => t.name));

  if (draft.themes.length < 3 || draft.themes.length > 5) {
    errors.push(`유망 테마는 3–5개여야 합니다(현재 ${draft.themes.length}개).`);
  }

  const seenThemes = new Set<string>();
  for (const theme of draft.themes) {
    const at = `[${theme.name}]`;
    if (!themeNames.has(theme.name)) errors.push(`${at} 테마 목록에 없는 테마입니다.`);
    if (seenThemes.has(theme.name)) errors.push(`${at} 같은 테마가 두 번 들어 있습니다.`);
    seenThemes.add(theme.name);

    if (theme.direction !== "direct" && theme.direction !== "opposite") {
      errors.push(`${at} 수혜 방향은 direct 또는 opposite여야 합니다.`);
    }
    if (!theme.summary.trim()) errors.push(`${at} 판단 요약이 비어 있습니다.`);

    if (theme.articles.length === 0) errors.push(`${at} 근거 기사가 한 건 이상 있어야 합니다.`);
    const pool = new Set((collected[theme.name] ?? []).map((a) => a.url));
    const seenUrls = new Set<string>();
    for (const article of theme.articles) {
      if (!pool.has(article.url)) {
        errors.push(`${at} 이번 실행에서 이 테마 키워드로 수집하지 않은 기사입니다: ${article.title}`);
      }
      const time = Date.parse(article.publishedAt);
      if (!(time >= period.start.getTime() && time < period.end.getTime())) {
        errors.push(`${at} 게시 시각이 분석 기간 밖입니다: ${article.title}`);
      }
      if (seenUrls.has(article.url)) errors.push(`${at} 근거 기사가 중복되었습니다: ${article.title}`);
      seenUrls.add(article.url);
    }

    if (theme.stocks.length < 3 || theme.stocks.length > 5) {
      errors.push(`${at} 관련 종목은 3–5개여야 합니다(현재 ${theme.stocks.length}개).`);
    }
    const seenCodes = new Set<string>();
    const allowed = new Set(themeStocks[theme.name] ?? []);
    for (const stock of theme.stocks) {
      if (!allowed.has(stock.code)) {
        errors.push(`${at} 관련 종목은 그 테마의 테마 종목 안에 있어야 합니다(먼저 analysis:theme-stocks로 저장): ${stock.name} ${stock.code}`);
      }
      if (!/^\d{6}$/.test(stock.code)) errors.push(`${at} 종목코드는 6자리 숫자여야 합니다: ${stock.name} ${stock.code}`);
      if (seenCodes.has(stock.code)) errors.push(`${at} 종목이 중복되었습니다: ${stock.name}`);
      seenCodes.add(stock.code);
      if (!Number.isInteger(stock.relevance) || stock.relevance < 0 || stock.relevance > 100) {
        errors.push(`${at} 관련도는 0–100 정수여야 합니다: ${stock.name} ${stock.relevance}`);
      }
      if (stock.market !== "KOSPI" && stock.market !== "KOSDAQ") {
        errors.push(`${at} 시장은 KOSPI 또는 KOSDAQ이어야 합니다: ${stock.name}`);
      }
      if (!stock.reason.trim()) errors.push(`${at} 관련도 이유가 비어 있습니다: ${stock.name}`);
    }
  }
  return errors;
}
