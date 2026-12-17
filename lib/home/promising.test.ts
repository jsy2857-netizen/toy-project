import { describe, expect, test } from "vitest";

import type { AnalysisRow } from "@/lib/analysis/view-model";
import { mergePromising, recentTargetDates, splitHome, themeTagOf, themesOfStock } from "./promising";

const ORDER = ["AI 반도체·HBM", "방산", "조선", "사이버보안", "게임"];

const theme = (name: string, mentions: number, over: Partial<AnalysisRow["analysis_themes"][number]> = {}) => ({
  id: `${name}-${mentions}`,
  rank: 1,
  name,
  direction: "direct",
  summary: `${name} 요약 ${mentions}`,
  mention_count: mentions,
  analysis_articles: [
    { title: "오래된 기사", press: "A", url: "https://a/1", published_at: "2026-12-10T00:00:00Z" },
    { title: "최근 기사", press: "B", url: "https://a/2", published_at: "2026-12-12T00:00:00Z" },
  ],
  analysis_stocks: [
    { code: "000001", name: "낮음", market: "KOSPI", relevance: 60, reason: "r" },
    { code: "000002", name: "높음", market: "KOSPI", relevance: 90, reason: "r" },
  ],
  ...over,
});
const row = (target_date: string, themes: ReturnType<typeof theme>[]): AnalysisRow => ({
  target_date,
  period_start: "2026-12-01",
  period_end: "2026-12-07",
  analysis_themes: themes,
});

describe("recentTargetDates", () => {
  test("접속한 날(한국 시간)과 그 전 6일을 오래된 날부터 돌려준다", () => {
    // 2026-12-16 16:00 UTC는 한국 시간으로 12월 17일 오전 1시다.
    expect(recentTargetDates(new Date("2026-12-16T16:00:00Z"))).toEqual([
      "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17",
    ]);
  });
});

describe("mergePromising", () => {
  const rows = [
    row("2026-12-15", [theme("방산", 10), theme("조선", 30)]),
    row("2026-12-17", [theme("방산", 28), theme("사이버보안", 34)]),
    row("2026-12-16", [theme("방산", 12), theme("조선", 20)]),
  ];

  test("같은 테마는 한 줄로 합치고 유망 일수는 나온 분석 수다", () => {
    const merged = mergePromising(rows, ORDER);
    expect(merged.map((t) => [t.name, t.days])).toEqual([
      ["방산", 3],
      ["조선", 2],
      ["사이버보안", 1],
    ]);
  });

  test("내용은 대상 일자가 가장 최근인 분석의 것을 쓰고 언급 횟수는 더하지 않는다", () => {
    const [defense] = mergePromising(rows, ORDER);
    expect(defense).toMatchObject({ lastDate: "2026-12-17", mentionCount: 28, summary: "방산 요약 28" });
    expect(defense.stocks.map((s) => s.name)).toEqual(["높음", "낮음"]);
    expect(defense.articles.map((a) => a.title)).toEqual(["최근 기사", "오래된 기사"]);
  });

  test("유망 일수가 같으면 최신 언급 횟수가 많은 순, 그래도 같으면 테마 목록 순서로 놓는다", () => {
    const merged = mergePromising(
      [row("2026-12-17", [theme("게임", 5), theme("조선", 5), theme("사이버보안", 9)])],
      ORDER
    );
    expect(merged.map((t) => t.name)).toEqual(["사이버보안", "조선", "게임"]);
  });

  test("분석이 하나도 없으면 빈 목록이다", () => {
    expect(mergePromising([], ORDER)).toEqual([]);
  });
});

describe("splitHome", () => {
  const promising = mergePromising(
    [row("2026-12-17", [theme("방산", 28), theme("조선", 20), theme("사이버보안", 34), theme("게임", 3)])],
    ORDER
  );

  test("관심 테마는 유망인 것을 위에, 아닌 것은 테마 목록 순서로 아래에 놓고 나머지는 유망 테마 묶음이 된다", () => {
    const { mine, rest } = splitHome(promising, ["AI 반도체·HBM", "조선", "방산"], ORDER);
    expect(mine.map((m) => [m.name, Boolean(m.theme)])).toEqual([
      ["방산", true],
      ["조선", true],
      ["AI 반도체·HBM", false],
    ]);
    expect(rest.map((t) => t.name)).toEqual(["사이버보안", "게임"]);
  });

  test("분석이 없으면 관심 테마는 모두 유망이 아닌 줄이다", () => {
    const { mine, rest } = splitHome([], ["방산", "조선"], ORDER);
    expect(mine.every((m) => !m.theme)).toBe(true);
    expect(rest).toEqual([]);
  });
});

describe("테마 태그", () => {
  const promising = mergePromising([row("2026-12-17", [theme("조선", 20), theme("방산", 28)])], ORDER);
  const themeStocks = [
    { theme_name: "AI 반도체·HBM", code: "000660" },
    { theme_name: "방산", code: "012450" },
    { theme_name: "조선", code: "012450" },
    { theme_name: "게임", code: "259960" },
    { theme_name: "AI 반도체·HBM", code: "259960" },
  ];

  test("속한 테마 중 유망 테마를 유망 정렬로 먼저, 나머지는 테마 목록 순서로 놓는다", () => {
    expect(themesOfStock("012450", themeStocks, promising, ORDER)).toEqual(["방산", "조선"]);
    expect(themesOfStock("259960", themeStocks, promising, ORDER)).toEqual(["AI 반도체·HBM", "게임"]);
  });

  test("유망 테마면 강조하고 둘 이상이면 외 N을 붙인다", () => {
    expect(themeTagOf("012450", themeStocks, promising, ORDER)).toEqual({ name: "방산", hot: true, more: 1 });
  });

  test("유망 테마가 없으면 테마 목록 순서로 첫째를 흐리게 보여 준다", () => {
    expect(themeTagOf("000660", themeStocks, promising, ORDER)).toEqual({ name: "AI 반도체·HBM", hot: false, more: 0 });
    expect(themeTagOf("259960", themeStocks, promising, ORDER)).toEqual({ name: "AI 반도체·HBM", hot: false, more: 1 });
  });

  test("어느 테마에도 없는 종목은 null이다", () => {
    expect(themeTagOf("999999", themeStocks, promising, ORDER)).toBeNull();
  });

  test("유망 테마 목록이 바뀌어도 종목의 테마는 그대로이고 강조만 바뀐다", () => {
    const none = themeTagOf("012450", themeStocks, [], ORDER);
    expect(none).toEqual({ name: "방산", hot: false, more: 1 });
  });
});
