import { Card } from "@/components/ui/card";
import type { ThemeStock } from "@/lib/analysis/view-model";

export function StockCard({ stock, children }: { stock: ThemeStock; children: React.ReactNode }) {
  return (
    <Card className="gap-4 sm:grid sm:grid-cols-[1fr_16rem] sm:items-center">
      <div className="flex flex-col gap-2 px-(--card-spacing)">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h2 className="font-heading text-[1.0625rem] font-semibold">{stock.name}</h2>
          <span className="text-[0.8125rem] text-muted-foreground tabular-nums">
            {stock.code} · {stock.market}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <small className="text-xs text-muted-foreground">관련도</small>
          <div
            role="meter"
            aria-label="관련도"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={stock.relevance}
            className="h-1.5 max-w-40 flex-1 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full bg-primary" style={{ width: `${stock.relevance}%` }} />
          </div>
          <b className="font-heading text-sm tabular-nums">{stock.relevance}</b>
        </div>
        <p className="text-sm leading-relaxed">{stock.reason}</p>
      </div>
      <div className="px-(--card-spacing)">{children}</div>
    </Card>
  );
}
