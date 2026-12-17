import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { PriceChart } from "./price-chart";

const points = [
  { date: "2026-12-08", close: 100000 },
  { date: "2026-12-09", close: 102000 },
  { date: "2026-12-10", close: 99000 },
  { date: "2026-12-11", close: 104000 },
  { date: "2026-12-12", close: 106000 },
  { date: "2026-12-15", close: 105000 },
  { date: "2026-12-16", close: 110000 },
];

function hoverAt(percent: number) {
  const area = screen.getByTestId("chart-area");
  area.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 200, right: 200, bottom: 200, x: 0, y: 0, toJSON() {} });
  fireEvent.pointerMove(area, { clientX: (percent / 100) * 200 });
}

describe("PriceChart", () => {
  test("처음에는 최신 종가와 첫날 대비 등락, 종가 기준일을 보여 준다", () => {
    render(<PriceChart points={points} />);
    expect(screen.getByTestId("chart-price")).toHaveTextContent("110,000원");
    expect(screen.getByTestId("chart-change")).toHaveTextContent("+10,000원 (+10.00%)");
    expect(screen.getByTestId("chart-when")).toHaveTextContent("최근 7영업일 · 2026.12.16 종가까지");
    expect(screen.getByText("12월 8일")).toBeInTheDocument();
    expect(screen.getByText("12월 16일")).toBeInTheDocument();
  });

  test("마지막 종가가 첫날보다 같거나 높으면 상승, 낮으면 하락이다", () => {
    const { container, rerender } = render(<PriceChart points={points} />);
    expect(container.firstElementChild).toHaveAttribute("data-trend", "rise");
    rerender(<PriceChart points={points.map((p, i) => (i === 6 ? { ...p, close: 90000 } : p))} />);
    expect(container.firstElementChild).toHaveAttribute("data-trend", "fall");
  });

  test("금액 눈금이 딱 떨어지는 값으로 오른쪽에 보인다", () => {
    const { container } = render(<PriceChart points={points} />);
    const labels = [...container.querySelectorAll("[aria-hidden] span")].map((s) => Number((s.textContent ?? "").replaceAll(",", "")));
    expect(labels.length).toBeGreaterThanOrEqual(3);
    expect(labels.every((v) => v % 1000 === 0)).toBe(true);
  });

  test("마우스를 올리면 가장 가까운 날 종가와 첫날 대비 값으로 바뀌고 떼면 돌아온다", () => {
    render(<PriceChart points={points} />);
    hoverAt(100 / 3); // 세 번째 날(12월 10일 근처)
    expect(screen.getByTestId("chart-price")).toHaveTextContent("99,000원");
    expect(screen.getByTestId("chart-change")).toHaveTextContent("-1,000원 (-1.00%)");
    expect(screen.getByTestId("chart-when")).toHaveTextContent("12월 10일 종가 · 12월 8일 대비");
    expect(screen.getByTestId("chart-vline")).toBeInTheDocument();
    expect(screen.getByTestId("chart-dot")).toBeInTheDocument();

    fireEvent.pointerLeave(screen.getByTestId("chart-area"));
    expect(screen.getByTestId("chart-price")).toHaveTextContent("110,000원");
    expect(screen.queryByTestId("chart-vline")).not.toBeInTheDocument();
  });

  test("첫날을 가리키면 기준일이 보인다", () => {
    render(<PriceChart points={points} />);
    hoverAt(0);
    expect(screen.getByTestId("chart-change")).toHaveTextContent("기준일");
    expect(screen.getByTestId("chart-when")).toHaveTextContent("12월 8일 종가");
  });
});
