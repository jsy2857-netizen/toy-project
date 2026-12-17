/**
 * 분석 절차 1단계: 대상 일자의 분석이 DB에 없을 때만 Google News RSS 기사를 모은다.
 * 실행: bun run analysis:collect
 * 결과: .analysis/<대상 일자>/collected.json 과 사람이 훑어볼 articles.md
 */
import { mkdir, writeFile } from "node:fs/promises";

import { collectCandidates } from "../../lib/analysis/collect";
import { formatPeriodLabel } from "../../lib/analysis/period";
import { hasAnalysis } from "./admin-client";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Google News RSS는 짧은 시간에 많이 부르면 429를 돌려주므로 물러났다가 다시 시도한다. */
async function fetchWithRetry(url: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url);
    if (response.ok) return response.text();
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === 6) throw new Error(`HTTP ${response.status}`);
    await sleep(3000 * attempt);
  }
}

const result = await collectCandidates({ now: new Date(), hasAnalysis, fetchText: fetchWithRetry });

if (result.status === "skipped") {
  console.log(`${result.targetDate}은 이미 분석된 날짜라 건너뜁니다.`);
  process.exit(0);
}

if (result.failures.length > 0) {
  // 일부 키워드가 빠진 채로 분석하면 테마별 언급 횟수가 어긋나므로 저장하지 않고 멈춘다.
  for (const f of result.failures) console.error(`조회 실패 [${f.theme}/${f.keyword}]: ${f.message}`);
  console.error("일부 키워드를 가져오지 못해 중단합니다. 잠시 뒤 다시 실행하세요.");
  process.exit(1);
}

const dir = `.analysis/${result.targetDate}`;
await mkdir(dir, { recursive: true });
await writeFile(
  `${dir}/collected.json`,
  JSON.stringify({ targetDate: result.targetDate, articles: result.articles }, null, 2)
);

const lines = [
  `# ${result.targetDate} 수집 기사 (${formatPeriodLabel(result.period.startDate, result.period.endDate)})`,
];
for (const [theme, articles] of Object.entries(result.articles)) {
  lines.push("", `## ${theme} (${articles.length}건)`);
  articles.forEach((a, i) => lines.push(`${i + 1}. ${a.title} — ${a.press} (${a.publishedAt.slice(0, 10)})`));
}
await writeFile(`${dir}/articles.md`, lines.join("\n"));

console.log(`${result.targetDate} 분석 기간 ${formatPeriodLabel(result.period.startDate, result.period.endDate)}`);
for (const [theme, articles] of Object.entries(result.articles)) console.log(`${theme}: ${articles.length}건`);
console.log(`저장 위치: ${dir}/ (articles.md를 검토한 뒤 draft.json을 작성하세요)`);
