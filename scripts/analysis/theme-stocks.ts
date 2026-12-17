/**
 * 분석 절차 0단계: 테마 목록의 테마마다 테마 종목(10–20개)을 정해 저장한다.
 * 에이전트가 .analysis/theme-stocks.json을 작성한 뒤 실행한다: bun run analysis:theme-stocks
 * 형식: { "themes": [ { "name": "방산", "stocks": [ { "code": "012450", "name": "한화에어로스페이스", "market": "KOSPI" } ] } ] }
 * 모든 종목코드는 금융위원회 시세 API에서 같은 이름·시장으로 조회되어야 저장된다.
 */
import { readFile } from "node:fs/promises";

import { saveThemeStocks, type ThemeStocksDraft } from "../../lib/analysis/theme-stocks";
import { getStockInfo } from "../../lib/stock-prices";
import { saveThemeStocksRow } from "./admin-client";

const draft = JSON.parse(await readFile(".analysis/theme-stocks.json", "utf8")) as ThemeStocksDraft;

const result = await saveThemeStocks({
  draft,
  verifyStock: (code) => getStockInfo(code),
  save: saveThemeStocksRow,
});

if (result.status === "invalid") {
  console.error("검증에 실패해 저장하지 않았습니다:");
  result.errors.forEach((e) => console.error(`- ${e}`));
  process.exit(1);
}
console.log(`테마 종목 ${result.stockCount}개를 저장했습니다.`);
