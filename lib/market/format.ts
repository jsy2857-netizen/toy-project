const won = (n: number) => n.toLocaleString("ko-KR");

export const formatWon = (n: number) => `${won(n)}원`;

/** "+27,100원 (+14.46%)" 형태. 0이면 부호 없이 "0원 (0.00%)". */
export function formatChange(diff: number, pct: number): string {
  const sign = diff > 0 ? "+" : "";
  const pctSign = pct > 0 ? "+" : "";
  return `${sign}${won(diff)}원 (${pctSign}${pct.toFixed(2)}%)`;
}

/** 마지막 종가가 첫날보다 같거나 높으면 상승(빨강), 낮으면 하락(파랑). */
export const trendOf = (first: number, last: number): "rise" | "fall" => (last >= first ? "rise" : "fall");

/** YYYY-MM-DD → YYYY.MM.DD */
export const dotted = (date: string) => date.replaceAll("-", ".");

/** YYYY-MM-DD → M월 D일 */
export function koreanMonthDay(date: string): string {
  const [, m, d] = date.split("-");
  return `${Number(m)}월 ${Number(d)}일`;
}

/** YYYY-MM-DD → MM.DD */
export const monthDot = (date: string) => date.slice(5).replace("-", ".");
