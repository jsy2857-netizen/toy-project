import { spawnSync } from "node:child_process";
import { mkdirSync, unlinkSync, writeFileSync } from "node:fs";

/**
 * 분석 절차의 DB 접근. service role 키를 두지 않고 로그인된 Supabase CLI로 연결된
 * 프로젝트에 SQL을 실행한다. 조회는 읽기 전용이고, 저장만 호스팅 변경 확인(--yes)을 넘긴다.
 */
function runCli(args: string[]): string {
  const result = spawnSync("bunx", ["supabase", "db", "query", "--remote", "--output-format", "json", ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`supabase CLI 실패: ${(result.stderr || result.stdout).trim().slice(0, 500)}`);
  }
  return result.stdout;
}

function parseRows(stdout: string): Record<string, unknown>[] {
  const json = stdout.slice(stdout.indexOf("{"));
  return (JSON.parse(json) as { rows: Record<string, unknown>[] }).rows;
}

export async function hasAnalysis(targetDate: string): Promise<boolean> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) throw new Error(`잘못된 대상 일자: ${targetDate}`);
  const rows = parseRows(
    runCli(["--read-only", `select count(*)::int as n from public.analyses where target_date = '${targetDate}'`])
  );
  return Number(rows[0]?.n ?? 0) > 0;
}

/** public.save_analysis(payload)를 한 트랜잭션으로 호출하고 새 분석 id를 돌려준다. */
export async function saveAnalysisRow(payload: unknown): Promise<string> {
  const json = JSON.stringify(payload);
  // 기사 제목에 어떤 문자가 있어도 깨지지 않도록 payload에 없는 달러 인용 태그를 고른다.
  let tag = "payload";
  while (json.includes(`$${tag}$`)) tag += "x";
  mkdirSync(".analysis", { recursive: true });
  const file = ".analysis/save.sql";
  writeFileSync(file, `select public.save_analysis($${tag}$${json}$${tag}$::jsonb) as id;`);
  try {
    const rows = parseRows(runCli(["--yes", "--file", file]));
    return String(rows[0]?.id);
  } finally {
    unlinkSync(file);
  }
}

/** 테마 이름 → 그 테마의 테마 종목 코드들. 분석 저장 단계가 관련 종목을 검증할 때 쓴다. */
export async function getThemeStockCodes(): Promise<Record<string, string[]>> {
  const rows = parseRows(runCli(["--read-only", "select theme_name, code from public.theme_stocks"]));
  const result: Record<string, string[]> = {};
  for (const row of rows) (result[String(row.theme_name)] ??= []).push(String(row.code));
  return result;
}

/** public.save_theme_stocks(payload)를 한 트랜잭션으로 호출하고 저장한 종목 수를 돌려준다. */
export async function saveThemeStocksRow(payload: unknown): Promise<number> {
  const json = JSON.stringify(payload);
  let tag = "payload";
  while (json.includes(`$${tag}$`)) tag += "x";
  mkdirSync(".analysis", { recursive: true });
  const file = ".analysis/save-theme-stocks.sql";
  writeFileSync(file, `select public.save_theme_stocks($${tag}$${json}$${tag}$::jsonb) as saved;`);
  try {
    const rows = parseRows(runCli(["--yes", "--file", file]));
    return Number(rows[0]?.saved);
  } finally {
    unlinkSync(file);
  }
}
