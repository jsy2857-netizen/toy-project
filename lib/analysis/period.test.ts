import { describe, expect, test } from "vitest";

import { analysisPeriod, formatPeriodLabel, targetDateKst } from "./period";

describe("대상 일자", () => {
  test("한국 시간 기준 실행 날짜를 대상 일자로 잡는다", () => {
    // 2026-12-17 08:30 KST == 2026-12-16 23:30 UTC
    expect(targetDateKst(new Date("2026-12-16T23:30:00Z"))).toBe("2026-12-17");
  });

  test("한국 시간 자정 직전은 아직 전날이다", () => {
    // 2026-12-17 23:59 KST == 2026-12-17 14:59 UTC
    expect(targetDateKst(new Date("2026-12-17T14:59:00Z"))).toBe("2026-12-17");
    // 2026-12-18 00:00 KST == 2026-12-17 15:00 UTC
    expect(targetDateKst(new Date("2026-12-17T15:00:00Z"))).toBe("2026-12-18");
  });
});

describe("분석 기간", () => {
  test("대상 일자 2026-12-17의 분석 기간은 12월 10일 0시부터 16일 24시까지다", () => {
    const period = analysisPeriod("2026-12-17");
    expect(period.startDate).toBe("2026-12-10");
    expect(period.endDate).toBe("2026-12-16");
    // 시작은 12-10 00:00 KST, 끝은 12-17 00:00 KST(미포함)
    expect(period.start.toISOString()).toBe("2026-12-09T15:00:00.000Z");
    expect(period.end.toISOString()).toBe("2026-12-16T15:00:00.000Z");
  });

  test("월과 연도를 넘어가는 기간도 날짜가 맞는다", () => {
    const period = analysisPeriod("2027-01-03");
    expect(period.startDate).toBe("2026-12-27");
    expect(period.endDate).toBe("2027-01-02");
  });

  test("같은 대상 일자는 언제 계산해도 같은 기간이다", () => {
    expect(analysisPeriod("2026-12-17")).toEqual(analysisPeriod("2026-12-17"));
  });

  test("화면 표기는 YYYY.MM.DD–YYYY.MM.DD 뉴스 기준 형식이다", () => {
    expect(formatPeriodLabel("2026-12-10", "2026-12-16")).toBe(
      "2026.12.10–2026.12.16 뉴스 기준"
    );
  });
});
