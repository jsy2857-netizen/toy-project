import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { PriceChart } from "./price-chart";
import { StockPrice } from "./stock-price";
import type { PriceSummary } from "@/lib/analysis/prices";

const summary = (closes: number[]): PriceSummary => {
  const points = closes.map((close, i) => ({ date: `2026-12-${String(i + 8).padStart(2, "0")}`, close }));
  return {
    points,
    latestClose: closes.at(-1)!,
    latestDate: points.at(-1)!.date,
    changePct: ((closes.at(-1)! - closes[0]) / closes[0]) * 100,
  };
};

describe("주가 흐름 차트", () => {
  test("최근 종가와 7영업일 등락률, 시작·끝 날짜를 보여 준다", () => {
    render(<PriceChart summary={summary([100, 102, 101, 105, 107, 110, 112])} />);
    expect(screen.getByText("112원")).toBeInTheDocument();
    expect(screen.getByText("7영업일 +12.00%")).toBeInTheDocument();
    expect(screen.getByText("12.08")).toBeInTheDocument();
    expect(screen.getByText("12.14")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "최근 7영업일 종가 흐름" })).toBeInTheDocument();
  });

  test("천 단위 구분 기호를 붙인다", () => {
    render(<PriceChart summary={summary([174000, 175000, 176000, 177000, 178000, 179000, 180000])} />);
    expect(screen.getByText("180,000원")).toBeInTheDocument();
  });

  test("상승은 상승 표시, 하락은 하락 표시로 구분한다", () => {
    const { container, rerender } = render(<PriceChart summary={summary([100, 101, 102, 103, 104, 105, 110])} />);
    expect(container.querySelector("[data-trend]")).toHaveAttribute("data-trend", "rise");
    rerender(<PriceChart summary={summary([110, 108, 107, 105, 104, 102, 100])} />);
    expect(container.querySelector("[data-trend]")).toHaveAttribute("data-trend", "fall");
    expect(screen.getByText("7영업일 -9.09%")).toBeInTheDocument();
  });
});

describe("종목 시세 영역", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("DATA_GO_KR_SERVICE_KEY", "key");
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  test("시세를 받지 못하면 차트 대신 안내 문구를 보여 준다", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    render(await StockPrice({ code: "005930" }));
    expect(screen.getByText("시세를 불러오지 못했습니다")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /종가 흐름/ })).not.toBeInTheDocument();
  });

  test("시세 조회가 실패하면 원인을 서버 로그에 남기되 서비스 키는 남기지 않는다", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(new Response("{}", { status: 403 }));
    render(await StockPrice({ code: "005930" }));
    const logged = error.mock.calls.flat().join(" ");
    expect(logged).toContain("005930");
    expect(logged).toContain("HTTP 403");
    expect(logged).not.toContain("key");
    error.mockRestore();
  });

  test("시세를 받으면 차트를 보여 준다", async () => {
    const items = Array.from({ length: 7 }, (_, i) => ({
      basDt: `202612${String(i + 8).padStart(2, "0")}`,
      clpr: String(1000 + i * 10),
      srtnCd: "005930",
      itmsNm: "삼성전자",
      mrktCtg: "KOSPI",
    }));
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ response: { header: { resultCode: "00" }, body: { items: { item: items } } } })
      )
    );
    render(await StockPrice({ code: "005930" }));
    expect(screen.getByRole("img", { name: "최근 7영업일 종가 흐름" })).toBeInTheDocument();
    expect(screen.getByText("1,060원")).toBeInTheDocument();
  });
});
