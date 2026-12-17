import { describe, expect, test } from "vitest";

import { backTarget, priceOf, stockHref } from "./load";

describe("backTarget", () => {
  test("들어온 화면에 맞춰 뒤로 링크의 이름과 주소를 정한다", () => {
    expect(backTarget("/themes/%EB%B0%A9%EC%82%B0")).toEqual({ href: "/themes/%EB%B0%A9%EC%82%B0", label: "방산" });
    expect(backTarget("/stocks?q=%EC%82%BC%EC%84%B1&market=KOSPI")).toEqual({
      href: "/stocks?q=%EC%82%BC%EC%84%B1&market=KOSPI",
      label: "종목 검색",
    });
    expect(backTarget("/")).toEqual({ href: "/", label: "홈" });
    expect(backTarget(undefined)).toEqual({ href: "/", label: "홈" });
  });

  test("다른 사이트나 로그인 화면 주소는 홈으로 돌린다", () => {
    expect(backTarget("https://evil.example/x")).toEqual({ href: "/", label: "홈" });
    expect(backTarget("//evil.example")).toEqual({ href: "/", label: "홈" });
    expect(backTarget("/\\evil.example")).toEqual({ href: "/", label: "홈" });
    expect(backTarget("/auth/login")).toEqual({ href: "/", label: "홈" });
    expect(backTarget("/themes/%E0%A4%A")).toEqual({ href: "/", label: "홈" });
  });

  test("종목 링크에 들어온 주소를 실어 보낸다", () => {
    expect(stockHref("005930", "/stocks?q=a")).toBe("/stocks/005930?from=%2Fstocks%3Fq%3Da");
    expect(stockHref("005930")).toBe("/stocks/005930");
  });
});

describe("priceOf", () => {
  const entry = (close: number) => ({ name: "n", market: "KOSPI", close, marketCap: 1 });

  test("첫날과 마지막 날 시세가 모두 있으면 종가와 차이를 돌려준다", () => {
    const market = { dates: [], first: { "000001": entry(100) }, latest: { "000001": entry(110) } };
    expect(priceOf(market, "000001")).toMatchObject({ close: 110, diff: 10 });
  });

  test("전체 시세를 못 받았거나 그 종목의 시세가 없으면 failed", () => {
    expect(priceOf(undefined, "000001")).toBe("failed");
    expect(priceOf({ dates: [], first: {}, latest: { "000001": entry(1) } }, "000001")).toBe("failed");
  });
});
