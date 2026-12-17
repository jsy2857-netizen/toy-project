import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import Home from "@/app/page";
import type { AnalysisRow } from "@/lib/analysis/view-model";

const getLatestAnalysisRow = vi.fn();
vi.mock("@/lib/analysis/repository", () => ({
  getLatestAnalysisRow: () => getLatestAnalysisRow(),
}));

const article = (n: number) => ({
  title: `기사 ${n}`,
  press: "연합뉴스",
  url: `https://news.example.com/${n}`,
  published_at: `2026-12-1${n}T00:00:00Z`,
});

const theme = (id: string, name: string, direction: string, mentions: number): AnalysisRow["analysis_themes"][number] => ({
  id,
  rank: 1,
  name,
  direction,
  summary: `${name} 요약`,
  mention_count: mentions,
  analysis_articles: [article(1), article(2)],
  analysis_stocks: [],
});

const row: AnalysisRow = {
  target_date: "2026-12-17",
  period_start: "2026-12-10",
  period_end: "2026-12-16",
  analysis_themes: [theme("a", "방산", "direct", 28), theme("b", "사이버보안", "opposite", 34)],
};

beforeEach(() => getLatestAnalysisRow.mockReset());

describe("유망 테마 목록 화면", () => {
  test("분석 기간과 유망 테마를 언급 횟수가 많은 순서로 보여 준다", async () => {
    getLatestAnalysisRow.mockResolvedValue(row);
    render(await Home());

    expect(screen.getByRole("heading", { level: 1, name: "이번 주 유망 테마" })).toBeInTheDocument();
    expect(screen.getByText("2026.12.10–2026.12.16 뉴스 기준")).toBeInTheDocument();

    const names = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(names).toEqual(["사이버보안", "방산"]);
    expect(screen.getByText("언급 34건")).toBeInTheDocument();
    expect(screen.getByText("반대편 수혜")).toBeInTheDocument();
  });

  test("투자 권유가 아니라는 안내가 보인다", async () => {
    getLatestAnalysisRow.mockResolvedValue(row);
    render(await Home());
    expect(screen.getByText(/투자 권유가 아닌 참고 정보/)).toBeInTheDocument();
  });

  test("저장된 분석이 없으면 오류 대신 빈 상태 안내가 보인다", async () => {
    getLatestAnalysisRow.mockResolvedValue(null);
    render(await Home());

    expect(screen.getByText("아직 정리된 테마가 없습니다")).toBeInTheDocument();
    expect(screen.queryByText(/뉴스 기준/)).not.toBeInTheDocument();
    expect(screen.getByText(/투자 권유가 아닌 참고 정보/)).toBeInTheDocument();
  });

  test("테마 카드마다 상세 화면으로 가는 링크가 있다", async () => {
    getLatestAnalysisRow.mockResolvedValue(row);
    render(await Home());
    const list = screen.getByRole("list", { name: "유망 테마" });
    expect(within(list).getAllByRole("link", { name: /관련 종목/ }).map((a) => a.getAttribute("href"))).toEqual([
      "/themes/b",
      "/themes/a",
    ]);
  });
});
