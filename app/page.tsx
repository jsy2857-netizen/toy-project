import Link from "next/link";

import { CollapsiblePanel } from "@/components/collapsible-panel";
import { Disclaimer } from "@/components/disclaimer";
import { PageShell } from "@/components/page-shell";
import { Panel, SoftNote } from "@/components/panel";
import { PromisingList } from "@/components/promising-list";
import { SearchEntry } from "@/components/search-entry";
import { StockRow } from "@/components/stock-row";
import { InterestThemeRow } from "@/components/theme-row";
import { priceOf, loadPersonalData, stockHref } from "@/lib/home/load";
import { splitHome, themeTagOf } from "@/lib/home/promising";
import { THEME_NAMES } from "@/lib/interest-themes";
import { loadMarketData } from "@/lib/market/data";

export default async function Home() {
  const [data, market] = await Promise.all([loadPersonalData(), loadMarketData()]);
  const { mine, rest } = splitHome(data.promising, data.interests, THEME_NAMES);
  let rank = 0;

  return (
    <PageShell>
      <SearchEntry />

      <Panel title="지켜보는 종목" sub={data.watched.length ? `${data.watched.length}개 · 최근 7영업일` : undefined}>
        {data.watched.length ? (
          <ul className="mx-2">
            {data.watched.map((stock) => (
              <li key={stock.code} className="flex">
                <StockRow
                  href={stockHref(stock.code, "/")}
                  {...stock}
                  showTag
                  tag={themeTagOf(stock.code, data.themeStocks, data.promising, THEME_NAMES)}
                  price={priceOf(market, stock.code)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <SoftNote>
            아직 지켜보는 종목이 없습니다. 테마의 관련 종목이나 종목 검색에서 ‘♡ 지켜보기’를 누르면 여기에 모입니다.
          </SoftNote>
        )}
      </Panel>

      <CollapsiblePanel
        title="관심 테마"
        sub={`${mine.length}개`}
        action={
          <Link href="/settings" className="shrink-0 rounded-lg px-2 py-1.5 text-[0.8125rem] text-muted-foreground hover:bg-muted hover:text-foreground">
            편집
          </Link>
        }
      >
        <ul aria-label="관심 테마">
          {mine.map((row) => (
            <li key={row.name}>
              <InterestThemeRow row={row} rank={row.theme ? ++rank : 0} />
            </li>
          ))}
        </ul>
      </CollapsiblePanel>

      <CollapsiblePanel title="지난 7일 유망 테마" sub={rest.length ? "유망 일수 순" : undefined}>
        {rest.length ? (
          <PromisingList themes={rest} />
        ) : (
          <SoftNote>
            {data.promising.length === 0
              ? "지난 7일 동안 저장된 분석이 없습니다. 뉴스 분석이 저장되면 유망 테마가 나타납니다."
              : "관심 테마 말고는 지난 7일 유망 테마가 없습니다."}
          </SoftNote>
        )}
      </CollapsiblePanel>

      <Disclaimer>투자 권유가 아닌 참고 정보입니다. 매수 결정은 직접 판단해 주세요.</Disclaimer>
    </PageShell>
  );
}
