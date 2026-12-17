export type PricePoint = { date: string; close: number };

export type PriceSummary = {
  points: PricePoint[];
  latestClose: number;
  latestDate: string;
  /** 구간 첫날 종가 대비 마지막 날 종가의 등락률(%) */
  changePct: number;
};

type FscItem = { basDt: string; clpr: string; srtnCd?: string; itmsNm?: string; mrktCtg?: string };
type FscResponse = {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: FscItem | FscItem[] } | "" };
  };
};

const toIsoDate = (basDt: string) => `${basDt.slice(0, 4)}-${basDt.slice(4, 6)}-${basDt.slice(6, 8)}`;

function readItems(json: unknown, code?: string): FscItem[] {
  const { response } = json as FscResponse;
  const resultCode = response?.header?.resultCode;
  if (resultCode !== "00") {
    throw new Error(`시세 API 오류(${resultCode ?? "응답 없음"}): ${response?.header?.resultMsg ?? ""}`);
  }
  const items = response?.body?.items;
  const raw = items && typeof items === "object" ? items.item : undefined;
  const list = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  // likeSrtnCd는 부분 일치라 비슷한 코드의 다른 종목이 섞일 수 있다.
  return code ? list.filter((item) => item.srtnCd === code) : list;
}

/** 금융위원회 주식시세정보 응답을 날짜 오름차순의 종가 목록으로 바꾼다. */
export function parsePriceItems(json: unknown, code?: string): PricePoint[] {
  return readItems(json, code)
    .map((item) => ({ date: toIsoDate(item.basDt), close: Number(item.clpr) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** 가장 최근 `days`개 거래일의 종가 흐름과 등락률을 요약한다. */
export function summarizeCloses(rows: PricePoint[], days: number): PriceSummary {
  const points = rows.slice(-days);
  if (points.length < 2) throw new Error("시세가 부족해 흐름을 그릴 수 없습니다.");
  const first = points[0];
  const last = points[points.length - 1];
  return {
    points,
    latestClose: last.close,
    latestDate: last.date,
    changePct: ((last.close - first.close) / first.close) * 100,
  };
}

export type StockInfo = { code: string; name: string; market: string };

/** 응답에서 해당 단축코드 종목의 이름과 시장을 읽는다. 시세가 없으면 undefined. */
export function parseStockInfo(json: unknown, code: string): StockInfo | undefined {
  const item = readItems(json, code)[0];
  return item?.itmsNm && item.mrktCtg ? { code, name: item.itmsNm, market: item.mrktCtg } : undefined;
}
