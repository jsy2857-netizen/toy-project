export type ListedStock = { code: string; name: string; market: "KOSPI" | "KOSDAQ" };
export type SnapshotEntry = { name: string; market: string; close: number; marketCap: number };
export type Snapshot = Record<string, SnapshotEntry>;

type Header = { resultCode?: string; resultMsg?: string };
type Envelope = { response?: { header?: Header; body?: { items?: { item?: unknown } | "" } } };

function readItems<T>(json: unknown): T[] {
  const { response } = json as Envelope;
  const code = response?.header?.resultCode;
  if (code !== "00") throw new Error(`공공데이터 API 오류(${code ?? "응답 없음"}): ${response?.header?.resultMsg ?? ""}`);
  const items = response?.body?.items;
  const raw = items && typeof items === "object" ? items.item : undefined;
  return raw === undefined ? [] : Array.isArray(raw) ? raw : [raw as T];
}

/** KRX상장종목정보 응답에서 KOSPI·KOSDAQ 종목만 읽는다. 단축코드의 A 접두사는 뗀다. */
export function parseKrxList(json: unknown): ListedStock[] {
  type Item = { srtnCd: string; itmsNm: string; mrktCtg: string };
  const seen = new Set<string>();
  const list: ListedStock[] = [];
  for (const item of readItems<Item>(json)) {
    if (item.mrktCtg !== "KOSPI" && item.mrktCtg !== "KOSDAQ") continue;
    const code = item.srtnCd.replace(/^A/, "");
    if (!/^\d{6}$/.test(code) || seen.has(code)) continue;
    seen.add(code);
    list.push({ code, name: item.itmsNm, market: item.mrktCtg });
  }
  return list;
}

/** 하루치 전체 시세 응답을 단축코드별 종가·시가총액으로 줄인다(응답은 수백 KB라 줄인 결과만 캐시한다). */
export function parseSnapshot(json: unknown): Snapshot {
  type Item = { srtnCd: string; itmsNm: string; mrktCtg: string; clpr: string; mrktTotAmt: string };
  const snapshot: Snapshot = {};
  for (const item of readItems<Item>(json)) {
    const close = Number(item.clpr);
    if (!Number.isFinite(close) || close <= 0) continue;
    snapshot[item.srtnCd] = {
      name: item.itmsNm,
      market: item.mrktCtg,
      close,
      marketCap: Number(item.mrktTotAmt) || 0,
    };
  }
  return snapshot;
}

export type Change = { close: number; diff: number; pct: number };

/** 첫 날 종가 대비 마지막 날 종가의 차이와 등락률. 어느 쪽이든 시세가 없으면 undefined. */
export function changeOf(first: SnapshotEntry | undefined, last: SnapshotEntry | undefined): Change | undefined {
  if (!first || !last) return undefined;
  return { close: last.close, diff: last.close - first.close, pct: ((last.close - first.close) / first.close) * 100 };
}
