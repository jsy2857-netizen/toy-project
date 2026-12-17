import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import ThemePage from "@/app/themes/[id]/page";
import type { AnalysisRow } from "@/lib/analysis/view-model";

const getLatestAnalysisRow = vi.fn();
vi.mock("@/lib/analysis/repository", () => ({
  getLatestAnalysisRow: () => getLatestAnalysisRow(),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
// 시세 영역은 비동기 서버 컴포넌트라 이 화면 테스트에서는 코드만 보여 주는 자리표시로 대신한다.
vi.mock("@/components/stock-price", () => ({
  loadPrice: vi.fn(async () => undefined),
  StockPrice: ({ code }: { code: string }) => <div data-testid="price">{code}</div>,
}));
vi.mock("@/components/price-date", () => ({ PriceDate: () => null }));

const stock = (code: string, name: string, relevance: number) => ({
  code,
  name,
  market: "KOSDAQ",
  relevance,
  reason: `${name} 이유`,
});

const row: AnalysisRow = {
  target_date: "2026-12-17",
  period_start: "2026-12-10",
  period_end: "2026-12-16",
  analysis_themes: [
    {
      id: "sec",
      rank: 1,
      name: "사이버보안",
      direction: "opposite",
      summary: "해킹 사고 증가 요약",
      mention_count: 34,
      analysis_articles: [],
      analysis_stocks: [stock("000020", "낮은종목", 60), stock("000010", "높은종목", 93), stock("000030", "중간종목", 80)],
    },
  ],
};

beforeEach(() => getLatestAnalysisRow.mockReset());

describe("테마 상세 화면", () => {
  test("테마 정보와 분석 기간을 보여 준다", async () => {
    getLatestAnalysisRow.mockResolvedValue(row);
    render(await ThemePage({ params: Promise.resolve({ id: "sec" }) }));

    expect(screen.getByRole("heading", { level: 1, name: "사이버보안" })).toBeInTheDocument();
    expect(screen.getByText("언급 34건")).toBeInTheDocument();
    expect(screen.getByText("반대편 수혜")).toBeInTheDocument();
    expect(screen.getByText("해킹 사고 증가 요약")).toBeInTheDocument();
    expect(screen.getByText(/2026\.12\.10–2026\.12\.16 뉴스 기준/)).toBeInTheDocument();
  });

  test("관련 종목을 관련도 순으로 종목명, 코드, 시장, 점수, 이유와 함께 보여 준다", async () => {
    getLatestAnalysisRow.mockResolvedValue(row);
    render(await ThemePage({ params: Promise.resolve({ id: "sec" }) }));

    const items = within(screen.getByRole("list", { name: "관련 종목" })).getAllByRole("listitem");
    expect(items.map((li) => within(li).getByRole("heading").textContent)).toEqual([
      "높은종목",
      "중간종목",
      "낮은종목",
    ]);
    const first = items[0];
    expect(within(first).getByText("000010 · KOSDAQ")).toBeInTheDocument();
    expect(within(first).getByRole("meter", { name: "관련도" })).toHaveAttribute("aria-valuenow", "93");
    expect(within(first).getByText("높은종목 이유")).toBeInTheDocument();
    expect(within(first).getByTestId("price")).toHaveTextContent("000010");
  });

  test("목록 화면으로 돌아가는 링크와 안내 문구가 있다", async () => {
    getLatestAnalysisRow.mockResolvedValue(row);
    render(await ThemePage({ params: Promise.resolve({ id: "sec" }) }));

    expect(screen.getByRole("link", { name: /유망 테마로 돌아가기/ })).toHaveAttribute("href", "/");
    expect(screen.getByText(/투자 권유가 아닌 참고 정보/)).toBeInTheDocument();
  });

  test("최신 분석에 없는 테마나 분석이 없을 때는 찾을 수 없음으로 처리한다", async () => {
    getLatestAnalysisRow.mockResolvedValue(row);
    await expect(ThemePage({ params: Promise.resolve({ id: "none" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    getLatestAnalysisRow.mockResolvedValue(null);
    await expect(ThemePage({ params: Promise.resolve({ id: "sec" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
