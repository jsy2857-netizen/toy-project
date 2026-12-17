import { formatPeriodLabel } from "./period";

export type AnalysisRow = {
  target_date: string;
  period_start: string;
  period_end: string;
  analysis_themes: {
    id: string;
    rank: number;
    name: string;
    direction: string;
    summary: string;
    mention_count: number;
    analysis_articles: { title: string; press: string; url: string; published_at: string }[];
    analysis_stocks: { code: string; name: string; market: string; relevance: number; reason: string }[];
  }[];
};

export type Direction = "direct" | "opposite";

export type ThemeListItem = {
  id: string;
  name: string;
  direction: Direction;
  summary: string;
  mentionCount: number;
  stockCount: number;
  articles: { title: string; press: string; url: string }[];
};

export type ThemeStock = {
  code: string;
  name: string;
  market: string;
  relevance: number;
  reason: string;
};

export type ThemeDetail = {
  id: string;
  name: string;
  direction: Direction;
  summary: string;
  mentionCount: number;
  periodLabel: string;
  stocks: ThemeStock[];
};

type ThemeRow = AnalysisRow["analysis_themes"][number];

const periodLabelOf = (row: AnalysisRow) => formatPeriodLabel(row.period_start, row.period_end);

function toListItem(theme: ThemeRow): ThemeListItem {
  return {
    id: theme.id,
    name: theme.name,
    direction: theme.direction as Direction,
    summary: theme.summary,
    mentionCount: theme.mention_count,
    stockCount: theme.analysis_stocks.length,
    articles: [...theme.analysis_articles]
      .sort((a, b) => b.published_at.localeCompare(a.published_at))
      .map(({ title, press, url }) => ({ title, press, url })),
  };
}

/** 목록 화면: 언급 횟수가 많은 테마부터, 근거 기사는 최근 게시 순. */
export function buildThemeList(row: AnalysisRow) {
  const themes = row.analysis_themes
    .map(toListItem)
    .sort((a, b) => b.mentionCount - a.mentionCount);
  return { periodLabel: periodLabelOf(row), themes };
}

/** 상세 화면: 관련 종목은 관련도가 높은 순서. 최신 분석에 없는 id면 undefined. */
export function buildThemeDetail(row: AnalysisRow, id: string): ThemeDetail | undefined {
  const theme = row.analysis_themes.find((t) => t.id === id);
  if (!theme) return undefined;
  return {
    id: theme.id,
    name: theme.name,
    direction: theme.direction as Direction,
    summary: theme.summary,
    mentionCount: theme.mention_count,
    periodLabel: periodLabelOf(row),
    stocks: [...theme.analysis_stocks].sort((a, b) => b.relevance - a.relevance),
  };
}

/** 받아온 시세 중 가장 늦은 종가 날짜(YYYY.MM.DD). 하나도 없으면 undefined. */
export function latestPriceDate(summaries: ({ latestDate: string } | undefined)[]): string | undefined {
  const dates = summaries.flatMap((s) => (s ? [s.latestDate] : []));
  if (dates.length === 0) return undefined;
  return dates.sort().at(-1)!.replaceAll("-", ".");
}
