import { parsePriceItems, parseStockInfo, summarizeCloses, type PriceSummary, type StockInfo } from "./analysis/prices";

const ENDPOINT = "https://apis.data.go.kr/1160100/GetStockSecuritiesInfoService_V3/getStockPriceInfo_V3";
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const LOOKBACK_DAYS = 30;
export const CHART_DAYS = 7;

function compactDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
}

async function fetchRaw(code: string, now: Date): Promise<unknown> {
  const rawKey = process.env.DATA_GO_KR_SERVICE_KEY;
  if (!rawKey) throw new Error("DATA_GO_KR_SERVICE_KEY가 설정되어 있지 않습니다.");
  // 포털은 인코딩된 키와 디코딩된 키를 모두 안내한다. 어느 쪽이든 한 번만 인코딩해서 보낸다.
  const serviceKey = encodeURIComponent(decodeURIComponent(rawKey));
  const begin = compactDate(now.getTime() + KST_OFFSET_MS - LOOKBACK_DAYS * 24 * 60 * 60 * 1000);
  const url =
    `${ENDPOINT}?serviceKey=${serviceKey}&resultType=json&numOfRows=${LOOKBACK_DAYS}` +
    `&likeSrtnCd=${encodeURIComponent(code)}&beginBasDt=${begin}`;
  // 응답이 늦으면 화면이 오래 막히지 않도록 8초에서 끊고 실패 안내로 넘어간다.
  const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`시세 API HTTP ${response.status}`);
  return response.json();
}

/** 조회 시점 기준 가장 최근 7영업일의 종가 흐름. 받지 못하면 예외를 던진다. */
export async function fetchStockPriceSummary(code: string, now: Date = new Date()): Promise<PriceSummary> {
  return summarizeCloses(parsePriceItems(await fetchRaw(code, now), code), CHART_DAYS);
}

/** 시세가 조회되는 종목의 이름과 시장. 조회되지 않으면 예외를 던진다. */
export async function getStockInfo(code: string, now: Date = new Date()): Promise<StockInfo> {
  const info = parseStockInfo(await fetchRaw(code, now), code);
  if (!info) throw new Error(`시세가 조회되지 않는 종목코드입니다: ${code}`);
  return info;
}
