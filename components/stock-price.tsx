import { PriceChart } from "@/components/price-chart";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { PriceSummary } from "@/lib/analysis/prices";
import { fetchStockPriceSummary } from "@/lib/stock-prices";

export type PriceResult = PriceSummary | undefined;

/** 시세를 받는 Promise. 실패해도 reject하지 않고 undefined로 끝나, 한 종목의 실패가 다른 종목에 번지지 않는다. */
export function loadPrice(code: string): Promise<PriceResult> {
  return fetchStockPriceSummary(code).catch(() => undefined);
}

export async function StockPrice({ code, price }: { code: string; price?: Promise<PriceResult> }) {
  const summary = await (price ?? loadPrice(code));
  if (!summary) {
    return (
      <Alert>
        <AlertDescription className="text-center">시세를 불러오지 못했습니다</AlertDescription>
      </Alert>
    );
  }
  return <PriceChart summary={summary} />;
}
