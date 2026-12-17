import Link from "next/link";

import { BackLink } from "@/components/back-link";
import { Disclaimer } from "@/components/disclaimer";
import { EvidenceArticles } from "@/components/evidence-articles";
import { PageShell } from "@/components/page-shell";
import { Panel } from "@/components/panel";
import { StockRow } from "@/components/stock-row";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { loadPersonalData, priceOf, stockHref } from "@/lib/home/load";
import { themeHref } from "@/components/theme-row";
import { loadMarketData } from "@/lib/market/data";
import { dotted, monthDot } from "@/lib/market/format";

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export default async function ThemePage({ params }: { params: Promise<{ name: string }> }) {
  const name = decode((await params).name);
  const [data, market] = await Promise.all([loadPersonalData(), loadMarketData()]);
  const theme = data.promising.find((t) => t.name === name);

  if (!theme) {
    return (
      <PageShell>
        <BackLink href="/">홈</BackLink>
        <Empty className="rounded-[1.25rem] bg-card">
          <EmptyHeader>
            <EmptyTitle>지난 7일 유망 테마가 아닙니다</EmptyTitle>
            <EmptyDescription>‘{name}’은(는) 지난 7일 동안 저장된 분석에서 유망 테마로 나오지 않았습니다.</EmptyDescription>
          </EmptyHeader>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            홈으로 가기
          </Link>
        </Empty>
      </PageShell>
    );
  }

  const here = themeHref(theme.name);
  return (
    <PageShell>
      <BackLink href="/">홈</BackLink>

      <Panel>
        <div className="flex flex-col gap-2.5 px-(--card-spacing)">
          <h1 className="font-heading text-[1.625rem] leading-tight font-bold tracking-tight">{theme.name}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>언급 {theme.mentionCount}건</Badge>
            <Badge variant={theme.direction === "opposite" ? "outline" : "secondary"}>
              {theme.direction === "opposite" ? "반대편 수혜" : "직접 수혜"}
            </Badge>
            <Badge variant="secondary">7일 중 {theme.days}일 유망</Badge>
          </div>
          <p className="text-base leading-relaxed">{theme.summary}</p>
          <span className="text-[0.8125rem] text-muted-foreground">
            {monthDot(theme.lastDate)} 분석 · {dotted(theme.periodStart)}–{dotted(theme.periodEnd)} 뉴스 기준
          </span>
        </div>
      </Panel>

      <Panel
        title="관련 종목"
        sub={`${theme.stocks.length}개 · 관련도 순 · 등락은 최근 7영업일${market ? ` · ${dotted(market.dates.at(-1)!)} 종가` : ""}`}
      >
        <ul aria-label="관련 종목" className="mx-2">
          {theme.stocks.map((stock) => (
            <li key={stock.code} className="flex">
              <StockRow
                href={stockHref(stock.code, here)}
                code={stock.code}
                name={stock.name}
                market={stock.market}
                price={priceOf(market, stock.code)}
                watching={data.watchedCodes.has(stock.code)}
                badge={
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    관련도 {stock.relevance}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="근거 기사" sub={`${theme.articles.length}건`}>
        <EvidenceArticles articles={theme.articles} />
      </Panel>

      <Disclaimer>투자 권유가 아닌 참고 정보입니다. 관련도는 뉴스와 사업 내용을 바탕으로 한 판단이며, 시세는 하루 늦게 반영됩니다.</Disclaimer>
    </PageShell>
  );
}
