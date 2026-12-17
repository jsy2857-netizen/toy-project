import { describe, expect, test } from "vitest";

import { formatChange, koreanMonthDay, trendOf } from "./format";
import { changeOf, parseKrxList, parseSnapshot } from "./parse";
import { parseMarketFilter, searchStocks, splitMatch } from "./search";

const envelope = (item: unknown) => ({ response: { header: { resultCode: "00" }, body: { items: { item } } } });

describe("parseKrxList", () => {
  test("KOSPI·KOSDAQ만 남기고 A 접두사를 뗀다", () => {
    const list = parseKrxList(
      envelope([
        { srtnCd: "A005930", itmsNm: "삼성전자", mrktCtg: "KOSPI" },
        { srtnCd: "A900110", itmsNm: "딥커머스", mrktCtg: "KOSDAQ" },
        { srtnCd: "A123456", itmsNm: "코넥스사", mrktCtg: "KONEX" },
        { srtnCd: "B000001", itmsNm: "이상한 코드", mrktCtg: "KOSPI" },
      ])
    );
    expect(list).toEqual([
      { code: "005930", name: "삼성전자", market: "KOSPI" },
      { code: "900110", name: "딥커머스", market: "KOSDAQ" },
    ]);
  });

  test("API 오류 응답은 예외로 알린다", () => {
    expect(() => parseKrxList({ response: { header: { resultCode: "30", resultMsg: "KEY" } } })).toThrow(/30/);
  });
});

describe("parseSnapshot", () => {
  test("단축코드별 종가와 시가총액으로 줄인다", () => {
    const snapshot = parseSnapshot(
      envelope([
        { srtnCd: "005930", itmsNm: "삼성전자", mrktCtg: "KOSPI", clpr: "174000", mrktTotAmt: "1000" },
        { srtnCd: "000001", itmsNm: "거래정지", mrktCtg: "KOSPI", clpr: "0", mrktTotAmt: "5" },
      ])
    );
    expect(snapshot).toEqual({ "005930": { name: "삼성전자", market: "KOSPI", close: 174000, marketCap: 1000 } });
  });
});

describe("changeOf / 표시 형식", () => {
  const at = (close: number) => ({ name: "x", market: "KOSPI", close, marketCap: 0 });

  test("첫날 대비 차이와 등락률을 계산하고 둘 중 하나라도 없으면 undefined", () => {
    const change = changeOf(at(187400), at(214500));
    expect(change).toMatchObject({ close: 214500, diff: 27100 });
    expect(change!.pct).toBeCloseTo(14.46, 2);
    expect(changeOf(undefined, at(1))).toBeUndefined();
    expect(changeOf(at(1), undefined)).toBeUndefined();
  });

  test("등락 문구는 부호와 천 단위 구분을 넣는다", () => {
    expect(formatChange(27100, 14.4568)).toBe("+27,100원 (+14.46%)");
    expect(formatChange(-1500, -2.5)).toBe("-1,500원 (-2.50%)");
    expect(formatChange(0, 0)).toBe("0원 (0.00%)");
    expect(koreanMonthDay("2026-12-08")).toBe("12월 8일");
  });

  test("같거나 높으면 상승, 낮으면 하락", () => {
    expect(trendOf(100, 100)).toBe("rise");
    expect(trendOf(100, 99)).toBe("fall");
  });
});

describe("searchStocks", () => {
  const list = [
    { code: "005930", name: "삼성전자", market: "KOSPI" as const },
    { code: "000660", name: "SK하이닉스", market: "KOSPI" as const },
    { code: "247540", name: "에코프로비엠", market: "KOSDAQ" as const },
    { code: "999999", name: "시세없음", market: "KOSDAQ" as const },
  ];
  const latest = {
    "005930": { name: "삼성전자", market: "KOSPI", close: 1, marketCap: 500 },
    "000660": { name: "SK하이닉스", market: "KOSPI", close: 1, marketCap: 300 },
    "247540": { name: "에코프로비엠", market: "KOSDAQ", close: 1, marketCap: 400 },
  };

  test("검색어가 없으면 시가총액이 큰 순서로 전체를 돌려주고 시세 없는 종목은 뒤로 간다", () => {
    expect(searchStocks(list, latest, { query: "", market: "all" }).map((s) => s.code)).toEqual([
      "005930", "247540", "000660", "999999",
    ]);
  });

  test("종목명 포함(대소문자 무시)이나 코드 시작으로 거른다", () => {
    expect(searchStocks(list, latest, { query: "sk", market: "all" }).map((s) => s.code)).toEqual(["000660"]);
    expect(searchStocks(list, latest, { query: "0059", market: "all" }).map((s) => s.code)).toEqual(["005930"]);
    expect(searchStocks(list, latest, { query: "660", market: "all" })).toEqual([]);
  });

  test("시장 거르기는 검색어와 함께 적용된다", () => {
    expect(searchStocks(list, latest, { query: "", market: "KOSDAQ" }).map((s) => s.code)).toEqual(["247540", "999999"]);
    expect(searchStocks(list, latest, { query: "삼성", market: "KOSDAQ" })).toEqual([]);
  });

  test("맞은 부분 나누기와 시장 값 해석", () => {
    expect(splitMatch("SK하이닉스", "sk")).toEqual(["", "SK", "하이닉스"]);
    expect(splitMatch("삼성전자", "xyz")).toBeNull();
    expect(splitMatch("삼성전자", "  ")).toBeNull();
    expect(parseMarketFilter("KOSPI")).toBe("KOSPI");
    expect(parseMarketFilter("etc")).toBe("all");
  });
});
