import type { AnalysisRow, Direction } from "@/lib/analysis/view-model";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type PromisingStock = { code: string; name: string; market: string; relevance: number; reason: string };

/** 지난 7일 분석을 테마 이름으로 합친 유망 테마 한 줄. 내용은 대상 일자가 가장 최근인 분석의 것이다. */
export type PromisingTheme = {
  name: string;
  /** 그 테마가 유망 테마로 나온 분석 수 */
  days: number;
  /** 가장 최근 분석의 대상 일자, YYYY-MM-DD */
  lastDate: string;
  periodStart: string;
  periodEnd: string;
  mentionCount: number;
  direction: Direction;
  summary: string;
  articles: { title: string; press: string; url: string }[];
  stocks: PromisingStock[];
};

/** 접속한 날(한국 시간)과 그 전 6일, 오래된 날부터 7개의 대상 일자(YYYY-MM-DD). */
export function recentTargetDates(now: Date): string[] {
  const todayKstMidnight = Math.floor((now.getTime() + KST_OFFSET_MS) / DAY_MS) * DAY_MS;
  return Array.from({ length: 7 }, (_, i) =>
    new Date(todayKstMidnight - (6 - i) * DAY_MS).toISOString().slice(0, 10)
  );
}

/** 유망 일수가 많은 순, 같으면 최신 언급 횟수가 많은 순, 그래도 같으면 테마 목록 순서. */
export function comparePromising(themeOrder: string[]) {
  const index = (name: string) => {
    const i = themeOrder.indexOf(name);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  return (a: PromisingTheme, b: PromisingTheme) =>
    b.days - a.days || b.mentionCount - a.mentionCount || index(a.name) - index(b.name);
}

/** 지난 7일 동안 저장된 분석을 모두 모아 같은 테마를 한 줄로 합친다. */
export function mergePromising(rows: AnalysisRow[], themeOrder: string[]): PromisingTheme[] {
  const byName = new Map<string, { days: number; row: AnalysisRow; theme: AnalysisRow["analysis_themes"][number] }>();
  for (const row of rows) {
    for (const theme of row.analysis_themes) {
      const seen = byName.get(theme.name);
      if (!seen) byName.set(theme.name, { days: 1, row, theme });
      else if (row.target_date > seen.row.target_date) byName.set(theme.name, { days: seen.days + 1, row, theme });
      else seen.days += 1;
    }
  }
  return [...byName.values()]
    .map(({ days, row, theme }): PromisingTheme => ({
      name: theme.name,
      days,
      lastDate: row.target_date,
      periodStart: row.period_start,
      periodEnd: row.period_end,
      mentionCount: theme.mention_count,
      direction: theme.direction as Direction,
      summary: theme.summary,
      articles: [...theme.analysis_articles]
        .sort((a, b) => b.published_at.localeCompare(a.published_at))
        .map(({ title, press, url }) => ({ title, press, url })),
      stocks: [...theme.analysis_stocks].sort((a, b) => b.relevance - a.relevance),
    }))
    .sort(comparePromising(themeOrder));
}

export type InterestRow = { name: string; theme?: PromisingTheme };

/**
 * 홈의 두 묶음. 관심 테마는 유망인 것을 위에 정렬해 놓고 아닌 것은 테마 목록 순서로 그 아래에 둔다.
 * 유망 테마 묶음은 관심 테마를 뺀 나머지다.
 */
export function splitHome(promising: PromisingTheme[], interests: string[], themeOrder: string[]) {
  const interestSet = new Set(interests);
  const hot = promising.filter((t) => interestSet.has(t.name));
  const hotNames = new Set(hot.map((t) => t.name));
  const cold = themeOrder.filter((n) => interestSet.has(n) && !hotNames.has(n));
  const mine: InterestRow[] = [
    ...hot.map((theme) => ({ name: theme.name, theme })),
    ...cold.map((name) => ({ name })),
  ];
  const rest = promising.filter((t) => !interestSet.has(t.name));
  return { mine, rest };
}

/** 종목이 속한 테마 이름. 지난 7일 유망 테마가 먼저(유망 정렬), 나머지는 테마 목록 순서. */
export function themesOfStock(
  code: string,
  themeStocks: { theme_name: string; code: string }[],
  promising: PromisingTheme[],
  themeOrder: string[]
): string[] {
  const names = new Set(themeStocks.filter((r) => r.code === code).map((r) => r.theme_name));
  const hot = promising.filter((t) => names.has(t.name)).map((t) => t.name);
  const hotSet = new Set(hot);
  const cold = themeOrder.filter((n) => names.has(n) && !hotSet.has(n));
  return [...hot, ...cold];
}

export type ThemeTag = { name: string; hot: boolean; more: number } | null;

/** 목록 줄에 붙는 테마 태그. 속한 테마가 없으면 null("테마 없음"). */
export function themeTagOf(
  code: string,
  themeStocks: { theme_name: string; code: string }[],
  promising: PromisingTheme[],
  themeOrder: string[]
): ThemeTag {
  const names = themesOfStock(code, themeStocks, promising, themeOrder);
  if (names.length === 0) return null;
  const hot = promising.some((t) => t.name === names[0]);
  return { name: names[0], hot, more: names.length - 1 };
}
