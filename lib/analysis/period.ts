export type AnalysisPeriod = {
  /** 분석 기간 첫날(한국 시간), YYYY-MM-DD */
  startDate: string;
  /** 분석 기간 마지막 날(한국 시간), YYYY-MM-DD */
  endDate: string;
  /** 첫날 0시(한국 시간), 포함 */
  start: Date;
  /** 대상 일자 0시(한국 시간), 미포함 */
  end: Date;
};

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function toDateString(utcMidnightMs: number): string {
  return new Date(utcMidnightMs).toISOString().slice(0, 10);
}

/** 실행 시각을 한국 시간 날짜로 바꾼 대상 일자(YYYY-MM-DD). */
export function targetDateKst(now: Date): string {
  return toDateString(now.getTime() + KST_OFFSET_MS);
}

/** 대상 일자 7일 전 0시부터 대상 일자 0시 직전까지(한국 시간). */
export function analysisPeriod(targetDate: string): AnalysisPeriod {
  const targetMidnightUtc = Date.parse(`${targetDate}T00:00:00Z`);
  const endKst = targetMidnightUtc - KST_OFFSET_MS;
  const startKst = endKst - 7 * DAY_MS;
  return {
    startDate: toDateString(targetMidnightUtc - 7 * DAY_MS),
    endDate: toDateString(targetMidnightUtc - DAY_MS),
    start: new Date(startKst),
    end: new Date(endKst),
  };
}

const dotted = (date: string) => date.replaceAll("-", ".");

export function formatPeriodLabel(startDate: string, endDate: string): string {
  return `${dotted(startDate)}–${dotted(endDate)} 뉴스 기준`;
}
