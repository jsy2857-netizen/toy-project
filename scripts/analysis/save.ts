/**
 * 분석 절차 3단계: 검토를 마친 초안(.analysis/<대상 일자>/draft.json)을 검증하고 DB에 저장한다.
 * 관련 종목은 그 테마의 테마 종목 안에 있어야 하므로, 먼저 analysis:theme-stocks로 테마 종목을 저장해 둔다.
 * 실행: bun run analysis:save
 */
import { readFile } from "node:fs/promises";

import { analysisPeriod, targetDateKst } from "../../lib/analysis/period";
import { saveAnalysis } from "../../lib/analysis/save";
import type { AnalysisDraft, CollectedArticles } from "../../lib/analysis/validate";
import { getStockInfo } from "../../lib/stock-prices";
import { getThemeStockCodes, hasAnalysis, saveAnalysisRow } from "./admin-client";

const targetDate = targetDateKst(new Date());
const dir = `.analysis/${targetDate}`;
const period = analysisPeriod(targetDate);

if (await hasAnalysis(targetDate)) {
  console.log(`${targetDate}은 이미 분석된 날짜라 건너뜁니다.`);
  process.exit(0);
}

const collected = JSON.parse(await readFile(`${dir}/collected.json`, "utf8")).articles as CollectedArticles;
const draft = JSON.parse(await readFile(`${dir}/draft.json`, "utf8")) as AnalysisDraft;

const result = await saveAnalysis({
  targetDate,
  period,
  draft,
  collected,
  hasAnalysis,
  verifyStock: (code) => getStockInfo(code),
  getThemeStocks: getThemeStockCodes,
  save: saveAnalysisRow,
});

if (result.status === "skipped") console.log(`${targetDate}은 이미 분석된 날짜라 건너뜁니다.`);
else if (result.status === "invalid") {
  console.error("검증에 실패해 저장하지 않았습니다:");
  result.errors.forEach((e) => console.error(`- ${e}`));
  process.exit(1);
} else console.log(`${targetDate} 분석을 저장했습니다(id: ${result.id}).`);
