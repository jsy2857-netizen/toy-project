import { describe, expect, test, vi } from "vitest";

import { analysisPeriod } from "./period";
import { saveAnalysis } from "./save";
import type { AnalysisDraft, CollectedArticles } from "./validate";

const period = analysisPeriod("2026-12-17");
const article = (n: number) => ({
  title: `기사 ${n}`,
  press: "연합뉴스",
  url: `https://news.google.com/rss/articles/${n}`,
  publishedAt: "2026-12-15T03:00:00.000Z",
});
const stock = (n: number) => ({
  code: String(100000 + n),
  name: `종목${n}`,
  market: "KOSPI" as const,
  relevance: 90 - n,
  reason: "이유",
});

const names = ["방산", "조선", "원전·SMR"];
const collected: CollectedArticles = Object.fromEntries(
  names.map((n, i) => [n, [article(i * 10 + 1), article(i * 10 + 2), article(i * 10 + 3)]])
);
const draft = (): AnalysisDraft => ({
  themes: names.map((name, i) => ({
    name,
    direction: "direct" as const,
    summary: "요약",
    articles: [article(i * 10 + 1), article(i * 10 + 2), article(i * 10 + 3)].slice(0, i + 1),
    stocks: [stock(1), stock(2), stock(3)],
  })),
});

const themeStocks = Object.fromEntries(names.map((n) => [n, [1, 2, 3].map((i) => stock(i).code)]));

const deps = () => ({
  getThemeStocks: vi.fn(async () => themeStocks),
  hasAnalysis: vi.fn(async () => false),
  verifyStock: vi.fn(async () => undefined),
  save: vi.fn<(payload: unknown) => Promise<string>>(async () => "analysis-id"),
});

describe("분석 절차의 저장 단계", () => {
  test("대상 일자의 분석이 이미 있으면 저장하지 않고 건너뛴다", async () => {
    const d = deps();
    d.hasAnalysis.mockResolvedValue(true);
    const result = await saveAnalysis({ targetDate: "2026-12-17", period, draft: draft(), collected, ...d });
    expect(result).toEqual({ status: "skipped" });
    expect(d.save).not.toHaveBeenCalled();
  });

  test("검증에 실패하면 저장하지 않고 오류를 알린다", async () => {
    const d = deps();
    const bad = draft();
    bad.themes[0].articles = [article(999)];
    const result = await saveAnalysis({ targetDate: "2026-12-17", period, draft: bad, collected, ...d });
    expect(result.status).toBe("invalid");
    expect(d.save).not.toHaveBeenCalled();
  });

  test("관련 종목이 그 테마의 테마 종목 밖이면 저장하지 않는다", async () => {
    const d = deps();
    d.getThemeStocks.mockResolvedValue({ ...themeStocks, 방산: [] });
    const result = await saveAnalysis({ targetDate: "2026-12-17", period, draft: draft(), collected, ...d });
    expect(result.status).toBe("invalid");
    expect(JSON.stringify(result)).toContain("테마 종목");
    expect(d.save).not.toHaveBeenCalled();
  });

  test("시세가 조회되지 않는 종목코드가 있으면 저장하지 않는다", async () => {
    const d = deps();
    d.verifyStock.mockRejectedValueOnce(new Error("조회 안 됨"));
    const result = await saveAnalysis({ targetDate: "2026-12-17", period, draft: draft(), collected, ...d });
    expect(result.status).toBe("invalid");
    expect(JSON.stringify(result)).toContain("100001");
    expect(d.save).not.toHaveBeenCalled();
  });

  test("통과하면 기간과 함께 저장하고 언급 횟수는 저장되는 근거 기사 수와 같다", async () => {
    const d = deps();
    const result = await saveAnalysis({ targetDate: "2026-12-17", period, draft: draft(), collected, ...d });
    expect(result).toEqual({ status: "saved", id: "analysis-id" });

    const payload = d.save.mock.calls[0][0] as {
      target_date: string;
      period_start: string;
      period_end: string;
      themes: { name: string; articles: unknown[]; mention_count?: number }[];
    };
    expect(payload.target_date).toBe("2026-12-17");
    expect(payload.period_start).toBe("2026-12-10");
    expect(payload.period_end).toBe("2026-12-16");
    expect(payload.themes.map((t) => [t.name, t.articles.length])).toEqual([
      ["원전·SMR", 3],
      ["조선", 2],
      ["방산", 1],
    ]);
  });

  test("테마는 근거 기사가 많은 순서로 저장한다", async () => {
    const d = deps();
    await saveAnalysis({ targetDate: "2026-12-17", period, draft: draft(), collected, ...d });
    const payload = d.save.mock.calls[0][0] as { themes: { name: string }[] };
    expect(payload.themes.map((t) => t.name)).toEqual(["원전·SMR", "조선", "방산"]);
  });
});
