import Link from "next/link";

import type { InterestRow, PromisingTheme } from "@/lib/home/promising";
import { monthDot } from "@/lib/market/format";

export const themeHref = (name: string) => `/themes/${encodeURIComponent(name)}`;
const directionLabel = (d: string) => (d === "opposite" ? "반대편 수혜" : "직접 수혜");

const rowClass = "grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-xl px-2 py-3";

/** 지난 7일 유망 테마 한 줄: 순위, 테마 이름, 최신 언급 횟수, 유망 일수·마지막 날짜·수혜 방향. */
export function PromisingRow({ theme, rank }: { theme: PromisingTheme; rank: number }) {
  return (
    <Link href={themeHref(theme.name)} className={`${rowClass} outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30`}>
      <span className="text-center font-heading text-[0.9375rem] font-semibold text-primary">{rank}</span>
      <span className="min-w-0 text-base font-semibold">{theme.name}</span>
      <span className="text-right font-heading text-base font-bold tabular-nums">{theme.mentionCount}건</span>
      <span className="col-start-2 col-end-4 text-[0.8125rem] text-muted-foreground">
        7일 중 {theme.days}일 · 마지막 {monthDot(theme.lastDate)} · {directionLabel(theme.direction)}
      </span>
    </Link>
  );
}

/** 관심 테마 한 줄. 지난 7일 유망 테마가 아니면 흐리게 보이고 누를 수 없다. */
export function InterestThemeRow({ row, rank }: { row: InterestRow; rank: number }) {
  if (row.theme) return <PromisingRow theme={row.theme} rank={rank} />;
  return (
    <div aria-disabled="true" className={`${rowClass} text-muted-foreground`}>
      <span className="text-center">–</span>
      <span className="min-w-0 text-base font-semibold">{row.name}</span>
      <span />
      <span className="col-start-2 col-end-4 text-[0.8125rem]">지난 7일 유망 테마 아님</span>
    </div>
  );
}
