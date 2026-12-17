import { describe, expect, test } from "vitest";

import { nearestIndex, niceTicks, smoothPath } from "./chart";

describe("niceTicks", () => {
  test("눈금은 딱 떨어지는 금액이고 데이터 범위를 모두 덮는다", () => {
    const { ticks, low, high } = niceTicks(187400, 214500);
    expect(low).toBeLessThanOrEqual(187400);
    expect(high).toBeGreaterThanOrEqual(214500);
    const step = ticks[1] - ticks[0];
    expect([1, 2, 2.5, 5].some((k) => step % (k * 10 ** Math.floor(Math.log10(step))) === 0)).toBe(true);
    expect(ticks.every((t) => t % step === 0)).toBe(true);
    expect(ticks.length).toBeGreaterThanOrEqual(3);
  });

  test("가격이 변하지 않아도 눈금 범위가 0이 되지 않는다", () => {
    const { low, high, ticks } = niceTicks(5000, 5000);
    expect(high).toBeGreaterThan(low);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
  });
});

describe("smoothPath / nearestIndex", () => {
  test("점 n개는 M 하나와 곡선 n-1개로 그린다", () => {
    const d = smoothPath([0, 10, 20], [5, 1, 3]);
    expect(d.startsWith("M0.0,5.0")).toBe(true);
    expect(d.match(/C/g)).toHaveLength(2);
    expect(smoothPath([0], [1])).toBe("");
  });

  test("가장 가까운 날을 고른다", () => {
    expect(nearestIndex([0, 50, 100], 20)).toBe(0);
    expect(nearestIndex([0, 50, 100], 30)).toBe(1);
    expect(nearestIndex([0, 50, 100], 200)).toBe(2);
  });
});
