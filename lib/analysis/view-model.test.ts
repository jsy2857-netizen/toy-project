import { describe, expect, test } from "vitest";

import { buildThemeDetail, buildThemeList, latestPriceDate, type AnalysisRow } from "./view-model";

const article = (n: number, publishedAt: string) => ({
  title: `기사 ${n}`,
  press: "연합뉴스",
  url: `https://example.com/${n}`,
  published_at: publishedAt,
});

const stock = (code: string, relevance: number) => ({
  code,
  name: `종목${code}`,
  market: "KOSPI",
  relevance,
  reason: "이유",
});

const row: AnalysisRow = {
  target_date: "2026-12-17",
  period_start: "2026-12-10",
  period_end: "2026-12-16",
  analysis_themes: [
    {
      id: "t-small",
      rank: 1,
      name: "조선",
      direction: "direct",
      summary: "요약 A",
      mention_count: 2,
      analysis_articles: [article(1, "2026-12-11T00:00:00Z"), article(2, "2026-12-15T00:00:00Z")],
      analysis_stocks: [stock("000001", 70), stock("000002", 95), stock("000003", 80)],
    },
    {
      id: "t-big",
      rank: 2,
      name: "사이버보안",
      direction: "opposite",
      summary: "요약 B",
      mention_count: 3,
      analysis_articles: [
        article(3, "2026-12-12T00:00:00Z"),
        article(4, "2026-12-16T00:00:00Z"),
        article(5, "2026-12-14T00:00:00Z"),
      ],
      analysis_stocks: [stock("000010", 90), stock("000011", 60), stock("000012", 75)],
    },
  ],
};

describe("유망 테마 목록 구성", () => {
  test("분석 기간 표기와 함께 언급 횟수가 많은 테마부터 보여 준다", () => {
    const list = buildThemeList(row);
    expect(list.periodLabel).toBe("2026.12.10–2026.12.16 뉴스 기준");
    expect(list.themes.map((t) => t.name)).toEqual(["사이버보안", "조선"]);
    expect(list.themes[0]).toMatchObject({ mentionCount: 3, direction: "opposite", stockCount: 3 });
  });

  test("근거 기사는 최근 게시 순으로 보여 준다", () => {
    const [first] = buildThemeList(row).themes;
    expect(first.articles.map((a) => a.title)).toEqual(["기사 4", "기사 5", "기사 3"]);
    expect(first.articles[0]).toEqual({
      title: "기사 4",
      press: "연합뉴스",
      url: "https://example.com/4",
    });
  });

  test("언급 횟수는 저장된 근거 기사 수와 같다", () => {
    for (const theme of buildThemeList(row).themes) {
      expect(theme.mentionCount).toBe(theme.articles.length);
    }
  });
});

describe("테마 상세 구성", () => {
  test("관련 종목을 관련도가 높은 순서로 보여 준다", () => {
    const detail = buildThemeDetail(row, "t-small");
    expect(detail?.stocks.map((s) => [s.code, s.relevance])).toEqual([
      ["000002", 95],
      ["000003", 80],
      ["000001", 70],
    ]);
  });

  test("분석 기간 표기와 테마 정보를 담는다", () => {
    const detail = buildThemeDetail(row, "t-big");
    expect(detail).toMatchObject({
      name: "사이버보안",
      direction: "opposite",
      summary: "요약 B",
      mentionCount: 3,
      periodLabel: "2026.12.10–2026.12.16 뉴스 기준",
    });
  });

  test("최신 분석에 없는 테마 id는 undefined다", () => {
    expect(buildThemeDetail(row, "nope")).toBeUndefined();
  });
});

describe("시세 기준일", () => {
  test("종목들의 가장 늦은 종가 날짜를 YYYY.MM.DD로 돌려준다", () => {
    expect(
      latestPriceDate([
        { latestDate: "2026-12-15" },
        undefined,
        { latestDate: "2026-12-16" },
      ])
    ).toBe("2026.12.16");
  });

  test("시세를 하나도 받지 못하면 undefined다", () => {
    expect(latestPriceDate([undefined, undefined])).toBeUndefined();
  });
});
