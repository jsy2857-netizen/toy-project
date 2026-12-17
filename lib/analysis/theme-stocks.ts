import { THEME_LIST } from "./themes";

export type ThemeStockDraft = {
  name: string;
  stocks: { code: string; name: string; market: "KOSPI" | "KOSDAQ" }[];
};
export type ThemeStocksDraft = { themes: ThemeStockDraft[] };

export const MIN_THEME_STOCKS = 10;
export const MAX_THEME_STOCKS = 20;

/** 테마 종목 초안이 규칙을 지키는지 확인하고, 어긴 항목을 설명하는 목록을 돌려준다. */
export function validateThemeStocks(draft: ThemeStocksDraft): string[] {
  const errors: string[] = [];
  const known = new Set(THEME_LIST.map((t) => t.name));
  const seen = new Set<string>();

  for (const theme of draft.themes) {
    const at = `[${theme.name}]`;
    if (!known.has(theme.name)) errors.push(`${at} 테마 목록에 없는 테마입니다.`);
    if (seen.has(theme.name)) errors.push(`${at} 같은 테마가 두 번 들어 있습니다.`);
    seen.add(theme.name);

    if (theme.stocks.length < MIN_THEME_STOCKS || theme.stocks.length > MAX_THEME_STOCKS) {
      errors.push(`${at} 테마 종목은 ${MIN_THEME_STOCKS}–${MAX_THEME_STOCKS}개여야 합니다(현재 ${theme.stocks.length}개).`);
    }
    const codes = new Set<string>();
    for (const stock of theme.stocks) {
      if (!/^\d{6}$/.test(stock.code)) errors.push(`${at} 종목코드는 6자리 숫자여야 합니다: ${stock.name} ${stock.code}`);
      if (codes.has(stock.code)) errors.push(`${at} 종목이 중복되었습니다: ${stock.name}`);
      codes.add(stock.code);
      if (stock.market !== "KOSPI" && stock.market !== "KOSDAQ") {
        errors.push(`${at} 시장은 KOSPI 또는 KOSDAQ이어야 합니다: ${stock.name}`);
      }
      if (!stock.name.trim()) errors.push(`${at} 종목명이 비어 있습니다: ${stock.code}`);
    }
  }
  for (const name of known) if (!seen.has(name)) errors.push(`[${name}] 테마 종목이 정해지지 않았습니다.`);
  return errors;
}

export type ThemeStocksSaveResult =
  | { status: "invalid"; errors: string[] }
  | { status: "saved"; stockCount: number };

const normalize = (name: string) => name.replace(/\s+/g, "");

/**
 * 테마 종목 저장 단계. 초안을 검증하고, 모든 종목코드가 금융위원회 시세 API에서 같은 이름·시장으로
 * 조회되는지 확인한 뒤에만 한 번에 저장한다.
 */
export async function saveThemeStocks(options: {
  draft: ThemeStocksDraft;
  verifyStock: (code: string) => Promise<{ name: string; market: string }>;
  save: (payload: unknown) => Promise<number>;
}): Promise<ThemeStocksSaveResult> {
  const { draft } = options;
  const errors = validateThemeStocks(draft);

  const verified = new Map<string, { name: string; market: string } | Error>();
  for (const code of new Set(draft.themes.flatMap((t) => t.stocks.map((s) => s.code)))) {
    if (!/^\d{6}$/.test(code)) continue;
    try {
      verified.set(code, await options.verifyStock(code));
    } catch (error) {
      verified.set(code, error instanceof Error ? error : new Error(String(error)));
    }
  }
  for (const theme of draft.themes) {
    for (const stock of theme.stocks) {
      const info = verified.get(stock.code);
      if (!info) continue;
      const at = `[${theme.name}]`;
      if (info instanceof Error) errors.push(`${at} 시세가 조회되지 않는 종목코드입니다: ${stock.name} ${stock.code} (${info.message})`);
      else if (normalize(info.name) !== normalize(stock.name) || info.market !== stock.market) {
        errors.push(`${at} 종목코드와 이름·시장이 맞지 않습니다: ${stock.code}는 ${info.name}(${info.market})입니다. 초안: ${stock.name}(${stock.market})`);
      }
    }
  }
  if (errors.length > 0) return { status: "invalid", errors };

  const stockCount = await options.save({
    themes: draft.themes.map((t) => ({
      name: t.name,
      stocks: t.stocks.map(({ code, name, market }) => ({ code, name, market })),
    })),
  });
  return { status: "saved", stockCount };
}
