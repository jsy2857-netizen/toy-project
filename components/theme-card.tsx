import Link from "next/link";

import { DirectionBadge } from "@/components/direction-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ThemeListItem } from "@/lib/analysis/view-model";

const VISIBLE_ARTICLES = 3;

function ArticleItem({ article }: { article: ThemeListItem["articles"][number] }) {
  return (
    <li className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        className="min-w-0 text-sm hover:underline hover:underline-offset-4 sm:truncate"
      >
        {article.title}
      </a>
      <span className="shrink-0 text-xs text-muted-foreground">{article.press}</span>
    </li>
  );
}

export function ThemeCard({ theme, rank }: { theme: ThemeListItem; rank: number }) {
  const shown = theme.articles.slice(0, VISIBLE_ARTICLES);
  const rest = theme.articles.slice(VISIBLE_ARTICLES);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="grid size-8 shrink-0 place-items-center rounded-full bg-muted font-heading text-sm font-semibold"
            >
              {rank}
            </span>
            <div className="flex flex-col gap-2">
              <CardTitle className="text-lg">
                <h2>
                  <Link href={`/themes/${theme.id}`} className="hover:underline hover:underline-offset-4">
                    {theme.name}
                  </Link>
                </h2>
              </CardTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge>언급 {theme.mentionCount}건</Badge>
                <DirectionBadge direction={theme.direction} />
              </div>
            </div>
          </div>
          <Link
            href={`/themes/${theme.id}`}
            className={buttonVariants({ variant: "outline", size: "sm", className: "w-full sm:w-auto" })}
          >
            관련 종목 {theme.stockCount}개 보기 →
          </Link>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-[0.9375rem] leading-relaxed">{theme.summary}</p>
        <div className="flex flex-col gap-2 border-t pt-3">
          <h3 className="text-xs font-medium text-muted-foreground">근거 기사</h3>
          <ul className="flex flex-col gap-1.5">
            {shown.map((article) => (
              <ArticleItem key={article.url} article={article} />
            ))}
          </ul>
          {rest.length > 0 && (
            <details className="group flex flex-col gap-1.5">
              <summary className="w-fit cursor-pointer text-sm font-medium text-primary">
                <span className="group-open:hidden">근거 기사 {theme.mentionCount}건 모두 보기</span>
                <span className="hidden group-open:inline">접기</span>
              </summary>
              <ul className="mt-2 flex flex-col gap-1.5">
                {rest.map((article) => (
                  <ArticleItem key={article.url} article={article} />
                ))}
              </ul>
            </details>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
