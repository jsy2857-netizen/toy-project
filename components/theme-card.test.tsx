import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { ThemeCard } from "./theme-card";
import type { ThemeListItem } from "@/lib/analysis/view-model";

const articles = Array.from({ length: 5 }, (_, i) => ({
  title: `기사 제목 ${i + 1}`,
  press: `언론사${i + 1}`,
  url: `https://news.example.com/${i + 1}`,
}));

const theme: ThemeListItem = {
  id: "theme-1",
  name: "사이버보안",
  direction: "opposite",
  summary: "해킹 사고가 늘면서 보안 투자 필요성이 커졌습니다.",
  mentionCount: 5,
  stockCount: 4,
  articles,
};

describe("유망 테마 카드", () => {
  test("테마 이름, 언급 횟수, 수혜 방향, 판단 요약을 보여 준다", () => {
    render(<ThemeCard theme={theme} rank={1} />);
    expect(screen.getByRole("heading", { name: "사이버보안" })).toBeInTheDocument();
    expect(screen.getByText("언급 5건")).toBeInTheDocument();
    expect(screen.getByText("반대편 수혜")).toBeInTheDocument();
    expect(screen.getByText(/해킹 사고가 늘면서/)).toBeInTheDocument();
  });

  test("직접 수혜 테마에는 직접 수혜 표시가 붙는다", () => {
    render(<ThemeCard theme={{ ...theme, direction: "direct" }} rank={2} />);
    expect(screen.getByText("직접 수혜")).toBeInTheDocument();
    expect(screen.queryByText("반대편 수혜")).not.toBeInTheDocument();
  });

  test("근거 기사는 제목과 언론사가 보이고 새 탭에서 열린다", () => {
    render(<ThemeCard theme={theme} rank={1} />);
    const link = screen.getByRole("link", { name: "기사 제목 1" });
    expect(link).toHaveAttribute("href", "https://news.example.com/1");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(screen.getByText("언론사1")).toBeInTheDocument();
  });

  test("근거 기사는 3건까지 먼저 보이고 나머지는 모두 보기 안에 들어 있다", () => {
    render(<ThemeCard theme={theme} rank={1} />);
    const more = screen.getByText("근거 기사 5건 모두 보기").closest("details")!;
    expect(within(more).getAllByRole("link").map((a) => a.textContent)).toEqual([
      "기사 제목 4",
      "기사 제목 5",
    ]);
    expect(more).not.toHaveAttribute("open");
  });

  test("근거 기사가 3건 이하면 모두 보기가 없다", () => {
    render(<ThemeCard theme={{ ...theme, mentionCount: 2, articles: articles.slice(0, 2) }} rank={1} />);
    expect(screen.queryByText(/모두 보기/)).not.toBeInTheDocument();
  });

  test("관련 종목 보기 링크는 테마 상세로 간다", () => {
    render(<ThemeCard theme={theme} rank={1} />);
    expect(screen.getByRole("link", { name: /관련 종목 4개 보기/ })).toHaveAttribute(
      "href",
      "/themes/theme-1"
    );
  });
});
