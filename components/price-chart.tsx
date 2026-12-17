'use client'

import { useState } from 'react'

import { nearestIndex, niceTicks, smoothPath } from '@/lib/market/chart'
import { dotted, formatChange, formatWon, koreanMonthDay, trendOf } from '@/lib/market/format'
import { cn } from '@/lib/utils'

export type ChartPoint = { date: string; close: number }

const W = 300
const H = 200
const PAD = 6

/**
 * 최근 7영업일 종가 차트. 위쪽 가격·등락·날짜 문구와 부드러운 선 차트를 한 몸으로 두어,
 * 차트 위에 마우스를 올리거나 손가락으로 누르면 가장 가까운 날의 값으로 바뀐다.
 * 상승(마지막 종가 ≥ 첫날)은 빨강, 하락은 파랑이다.
 */
export function PriceChart({ points }: { points: ChartPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const closes = points.map((p) => p.close);
  const first = closes[0];
  const last = closes.at(-1)!;
  const { ticks, low, high } = niceTicks(Math.min(...closes), Math.max(...closes));
  const y = (v: number) => PAD + (H - PAD * 2) * (1 - (v - low) / (high - low));
  const xs = closes.map((_, i) => PAD + (i * (W - PAD * 2)) / (closes.length - 1));
  const ys = closes.map(y);
  const xPercent = xs.map((x) => (x / W) * 100);
  const trend = trendOf(first, last);
  const color = trend === 'rise' ? 'var(--rise)' : 'var(--fall)';

  const i = hover;
  const shownClose = i === null ? last : closes[i];
  const baseline = i === 0;
  const shownTrend = trendOf(first, shownClose);
  const when =
    i === null
      ? `최근 7영업일 · ${dotted(points.at(-1)!.date)} 종가까지`
      : i === 0
        ? `${koreanMonthDay(points[0].date)} 종가`
        : `${koreanMonthDay(points[i].date)} 종가 · ${koreanMonthDay(points[0].date)} 대비`;

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    setHover(nearestIndex(xPercent, ((e.clientX - rect.left) / rect.width) * 100));
  };

  return (
    <div data-trend={trend} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span data-testid="chart-price" className="font-heading text-[2rem] leading-tight font-bold tracking-tight tabular-nums">
          {formatWon(shownClose)}
        </span>
        <span
          data-testid="chart-change"
          className={cn(
            'text-[0.9375rem] font-semibold tabular-nums',
            baseline ? 'text-muted-foreground' : shownTrend === 'rise' ? 'text-rise' : 'text-fall'
          )}
        >
          {baseline ? '기준일' : formatChange(shownClose - first, ((shownClose - first) / first) * 100)}
        </span>
        <span data-testid="chart-when" className="w-full text-[0.8125rem] text-muted-foreground">
          {when}
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5">
        <div
          data-testid="chart-area"
          className="relative cursor-crosshair touch-pan-y select-none"
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setHover(null)}
          onPointerCancel={() => setHover(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="최근 7영업일 종가 흐름. 마우스를 올리면 그날 종가가 보입니다."
            className="block w-full overflow-visible"
            style={{ height: H }}
          >
            {ticks.map((v) => (
              <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
            ))}
            <line
              x1={PAD}
              x2={W - PAD}
              y1={ys[0]}
              y2={ys[0]}
              stroke="var(--muted-foreground)"
              strokeOpacity=".45"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
            <path d={smoothPath(xs, ys)} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {i !== null && (
            <>
              <div data-testid="chart-vline" className="pointer-events-none absolute top-0 bottom-0 w-px bg-foreground/25" style={{ left: `${xPercent[i]}%` }} />
              <div
                data-testid="chart-dot"
                className="pointer-events-none absolute -mt-[5px] -ml-[5px] size-2.5 rounded-full border-2 border-card"
                style={{ left: `${xPercent[i]}%`, top: `${(ys[i] / H) * 100}%`, background: color }}
              />
            </>
          )}
        </div>
        <div aria-hidden className="relative min-w-14 text-[0.6875rem] text-muted-foreground tabular-nums" style={{ height: H }}>
          {ticks.map((v) => (
            <span key={v} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${(y(v) / H) * 100}%` }}>
              {v.toLocaleString('ko-KR')}
            </span>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[0.6875rem] text-muted-foreground">
          <span>{koreanMonthDay(points[0].date)}</span>
          <span>{koreanMonthDay(points.at(-1)!.date)}</span>
        </div>
      </div>
    </div>
  )
}
