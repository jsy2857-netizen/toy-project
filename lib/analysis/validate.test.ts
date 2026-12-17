import { describe, expect, test } from "vitest";

import { analysisPeriod } from "./period";
import { validateAnalysis, type AnalysisDraft, type CollectedArticles } from "./validate";

const period = analysisPeriod("2026-12-17");

const article = (n: number, publishedAt = "2026-12-15T03:00:00.000Z") => ({
  title: `기사 ${n}`,
  press: "연합뉴스",
  url: `https://news.google.com/rss/articles/${n}`,
  publishedAt,
});

const names = ["방산", "조선", "원전·SMR", "사이버보안"];

const collected: CollectedArticles = Object.fromEntries(
  names.map((name, i) => [name, [article(i * 10 + 1), article(i * 10 + 2), article(i * 10 + 3)]])
);

const stock = (n: number) => ({
  code: String(100000 + n),
  name: `종목${n}`,
  market: "KOSPI" as const,
  relevance: 90 - n,
  reason: "이유",
});

function theme(name: string, i: number) {
  return {
    name,
    direction: "direct" as const,
    summary: "요약",
    articles: [article(i * 10 + 1), article(i * 10 + 2)],
    stocks: [stock(1), stock(2), stock(3)],
  };
}

const valid = (): AnalysisDraft => ({ themes: names.slice(0, 3).map(theme) });

describe("분석 초안 검증", () => {
  test("규칙을 지킨 초안은 오류가 없다", () => {
    expect(validateAnalysis(valid(), collected, period)).toEqual([]);
  });

  test("유망 테마는 3–5개여야 한다", () => {
    const two = { themes: valid().themes.slice(0, 2) };
    expect(validateAnalysis(two, collected, period).join("\n")).toContain("3–5개");
    const six = { themes: names.concat(["조선", "우주항공"]).map(theme) };
    expect(validateAnalysis(six, collected, period).join("\n")).toContain("3–5개");
  });

  test("테마 목록에 없는 테마는 거부한다", () => {
    const draft = valid();
    draft.themes[0].name = "초전도체";
    expect(validateAnalysis(draft, collected, period).join("\n")).toContain("초전도체");
  });

  test("이번 실행에서 그 테마 키워드로 모으지 않은 기사는 근거 기사가 될 수 없다", () => {
    const draft = valid();
    draft.themes[0].articles.push(article(999));
    expect(validateAnalysis(draft, collected, period).join("\n")).toContain("수집하지 않은 기사");
  });

  test("다른 테마에서 모은 기사를 근거로 쓸 수 없다", () => {
    const draft = valid();
    draft.themes[0].articles = [collected["조선"][0]];
    expect(validateAnalysis(draft, collected, period).join("\n")).toContain("수집하지 않은 기사");
  });

  test("게시 시각이 분석 기간 밖인 기사는 거부한다", () => {
    const old = article(1, "2026-12-01T00:00:00.000Z");
    const draft = valid();
    draft.themes[0].articles = [old];
    const pool = { ...collected, [names[0]]: [old] };
    expect(validateAnalysis(draft, pool, period).join("\n")).toContain("분석 기간");
  });

  test("같은 기사는 한 테마 안에서 한 번만 쓸 수 있다", () => {
    const draft = valid();
    draft.themes[0].articles = [article(1), article(1)];
    expect(validateAnalysis(draft, collected, period).join("\n")).toContain("중복");
  });

  test("테마마다 근거 기사가 한 건 이상 있어야 한다", () => {
    const draft = valid();
    draft.themes[0].articles = [];
    expect(validateAnalysis(draft, collected, period).join("\n")).toContain("근거 기사");
  });

  test("관련 종목은 테마마다 3–5개이고 관련도는 0–100이며 코드는 6자리다", () => {
    const few = valid();
    few.themes[0].stocks = [stock(1)];
    expect(validateAnalysis(few, collected, period).join("\n")).toContain("3–5개");

    const badScore = valid();
    badScore.themes[0].stocks[0].relevance = 101;
    expect(validateAnalysis(badScore, collected, period).join("\n")).toContain("관련도");

    const badCode = valid();
    badCode.themes[0].stocks[0].code = "12AB";
    expect(validateAnalysis(badCode, collected, period).join("\n")).toContain("종목코드");
  });

  test("수혜 방향은 직접 수혜 또는 반대편 수혜여야 한다", () => {
    const draft = valid();
    // @ts-expect-error 잘못된 값을 일부러 넣는다
    draft.themes[0].direction = "neutral";
    expect(validateAnalysis(draft, collected, period).join("\n")).toContain("수혜 방향");
  });
});
