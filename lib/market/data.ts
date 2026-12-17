import { unstable_cache } from "next/cache";
import { cache } from "react";

import { parsePriceItems } from "@/lib/analysis/prices";

import { parseKrxList, parseSnapshot, type ListedStock, type Snapshot } from "./parse";

const BASE = "https://apis.data.go.kr/1160100";
const PRICE = "GetStockSecuritiesInfoService_V3/getStockPriceInfo_V3";
const KRX_LIST = "GetKrxListedInfoService_V3/getItemInfo_V3";
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** 차트·등락의 기간. 종가가 있는 가장 최근 7영업일이다. */
export const BUSINESS_DAYS = 7;
const HOUR = 3600;

async function callApi(operation: string, params: Record<string, string | number>): Promise<unknown> {
  const rawKey = process.env.DATA_GO_KR_SERVICE_KEY;
  if (!rawKey) throw new Error("DATA_GO_KR_SERVICE_KEY가 설정되어 있지 않습니다.");
  // 포털은 인코딩된 키와 디코딩된 키를 모두 안내한다. 어느 쪽이든 한 번만 인코딩해서 보낸다.
  const query = new URLSearchParams({ resultType: "json", ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  const url = `${BASE}/${operation}?serviceKey=${encodeURIComponent(decodeURIComponent(rawKey))}&${query}`;
  // 전체 종목 응답은 수백 KB라 Next 데이터 캐시에 맡기지 않고, 아래에서 줄인 결과만 unstable_cache에 둔다.
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`공공데이터 API HTTP ${response.status}`);
  return response.json();
}

const compact = (date: string) => date.replaceAll("-", "");
const kstToday = (now: Date) => new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);

/** 시세가 있는 가장 최근 7영업일(YYYY-MM-DD, 오래된 날부터). 삼성전자 시세의 날짜로 영업일을 정한다. */
const tradingDatesFor = (today: string) =>
  unstable_cache(
    async () => {
      const begin = new Date(Date.parse(`${today}T00:00:00Z`) - 30 * DAY_MS).toISOString().slice(0, 10);
      const json = await callApi(PRICE, { numOfRows: 30, likeSrtnCd: "005930", beginBasDt: compact(begin) });
      const dates = parsePriceItems(json, "005930").map((p) => p.date);
      if (dates.length < BUSINESS_DAYS) throw new Error("영업일 시세가 부족합니다.");
      return dates.slice(-BUSINESS_DAYS);
    },
    ["trading-dates", today],
    { revalidate: HOUR }
  )();

const snapshotFor = (date: string) =>
  unstable_cache(
    async (): Promise<Snapshot> => {
      const json = await callApi(PRICE, { numOfRows: 4000, pageNo: 1, basDt: compact(date) });
      return parseSnapshot(json);
    },
    ["price-snapshot", date],
    { revalidate: 6 * HOUR }
  )();

const listFor = (date: string) =>
  unstable_cache(
    async (): Promise<ListedStock[]> => parseKrxList(await callApi(KRX_LIST, { numOfRows: 4000, pageNo: 1, basDt: compact(date) })),
    ["krx-list", date],
    { revalidate: 6 * HOUR }
  )();

export type MarketData = {
  /** 최근 7영업일(오래된 날부터) */
  dates: string[];
  /** 최근 영업일 전체 시세 */
  latest: Snapshot;
  /** 7영업일 중 첫날 전체 시세 */
  first: Snapshot;
};

/** 최근 7영업일 중 첫날과 마지막 날의 전체 시세. 받지 못하면 예외를 던진다. */
export const getMarketData = cache(async (): Promise<MarketData> => {
  const dates = await tradingDatesFor(kstToday(new Date()));
  const [latest, first] = await Promise.all([snapshotFor(dates.at(-1)!), snapshotFor(dates[0])]);
  if (Object.keys(latest).length === 0) throw new Error(`${dates.at(-1)} 전체 시세가 비어 있습니다.`);
  return { dates, latest, first };
});

/** getMarketData의 실패를 서버 로그에 남기고 undefined로 바꾼다. 화면은 "시세를 불러오지 못했습니다"로 이어 간다. */
export const loadMarketData = cache(async (): Promise<MarketData | undefined> => {
  try {
    return await getMarketData();
  } catch (error) {
    console.error("전체 시세 조회 실패:", error instanceof Error ? error.message : String(error));
    return undefined;
  }
});

/** KOSPI·KOSDAQ 전체 상장 종목. 가장 최근 영업일 목록이 비어 있으면 이전 영업일을 거슬러 찾는다. */
export const getListedStocks = cache(async (): Promise<ListedStock[]> => {
  const dates = await tradingDatesFor(kstToday(new Date()));
  for (const date of [...dates].reverse().slice(0, 4)) {
    const list = await listFor(date);
    if (list.length > 0) return list;
  }
  throw new Error("상장 종목 목록을 받지 못했습니다.");
});
