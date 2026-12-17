import { PriceChart } from "@/components/price-chart";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { fetchStockPriceSummary } from "@/lib/stock-prices";

/** 종목 상세의 가격·차트. 시세를 받는 동안은 바깥 Suspense가 로딩을 보여 주고, 실패하면 안내만 보여 준다. */
export async function StockChart({ code }: { code: string }) {
  const summary = await fetchStockPriceSummary(code).catch((error: unknown) => {
    console.error(`시세 조회 실패(${code}):`, error instanceof Error ? error.message : String(error));
    return undefined;
  });
  if (summary) return <PriceChart points={summary.points} />;
  return (
      <Alert className="bg-muted">
        <AlertDescription className="flex h-40 items-center justify-center text-center">시세를 불러오지 못했습니다</AlertDescription>
      </Alert>
  );
}
