import { describe, expect, test } from "vitest";

import { analysisPeriod } from "./period";
import { buildRssUrl, filterInPeriod, parseRss } from "./news";

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>x</title>
<item>
  <title>HBM 수요 급증…SK하이닉스 증설 검토 - 전자신문</title>
  <link>https://news.google.com/rss/articles/AAA?oc=5</link>
  <pubDate>Tue, 15 Dec 2026 03:00:00 GMT</pubDate>
  <source url="https://www.etnews.com">전자신문</source>
</item>
<item>
  <title>&quot;AI 반도체&quot; 투자 &amp; 전망 - 시장 - 한국경제</title>
  <link>https://news.google.com/rss/articles/BBB?oc=5</link>
  <pubDate>Wed, 09 Dec 2026 14:00:00 GMT</pubDate>
  <source url="https://www.hankyung.com">한국경제</source>
</item>
</channel></rss>`;

describe("Google News RSS", () => {
  test("키워드로 한국어·한국 지역, 7일 조건의 조회 주소를 만든다", () => {
    const url = new URL(buildRssUrl("AI 반도체"));
    expect(url.origin + url.pathname).toBe("https://news.google.com/rss/search");
    expect(url.searchParams.get("q")).toBe("AI 반도체 when:7d");
    expect(url.searchParams.get("hl")).toBe("ko");
    expect(url.searchParams.get("gl")).toBe("KR");
    expect(url.searchParams.get("ceid")).toBe("KR:ko");
  });

  test("기사 제목, 언론사, 링크, 게시 시각을 읽고 제목 끝의 언론사 표기는 떼어 낸다", () => {
    const articles = parseRss(RSS);
    expect(articles).toEqual([
      {
        title: "HBM 수요 급증…SK하이닉스 증설 검토",
        press: "전자신문",
        url: "https://news.google.com/rss/articles/AAA?oc=5",
        publishedAt: "2026-12-15T03:00:00.000Z",
      },
      {
        title: '"AI 반도체" 투자 & 전망 - 시장',
        press: "한국경제",
        url: "https://news.google.com/rss/articles/BBB?oc=5",
        publishedAt: "2026-12-09T14:00:00.000Z",
      },
    ]);
  });

  test("분석 기간 밖에 게시된 기사는 걸러 낸다", () => {
    const period = analysisPeriod("2026-12-17"); // 12-10 00:00 KST ~ 12-17 00:00 KST
    const kept = filterInPeriod(parseRss(RSS), period);
    expect(kept.map((a) => a.url)).toEqual([
      "https://news.google.com/rss/articles/AAA?oc=5",
    ]);
  });

  test("기간 시작 시각은 포함하고 끝 시각은 포함하지 않는다", () => {
    const period = analysisPeriod("2026-12-17");
    const at = (iso: string) => ({ title: "t", press: "p", url: iso, publishedAt: iso });
    const kept = filterInPeriod(
      [
        at("2026-12-09T14:59:59.000Z"),
        at("2026-12-09T15:00:00.000Z"),
        at("2026-12-16T14:59:59.000Z"),
        at("2026-12-16T15:00:00.000Z"),
      ],
      period
    );
    expect(kept.map((a) => a.url)).toEqual([
      "2026-12-09T15:00:00.000Z",
      "2026-12-16T14:59:59.000Z",
    ]);
  });
});
