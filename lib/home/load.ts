import { THEME_NAMES } from "@/lib/interest-themes";
import { changeOf } from "@/lib/market/parse";
import type { MarketData } from "@/lib/market/data";
import type { RowPrice } from "@/components/stock-row";

import { mergePromising, recentTargetDates } from "./promising";
import { getAnalysisRows, getProfile, getThemeStocks, getWatched } from "./repository";

/** 로그인한 화면들이 함께 쓰는 데이터: 지난 7일 유망 테마, 테마 종목, 관심 테마, 지켜보는 종목. */
export async function loadPersonalData(now: Date = new Date()) {
  const [rows, themeStocks, profile, watched] = await Promise.all([
    getAnalysisRows(recentTargetDates(now)),
    getThemeStocks(),
    getProfile(),
    getWatched(),
  ]);
  return {
    promising: mergePromising(rows, THEME_NAMES),
    themeStocks,
    interests: profile.interestThemes,
    watched,
    watchedCodes: new Set(watched.map((w) => w.code)),
  };
}

/** 종목 줄에 보여 줄 시세. 전체 시세를 못 받았거나 그 종목의 시세가 없으면 "failed". */
export function priceOf(market: MarketData | undefined, code: string): RowPrice {
  return (market && changeOf(market.first[code], market.latest[code])) || "failed";
}

/** 상세 화면의 "← " 링크 목적지. 들어온 화면의 주소(?from=)를 받되 같은 사이트 경로만 인정한다. */
export function backTarget(from: string | undefined): { href: string; label: string } {
  if (!from || !from.startsWith("/") || from.startsWith("//") || from.includes("\\") || from.startsWith("/auth")) return { href: "/", label: "홈" };
  const path = from.split("?")[0];
  if (path.startsWith("/themes/")) {
    try {
      return { href: from, label: decodeURIComponent(path.slice("/themes/".length)) };
    } catch {
      return { href: "/", label: "홈" };
    }
  }
  if (path === "/stocks") return { href: from, label: "종목 검색" };
  return { href: "/", label: "홈" };
}

export const stockHref = (code: string, from?: string) =>
  from ? `/stocks/${code}?from=${encodeURIComponent(from)}` : `/stocks/${code}`;
