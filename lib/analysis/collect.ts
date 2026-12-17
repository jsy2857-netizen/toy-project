import { buildRssUrl, filterInPeriod, parseRss, type Article } from "./news";
import { analysisPeriod, targetDateKst, type AnalysisPeriod } from "./period";
import { THEME_LIST } from "./themes";

export type CollectResult =
  | { status: "skipped"; targetDate: string }
  | {
      status: "collected";
      targetDate: string;
      period: AnalysisPeriod;
      articles: Record<string, Article[]>;
      failures: { theme: string; keyword: string; message: string }[];
    };

const CONCURRENCY = 3;

/**
 * 분석 절차의 수집 단계. DB에 대상 일자의 분석이 이미 있으면 아무것도 수집하지 않고
 * 건너뛴다. 없을 때만 테마 목록의 키워드를 하나씩 따로 조회해 분석 기간의 기사를 모은다.
 */
export async function collectCandidates(options: {
  now: Date;
  hasAnalysis: (targetDate: string) => Promise<boolean>;
  fetchText: (url: string) => Promise<string>;
}): Promise<CollectResult> {
  const targetDate = targetDateKst(options.now);
  if (await options.hasAnalysis(targetDate)) return { status: "skipped", targetDate };

  const period = analysisPeriod(targetDate);
  const jobs = THEME_LIST.flatMap((theme) =>
    theme.keywords.map((keyword) => ({ theme: theme.name, keyword }))
  );

  const found = new Map<string, Map<string, Article>>(THEME_LIST.map((t) => [t.name, new Map()]));
  const failures: { theme: string; keyword: string; message: string }[] = [];

  for (let i = 0; i < jobs.length; i += CONCURRENCY) {
    await Promise.all(
      jobs.slice(i, i + CONCURRENCY).map(async ({ theme, keyword }) => {
        try {
          const xml = await options.fetchText(buildRssUrl(keyword));
          for (const article of filterInPeriod(parseRss(xml), period)) {
            const themeArticles = found.get(theme)!;
            if (!themeArticles.has(article.url)) themeArticles.set(article.url, article);
          }
        } catch (error) {
          failures.push({ theme, keyword, message: error instanceof Error ? error.message : String(error) });
        }
      })
    );
  }

  const articles = Object.fromEntries(
    [...found].map(([theme, byUrl]) => [
      theme,
      [...byUrl.values()].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt)),
    ])
  );
  return { status: "collected", targetDate, period, articles, failures };
}
