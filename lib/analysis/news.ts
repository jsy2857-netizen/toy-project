import type { AnalysisPeriod } from "./period";

export type Article = {
  title: string;
  press: string;
  url: string;
  publishedAt: string;
};

export function buildRssUrl(keyword: string): string {
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", `${keyword} when:7d`);
  url.searchParams.set("hl", "ko");
  url.searchParams.set("gl", "KR");
  url.searchParams.set("ceid", "KR:ko");
  return url.toString();
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decode(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
      if (entity.startsWith("#x")) return String.fromCodePoint(parseInt(entity.slice(2), 16));
      if (entity.startsWith("#")) return String.fromCodePoint(parseInt(entity.slice(1), 10));
      return ENTITIES[entity.toLowerCase()] ?? match;
    })
    .trim();
}

function tag(block: string, name: string): string | undefined {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return match ? decode(match[1]) : undefined;
}

export function parseRss(xml: string): Article[] {
  const articles: Article[] = [];
  for (const [, block] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const rawTitle = tag(block, "title");
    const url = tag(block, "link");
    const pubDate = tag(block, "pubDate");
    if (!rawTitle || !url || !pubDate) continue;
    const time = Date.parse(pubDate);
    if (Number.isNaN(time)) continue;

    const press = tag(block, "source") ?? "";
    const suffix = ` - ${press}`;
    const title = press && rawTitle.endsWith(suffix) ? rawTitle.slice(0, -suffix.length) : rawTitle;
    articles.push({ title, press, url, publishedAt: new Date(time).toISOString() });
  }
  return articles;
}

export function filterInPeriod(articles: Article[], period: AnalysisPeriod): Article[] {
  return articles.filter((article) => {
    const time = Date.parse(article.publishedAt);
    return time >= period.start.getTime() && time < period.end.getTime();
  });
}
