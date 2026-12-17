import { describe, expect, test, vi } from "vitest";

import { collectCandidates } from "./collect";
import { THEME_LIST } from "./themes";

const NOW = new Date("2026-12-17T01:00:00Z"); // 2026-12-17 10:00 KST

const rss = (items: { title: string; pub: string; id: string }[]) =>
  `<rss><channel>${items
    .map(
      (i) =>
        `<item><title>${i.title} - 연합뉴스</title><link>https://news.google.com/rss/articles/${i.id}</link><pubDate>${i.pub}</pubDate><source url="https://x">연합뉴스</source></item>`
    )
    .join("")}</channel></rss>`;

describe("분석 절차의 수집 단계", () => {
  test("대상 일자의 분석이 이미 있으면 기사를 수집하지 않고 건너뛴다", async () => {
    const fetchText = vi.fn();
    const result = await collectCandidates({
      now: NOW,
      hasAnalysis: async (date) => date === "2026-12-17",
      fetchText,
    });

    expect(result).toEqual({ status: "skipped", targetDate: "2026-12-17" });
    expect(fetchText).not.toHaveBeenCalled();
  });

  test("분석이 없으면 테마 목록의 모든 키워드를 하나씩 따로 조회한다", async () => {
    const fetchText = vi.fn<(url: string) => Promise<string>>(async () => rss([]));
    await collectCandidates({ now: NOW, hasAnalysis: async () => false, fetchText });

    const keywordCount = THEME_LIST.reduce((sum, t) => sum + t.keywords.length, 0);
    expect(fetchText).toHaveBeenCalledTimes(keywordCount);
    const queries = fetchText.mock.calls.map(([url]) => new URL(String(url)).searchParams.get("q"));
    expect(queries).toContain("HBM when:7d");
    expect(queries).toContain("개인정보 유출 when:7d");
  });

  test("테마마다 키워드 결과를 합치고 분석 기간 밖 기사와 중복 링크를 뺀다", async () => {
    const fetchText = vi.fn(async (url: string) => {
      const q = new URL(url).searchParams.get("q");
      if (q === "방산 when:7d")
        return rss([
          { id: "1", title: "방산 수출", pub: "Tue, 15 Dec 2026 03:00:00 GMT" },
          { id: "old", title: "오래된 기사", pub: "Mon, 01 Dec 2026 03:00:00 GMT" },
        ]);
      if (q === "방위산업 when:7d")
        return rss([
          { id: "1", title: "방산 수출", pub: "Tue, 15 Dec 2026 03:00:00 GMT" },
          { id: "2", title: "방위산업 확대", pub: "Wed, 16 Dec 2026 03:00:00 GMT" },
        ]);
      return rss([]);
    });

    const result = await collectCandidates({ now: NOW, hasAnalysis: async () => false, fetchText });
    if (result.status !== "collected") throw new Error("수집되어야 합니다");

    expect(result.targetDate).toBe("2026-12-17");
    expect(result.period.startDate).toBe("2026-12-10");
    expect(result.period.endDate).toBe("2026-12-16");
    expect(result.articles["방산"].map((a) => a.url)).toEqual([
      "https://news.google.com/rss/articles/1",
      "https://news.google.com/rss/articles/2",
    ]);
  });

  test("키워드 하나의 조회가 실패해도 나머지로 수집을 이어 가고 실패를 알린다", async () => {
    const fetchText = vi.fn(async (url: string) => {
      if (new URL(url).searchParams.get("q") === "HBM when:7d") throw new Error("boom");
      return rss([]);
    });
    const result = await collectCandidates({ now: NOW, hasAnalysis: async () => false, fetchText });
    if (result.status !== "collected") throw new Error("수집되어야 합니다");
    expect(result.failures).toEqual([{ theme: "AI 반도체·HBM", keyword: "HBM", message: "boom" }]);
  });
});
