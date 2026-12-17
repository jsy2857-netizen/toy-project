import Link from "next/link";

import { Highlight } from "@/components/highlight";
import { ThemeTag } from "@/components/theme-tag";
import { formatChange, formatWon, trendOf } from "@/lib/market/format";
import type { ThemeTag as Tag } from "@/lib/home/promising";
import { cn } from "@/lib/utils";

export type RowPrice = { close: number; diff: number; pct: number } | "failed";

/**
 * 종목 한 줄: [테마 태그] 종목명 · 종가 / 코드·시장 · 등락. 줄 전체가 종목 상세로 가는 링크다.
 * 태그가 있으면 넓은 화면에선 왼쪽 칸에, 좁은 화면에선 종목명 위에 놓인다.
 */
export function StockRow({
  href,
  code,
  name,
  market,
  price,
  tag,
  showTag = false,
  query,
  badge,
  watching,
}: {
  href: string;
  code: string;
  name: string;
  market: string;
  price?: RowPrice;
  tag?: Tag;
  showTag?: boolean;
  query?: string;
  /** 종목명 옆에 붙는 작은 표시(관련도 점수 등) */
  badge?: React.ReactNode;
  watching?: boolean;
}) {
  const failed = price === "failed";
  const ok = price && price !== "failed" ? price : undefined;
  return (
    <Link
      href={href}
      className={cn(
        "grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-xl px-2 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30",
        showTag && "sm:grid-cols-[5.75rem_minmax(0,1fr)_auto]"
      )}
    >
      {showTag && <ThemeTag tag={tag ?? null} className="col-span-full mb-0.5 justify-self-start sm:col-span-1 sm:row-span-2 sm:mb-0 sm:max-w-23" />}
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-base font-semibold">
        <span>
          <Highlight text={name} query={query} />
        </span>
        {badge}
      </span>
      <span className="text-right font-heading text-base font-bold tabular-nums">
        {failed ? (
          <span className="font-sans text-[0.8125rem] font-normal text-muted-foreground">시세를 불러오지 못했습니다</span>
        ) : ok ? (
          formatWon(ok.close)
        ) : null}
      </span>
      <span className="text-[0.8125rem] text-muted-foreground">
        <Highlight text={code} query={/^\d+$/.test(query ?? "") ? query : undefined} /> · {market}
        {watching && " · ♥ 지켜보는 중"}
      </span>
      <span
        className={cn(
          "text-right text-[0.8125rem] font-semibold tabular-nums",
          ok && (trendOf(ok.close - ok.diff, ok.close) === "rise" ? "text-rise" : "text-fall")
        )}
      >
        {ok ? formatChange(ok.diff, ok.pct) : null}
      </span>
    </Link>
  );
}
