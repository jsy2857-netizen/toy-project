import { describe, expect, test, vi } from "vitest";

import { saveThemeStocks, validateThemeStocks, type ThemeStocksDraft } from "./theme-stocks";
import { THEME_LIST } from "./themes";

const stockOf = (n: number) => ({ code: String(100000 + n), name: `종목${n}`, market: "KOSPI" as const });
const full = (): ThemeStocksDraft => ({
  themes: THEME_LIST.map((t, i) => ({
    name: t.name,
    stocks: Array.from({ length: 10 }, (_, k) => stockOf(i * 100 + k)),
  })),
});

describe("테마 종목 검증", () => {
  test("모든 테마에 10–20개를 정하면 오류가 없다", () => {
    expect(validateThemeStocks(full())).toEqual([]);
    const twenty = full();
    twenty.themes[0].stocks = Array.from({ length: 20 }, (_, k) => stockOf(k));
    expect(validateThemeStocks(twenty)).toEqual([]);
  });

  test("테마 종목이 10개 미만이거나 20개 초과면 거부한다", () => {
    const draft = full();
    draft.themes[0].stocks = draft.themes[0].stocks.slice(0, 9);
    draft.themes[1].stocks = Array.from({ length: 21 }, (_, k) => stockOf(k));
    const text = validateThemeStocks(draft).join("\n");
    expect(text).toContain(`[${THEME_LIST[0].name}] 테마 종목은 10–20개`);
    expect(text).toContain(`[${THEME_LIST[1].name}] 테마 종목은 10–20개`);
  });

  test("테마 목록에 없는 테마, 빠진 테마, 중복 종목, 잘못된 코드와 시장을 거부한다", () => {
    const draft = full();
    draft.themes[0].name = "초전도체";
    draft.themes[1].stocks[1] = { ...draft.themes[1].stocks[0] };
    draft.themes[2].stocks[0] = { code: "12345", name: "짧은코드", market: "KOSPI" };
    draft.themes[3].stocks[0] = { code: "123456", name: "코넥스", market: "KONEX" as "KOSPI" };
    const text = validateThemeStocks(draft).join("\n");
    expect(text).toContain("[초전도체] 테마 목록에 없는 테마");
    expect(text).toContain(`[${THEME_LIST[0].name}] 테마 종목이 정해지지 않았습니다`);
    expect(text).toContain("종목이 중복되었습니다");
    expect(text).toContain("6자리 숫자");
    expect(text).toContain("KOSPI 또는 KOSDAQ");
  });
});

describe("테마 종목 저장 단계", () => {
  const info = (code: string) => ({ name: `종목${Number(code) - 100000}`, market: "KOSPI" });

  test("모든 코드가 같은 이름·시장으로 조회되면 한 번에 저장한다", async () => {
    const save = vi.fn(async () => 200);
    const verifyStock = vi.fn(async (code: string) => info(code));
    const result = await saveThemeStocks({ draft: full(), verifyStock, save });
    expect(result).toEqual({ status: "saved", stockCount: 200 });
    expect(save).toHaveBeenCalledOnce();
    const payload = save.mock.calls[0] as unknown as [{ themes: { name: string; stocks: unknown[] }[] }];
    expect(payload[0].themes).toHaveLength(THEME_LIST.length);
  });

  test("시세가 조회되지 않거나 이름이 다르면 저장하지 않는다", async () => {
    const save = vi.fn(async () => 0);
    const result = await saveThemeStocks({
      draft: full(),
      verifyStock: async (code) => {
        if (code === "100000") throw new Error("조회 안 됨");
        if (code === "100001") return { name: "다른이름", market: "KOSPI" };
        return info(code);
      },
      save,
    });
    expect(result.status).toBe("invalid");
    const text = JSON.stringify(result);
    expect(text).toContain("시세가 조회되지 않는 종목코드");
    expect(text).toContain("이름·시장이 맞지 않습니다");
    expect(save).not.toHaveBeenCalled();
  });
});
