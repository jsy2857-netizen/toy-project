import type { ListedStock, Snapshot } from "./parse";

export type MarketFilter = "all" | "KOSPI" | "KOSDAQ";

export type SearchedStock = ListedStock & { marketCap: number };

/**
 * 종목 검색. 이름에 검색어가 들어 있거나(대소문자 무시) 코드가 검색어로 시작하는 종목만,
 * 시장 거르기와 함께 적용하고 시가총액이 큰 순서로 돌려준다. 시세가 없는 종목은 맨 뒤다.
 */
export function searchStocks(
  list: ListedStock[],
  latest: Snapshot,
  options: { query: string; market: MarketFilter }
): SearchedStock[] {
  const q = options.query.trim().toLowerCase();
  return list
    .filter((s) => options.market === "all" || s.market === options.market)
    .filter((s) => !q || s.name.toLowerCase().includes(q) || s.code.startsWith(q))
    .map((s) => ({ ...s, marketCap: latest[s.code]?.marketCap ?? 0 }))
    .sort((a, b) => b.marketCap - a.marketCap || a.name.localeCompare(b.name, "ko"));
}

/** 맞은 부분을 강조하려고 text를 [앞, 맞은 부분, 뒤]로 나눈다. 맞은 부분이 없으면 null. */
export function splitMatch(text: string, query: string): [string, string, string] | null {
  const q = query.trim();
  if (!q) return null;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  return i < 0 ? null : [text.slice(0, i), text.slice(i, i + q.length), text.slice(i + q.length)];
}

export function parseMarketFilter(value: string | undefined): MarketFilter {
  return value === "KOSPI" || value === "KOSDAQ" ? value : "all";
}
