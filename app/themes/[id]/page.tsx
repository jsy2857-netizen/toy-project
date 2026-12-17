import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DirectionBadge } from "@/components/direction-badge";
import { Disclaimer } from "@/components/disclaimer";
import { PageShell } from "@/components/page-shell";
import { PriceDate } from "@/components/price-date";
import { StockCard } from "@/components/stock-card";
import { loadPrice, StockPrice } from "@/components/stock-price";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getLatestAnalysisRow } from "@/lib/analysis/repository";
import { buildThemeDetail } from "@/lib/analysis/view-model";

export default async function ThemePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await getLatestAnalysisRow();
  const theme = row ? buildThemeDetail(row, id) : undefined;
  if (!theme) notFound();

  // 시세 조회는 화면을 막지 않고 바로 시작한다. 종목별로 따로 기다리고, 한 종목이 실패해도 나머지는 그대로 보인다.
  const prices = theme.stocks.map((stock) => loadPrice(stock.code));

  return (
    <PageShell>
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2 self-start" })}>
        ← 유망 테마로 돌아가기
      </Link>

      <header className="flex flex-col gap-2.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{theme.name}</h1>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge>언급 {theme.mentionCount}건</Badge>
          <DirectionBadge direction={theme.direction} />
        </div>
        <p className="text-[0.9375rem] leading-relaxed">{theme.summary}</p>
        <Badge variant="secondary" className="mt-0.5 h-auto min-h-6 whitespace-normal text-[0.8125rem]">
          <span>
            {theme.periodLabel}
            <Suspense fallback={null}>
              <PriceDate prices={prices} />
            </Suspense>
          </span>
        </Badge>
      </header>

      <ol aria-label="관련 종목" className="flex flex-col gap-3">
        {theme.stocks.map((stock, i) => (
          <li key={stock.code}>
            <StockCard stock={stock}>
              <Suspense fallback={<Skeleton aria-label="시세를 불러오는 중" className="h-24 rounded-xl" />}>
                <StockPrice code={stock.code} price={prices[i]} />
              </Suspense>
            </StockCard>
          </li>
        ))}
      </ol>

      <Disclaimer>
        투자 권유가 아닌 참고 정보입니다. 관련도는 뉴스와 사업 내용을 바탕으로 한 판단이며, 시세는 하루 늦게 반영됩니다.
      </Disclaimer>
    </PageShell>
  );
}
