import { describe, expect, test } from "vitest";

import { summarizeCloses, parsePriceItems } from "./prices";

const item = (basDt: string, clpr: string) => ({
  basDt,
  clpr,
  srtnCd: "005930",
  itmsNm: "삼성전자",
  mrktCtg: "KOSPI",
});

const body = (items: unknown) => ({
  response: {
    header: { resultCode: "00", resultMsg: "NORMAL SERVICE." },
    body: { totalCount: 1, items: { item: items } },
  },
});

describe("금융위원회 시세 응답", () => {
  test("날짜 오름차순의 종가 목록으로 바꾼다", () => {
    const rows = parsePriceItems(
      body([item("20261216", "71300"), item("20261215", "68400")])
    );
    expect(rows).toEqual([
      { date: "2026-12-15", close: 68400 },
      { date: "2026-12-16", close: 71300 },
    ]);
  });

  test("항목이 하나여도 배열이 아닌 객체로 오는 응답을 처리한다", () => {
    expect(parsePriceItems(body(item("20261216", "71300")))).toEqual([
      { date: "2026-12-16", close: 71300 },
    ]);
  });

  test("결과 코드가 정상이 아니면 오류로 던진다", () => {
    expect(() =>
      parsePriceItems({ response: { header: { resultCode: "30", resultMsg: "KEY ERROR" } } })
    ).toThrow(/KEY ERROR/);
  });

  test("시세가 없는 종목은 빈 목록이다", () => {
    expect(
      parsePriceItems({
        response: { header: { resultCode: "00" }, body: { totalCount: 0, items: "" } },
      })
    ).toEqual([]);
  });
});

describe("최근 7영업일 흐름", () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    date: `2026-12-${String(i + 1).padStart(2, "0")}`,
    close: 100 + i * 10,
  }));

  test("가장 최근 7영업일만 남기고 첫날 대비 마지막 날 등락률을 계산한다", () => {
    const s = summarizeCloses(rows, 7);
    expect(s.points).toHaveLength(7);
    expect(s.points[0].date).toBe("2026-12-04");
    expect(s.latestClose).toBe(190);
    // (190 - 130) / 130 * 100
    expect(s.changePct).toBeCloseTo(46.1538, 3);
    expect(s.latestDate).toBe("2026-12-10");
  });

  test("데이터가 2건 미만이면 흐름을 그릴 수 없으므로 오류로 던진다", () => {
    expect(() => summarizeCloses(rows.slice(0, 1), 7)).toThrow();
  });
});
