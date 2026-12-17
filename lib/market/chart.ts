/** 눈금이 딱 떨어지는 금액(1·2·2.5·5·10 배수)이 되도록 y축 범위와 눈금을 정한다. */
export function niceTicks(min: number, max: number): { ticks: number[]; low: number; high: number } {
  const raw = Math.max(max - min, max * 0.01, 1) / 3;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * magnitude).find((v) => v >= raw)!;
  const low = Math.floor(min / step) * step;
  let high = Math.ceil(max / step) * step;
  if (high === low) high = low + step;
  const ticks: number[] = [];
  for (let v = low; v <= high + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { ticks, low, high };
}

/** 점들을 지나는 부드러운 곡선(SVG path). 점이 하나뿐이면 빈 문자열. */
export function smoothPath(xs: number[], ys: number[]): string {
  if (xs.length < 2) return "";
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(xs[0])},${f(ys[0])}`;
  const t = 0.18;
  for (let i = 0; i < xs.length - 1; i++) {
    const i0 = Math.max(i - 1, 0);
    const i3 = Math.min(i + 2, xs.length - 1);
    d +=
      ` C${f(xs[i] + (xs[i + 1] - xs[i0]) * t)},${f(ys[i] + (ys[i + 1] - ys[i0]) * t)}` +
      ` ${f(xs[i + 1] - (xs[i3] - xs[i]) * t)},${f(ys[i + 1] - (ys[i3] - ys[i]) * t)}` +
      ` ${f(xs[i + 1])},${f(ys[i + 1])}`;
  }
  return d;
}

/** 가로 위치(0–100%)에서 가장 가까운 점의 번호. */
export function nearestIndex(xsPercent: number[], percent: number): number {
  let best = 0;
  xsPercent.forEach((x, i) => {
    if (Math.abs(x - percent) < Math.abs(xsPercent[best] - percent)) best = i;
  });
  return best;
}
