import type { PriceSummary } from "@/lib/analysis/prices";
import { cn } from "@/lib/utils";

const WIDTH = 260;
const HEIGHT = 72;
const PAD = 4;

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const monthDay = (date: string) => date.slice(5).replace("-", ".");

/** 최근 종가 흐름의 선 차트. 상승은 빨강, 하락은 파랑(국내 증시 관례). */
export function PriceChart({ summary }: { summary: PriceSummary }) {
  const { points, latestClose, changePct } = summary;
  const closes = points.map((p) => p.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const x = (i: number) => PAD + (i * (WIDTH - PAD * 2)) / (points.length - 1);
  const y = (v: number) =>
    max === min ? HEIGHT / 2 : PAD + (HEIGHT - PAD * 2) * (1 - (v - min) / (max - min));
  const line = closes.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const trend = changePct >= 0 ? "rise" : "fall";
  const sign = changePct > 0 ? "+" : "";

  return (
    <div data-trend={trend} className={cn("flex flex-col gap-1", trend === "rise" ? "text-rise" : "text-fall")}>
      <div className="flex items-baseline justify-between gap-2 tabular-nums">
        <span className="font-heading text-[0.9375rem] font-semibold text-foreground">{won(latestClose)}</span>
        <span className="text-[0.8125rem] font-semibold">
          7영업일 {sign}
          {changePct.toFixed(2)}%
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="최근 7영업일 종가 흐름"
        className="block h-18 w-full overflow-visible"
      >
        <polyline
          points={`${PAD},${HEIGHT - PAD} ${line} ${WIDTH - PAD},${HEIGHT - PAD}`}
          fill="currentColor"
          fillOpacity="0.08"
          stroke="none"
        />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={x(points.length - 1)} cy={y(closes.at(-1)!)} r="3" fill="currentColor" />
      </svg>
      <div className="flex justify-between text-[0.6875rem] text-muted-foreground">
        <span>{monthDay(points[0].date)}</span>
        <span>{monthDay(points.at(-1)!.date)}</span>
      </div>
    </div>
  );
}
