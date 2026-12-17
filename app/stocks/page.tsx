import Link from "next/link";

import { BackLink } from "@/components/back-link";
import { Disclaimer } from "@/components/disclaimer";
import { PageShell } from "@/components/page-shell";
import { Panel, SoftNote } from "@/components/panel";
import { SearchInput } from "@/components/search-input";
import { StockRow } from "@/components/stock-row";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { WatchButton } from "@/components/watch-button";
import { loadPersonalData, priceOf, stockHref } from "@/lib/home/load";
import { themeTagOf } from "@/lib/home/promising";
import { THEME_NAMES } from "@/lib/interest-themes";
import { getListedStocks, loadMarketData } from "@/lib/market/data";
import { dotted } from "@/lib/market/format";
import { parseMarketFilter, searchStocks, type MarketFilter } from "@/lib/market/search";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 30;
const MARKETS: { value: MarketFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "KOSPI", label: "KOSPI" },
  { value: "KOSDAQ", label: "KOSDAQ" },
];

type SearchParams = { q?: string; market?: string; n?: string };

const searchHref = (q: string, market: MarketFilter, n?: number) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (market !== "all") params.set("market", market);
  if (n) params.set("n", String(n));
  const qs = params.toString();
  return qs ? `/stocks?${qs}` : "/stocks";
};

export default async function StocksPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const market = parseMarketFilter(sp.market);
  const shownCount = Math.max(PAGE_SIZE, Math.min(Number(sp.n) || PAGE_SIZE, 3000));

  const [data, marketData, listed] = await Promise.all([
    loadPersonalData(),
    loadMarketData(),
    getListedStocks().catch((error: unknown) => {
      console.error("상장 종목 목록 조회 실패:", error instanceof Error ? error.message : String(error));
      return undefined;
    }),
  ]);

  const results = listed ? searchStocks(listed, marketData?.latest ?? {}, { query: q, market }) : [];
  const shown = results.slice(0, shownCount);
  const here = searchHref(q, market, shownCount > PAGE_SIZE ? shownCount : undefined);

  return (
    <PageShell>
      <BackLink href="/">홈</BackLink>
      <SearchInput query={q} market={market} />

      <Panel
        title={q ? "검색 결과" : "전체 종목"}
        sub={
          q
            ? `${results.length}개`
            : listed
              ? `시가총액 순 · ${listed.length.toLocaleString("ko-KR")}개${marketData ? ` · ${dotted(marketData.dates.at(-1)!)} 종가` : ""}`
              : undefined
        }
      >
        <div role="group" aria-label="시장" className="mx-(--card-spacing) flex gap-1.5">
          {MARKETS.map((m) => (
            <Link
              key={m.value}
              href={searchHref(q, m.value)}
              replace
              aria-current={market === m.value ? "true" : undefined}
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "bg-muted",
                market === m.value && "bg-foreground text-background hover:bg-foreground/90"
              )}
            >
              {m.label}
            </Link>
          ))}
        </div>

        {!listed ? (
          <Alert className="mx-(--card-spacing) w-auto">
            <AlertDescription>종목 목록을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.</AlertDescription>
          </Alert>
        ) : results.length === 0 ? (
          <SoftNote>‘{q}’에 맞는 종목이 없습니다. 종목 이름이나 6자리 코드를 확인해 주세요.</SoftNote>
        ) : (
          <>
            <ul aria-label="종목 목록" className="mx-2">
              {shown.map((stock) => (
                <li key={stock.code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
                  <StockRow
                    href={stockHref(stock.code, here)}
                    code={stock.code}
                    name={stock.name}
                    market={stock.market}
                    query={q}
                    showTag
                    tag={themeTagOf(stock.code, data.themeStocks, data.promising, THEME_NAMES)}
                    price={priceOf(marketData, stock.code)}
                  />
                  <WatchButton code={stock.code} name={stock.name} watched={data.watchedCodes.has(stock.code)} variant="heart" />
                </li>
              ))}
            </ul>
            {results.length > shown.length && (
              <Link
                href={searchHref(q, market, shownCount + PAGE_SIZE)}
                replace
                scroll={false}
                className={cn(buttonVariants({ variant: "secondary" }), "mx-(--card-spacing) h-10 rounded-xl")}
              >
                더 보기
              </Link>
            )}
          </>
        )}
      </Panel>

      <Disclaimer>
        투자 권유가 아닌 참고 정보입니다. 테마는 테마 목록 기준으로 미리 정해 둔 분류이며, 시세는 하루 늦게 반영됩니다.
      </Disclaimer>
    </PageShell>
  );
}
