import type { PriceResult } from "@/components/stock-price";
import { latestPriceDate } from "@/lib/analysis/view-model";

/** 받아온 시세의 가장 늦은 종가 날짜를 " · 시세는 YYYY.MM.DD 종가까지"로 보여 준다. */
export async function PriceDate({ prices }: { prices: Promise<PriceResult>[] }) {
  const date = latestPriceDate(await Promise.all(prices));
  return date ? <> · 시세는 {date} 종가까지</> : null;
}
