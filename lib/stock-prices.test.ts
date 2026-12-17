import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { fetchStockPriceSummary, getStockInfo } from "./stock-prices";

const row = (basDt: string, clpr: string, srtnCd = "005930") => ({
  basDt,
  clpr,
  srtnCd,
  itmsNm: "삼성전자",
  mrktCtg: "KOSPI",
});

const ok = (items: unknown[]) =>
  new Response(
    JSON.stringify({
      response: {
        header: { resultCode: "00", resultMsg: "NORMAL SERVICE." },
        body: { totalCount: items.length, items: { item: items } },
      },
    })
  );

const NOW = new Date("2026-12-17T01:00:00Z"); // 2026-12-17 10:00 KST

const eightDays = ["09", "10", "11", "14", "15", "16"]
  .map((d, i) => row(`202612${d}`, String(1000 + i * 100)))
  .concat([row("20261208", "900"), row("20261207", "800")]);

describe("종목 시세 조회", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("DATA_GO_KR_SERVICE_KEY", "abc%2Bdef%3D");
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  test("서비스 키를 이중 인코딩하지 않고 단축코드로 조회한다", async () => {
    fetchMock.mockResolvedValue(ok(eightDays));
    await fetchStockPriceSummary("005930", NOW);

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain("/1160100/GetStockSecuritiesInfoService_V3/getStockPriceInfo_V3?");
    expect(url).toContain("serviceKey=abc%2Bdef%3D&");
    expect(url).not.toContain("%252B");
    expect(url).toContain("likeSrtnCd=005930");
    expect(url).toContain("resultType=json");
  });

  test("가장 최근 7영업일의 종가 흐름과 등락률을 돌려준다", async () => {
    fetchMock.mockResolvedValue(ok(eightDays));
    const summary = await fetchStockPriceSummary("005930", NOW);

    expect(summary.points.map((p) => p.date)).toEqual([
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
    ]);
    expect(summary.latestClose).toBe(1500);
    // (1500 - 900) / 900 * 100
    expect(summary.changePct).toBeCloseTo(66.6667, 3);
  });

  test("비슷한 코드의 다른 종목 시세는 섞지 않는다", async () => {
    fetchMock.mockResolvedValue(
      ok(eightDays.concat([row("20261216", "99999", "005935")]))
    );
    const summary = await fetchStockPriceSummary("005930", NOW);
    expect(summary.latestClose).toBe(1500);
  });

  test("HTTP 오류나 API 오류 코드는 예외로 던진다", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(fetchStockPriceSummary("005930", NOW)).rejects.toThrow();
  });

  test("시세가 없는 종목은 예외로 던진다", async () => {
    fetchMock.mockResolvedValue(ok([]));
    await expect(fetchStockPriceSummary("005930", NOW)).rejects.toThrow();
  });

  test("종목 정보 조회는 종목명과 시장을 돌려준다", async () => {
    fetchMock.mockResolvedValue(ok([row("20261216", "174000")]));
    await expect(getStockInfo("005930", NOW)).resolves.toEqual({
      code: "005930",
      name: "삼성전자",
      market: "KOSPI",
    });
  });
});
