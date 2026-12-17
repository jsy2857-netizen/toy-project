import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { Disclaimer } from "@/components/disclaimer";
import { PageShell } from "@/components/page-shell";
import { Panel, SoftNote } from "@/components/panel";
import { StockChart } from "@/components/stock-chart";
import { themeHref } from "@/components/theme-row";
import { Skeleton } from "@/components/ui/skeleton";
import { WatchButton } from "@/components/watch-button";
import { backTarget, loadPersonalData } from "@/lib/home/load";
import { themesOfStock } from "@/lib/home/promising";
import { THEME_NAMES } from "@/lib/interest-themes";
import { getListedStocks } from "@/lib/market/data";

async function findStock(code: string, data: Awaited<ReturnType<typeof loadPersonalData>>) {
  try {
    const listed = (await getListedStocks()).find((s) => s.code === code);
    if (listed) return listed;
  } catch (error) {
    console.error("상장 종목 목록 조회 실패:", error instanceof Error ? error.message : String(error));
  }
  // 목록을 받지 못해도 이미 알고 있는 종목은 열 수 있다.
  return data.themeStocks.find((s) => s.code === code) ?? data.watched.find((s) => s.code === code);
}

export default async function StockPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ code }, { from }] = await Promise.all([params, searchParams]);
  if (!/^\d{6}$/.test(code)) notFound();
  const data = await loadPersonalData();
  const stock = await findStock(code, data);
  if (!stock) notFound();

  const back = backTarget(from);
  const themeNames = themesOfStock(code, data.themeStocks, data.promising, THEME_NAMES);
  const watched = data.watchedCodes.has(code);

  return (
    <PageShell>
      <BackLink href={back.href}>{back.label}</BackLink>

      <Panel>
        <div className="flex flex-col gap-3 px-(--card-spacing)">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <h1 className="font-heading text-2xl font-bold tracking-tight">{stock.name}</h1>
              <span className="text-[0.8125rem] text-muted-foreground tabular-nums">
                {stock.code} · {stock.market}
              </span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <WatchButton code={stock.code} name={stock.name} watched={watched} />
            </div>
          </div>
          <Suspense
            fallback={
              <div className="flex flex-col gap-3" aria-label="시세를 불러오는 중">
                <Skeleton className="h-10 w-3/5" />
                <Skeleton className="h-52" />
              </div>
            }
          >
            <StockChart code={stock.code} />
          </Suspense>
        </div>
      </Panel>

      <Panel title="테마" sub={themeNames.length ? `${themeNames.length}개` : undefined}>
        {themeNames.length ? (
          <ul className="mx-(--card-spacing)">
            {themeNames.map((name) => {
              const theme = data.promising.find((t) => t.name === name);
              const related = theme?.stocks.find((s) => s.code === code);
              return (
                <li key={name} className="flex flex-col gap-1 border-t py-3 first:border-t-0 first:pt-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                    {theme ? (
                      <Link href={themeHref(name)} className="underline underline-offset-4">
                        {name}
                      </Link>
                    ) : (
                      name
                    )}
                    {related && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        관련도 {related.relevance}
                      </span>
                    )}
                    <span className="text-xs font-medium text-muted-foreground">
                      {theme ? `지난 7일 유망 · 7일 중 ${theme.days}일` : "지난 7일 유망 테마 아님"}
                    </span>
                  </div>
                  {related ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">{related.reason}</p>
                  ) : theme ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">이번 분석의 관련 종목에는 들지 않았습니다.</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <SoftNote>테마 목록의 어느 테마에도 속하지 않는 종목입니다. 지켜보기는 그대로 할 수 있습니다.</SoftNote>
        )}
      </Panel>

      <Disclaimer>투자 권유가 아닌 참고 정보입니다. 시세는 하루 늦게 반영됩니다.</Disclaimer>
    </PageShell>
  );
}
