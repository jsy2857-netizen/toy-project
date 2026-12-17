import { Disclaimer } from "@/components/disclaimer";
import { PageShell } from "@/components/page-shell";
import { ThemeCard } from "@/components/theme-card";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { getLatestAnalysisRow } from "@/lib/analysis/repository";
import { buildThemeList } from "@/lib/analysis/view-model";

export default async function Home() {
  const row = await getLatestAnalysisRow();
  const list = row && row.analysis_themes.length > 0 ? buildThemeList(row) : null;

  return (
    <PageShell>
      <header className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">이번 주 유망 테마</h1>
        <p className="text-sm text-muted-foreground">
          뉴스에서 많이 언급되고 흐름이 좋은 테마를 근거 기사와 함께 정리했습니다.
        </p>
        {list && (
          <Badge variant="secondary" className="mt-1.5 h-6 text-[0.8125rem]">
            {list.periodLabel}
          </Badge>
        )}
      </header>

      {list ? (
        <ol aria-label="유망 테마" className="flex flex-col gap-4">
          {list.themes.map((theme, i) => (
            <li key={theme.id}>
              <ThemeCard theme={theme} rank={i + 1} />
            </li>
          ))}
        </ol>
      ) : (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyTitle>아직 정리된 테마가 없습니다</EmptyTitle>
            <EmptyDescription>뉴스 분석이 저장되면 이곳에 유망 테마와 근거 기사가 나타납니다.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <Disclaimer>투자 권유가 아닌 참고 정보입니다. 매수 결정은 직접 판단해 주세요.</Disclaimer>
    </PageShell>
  );
}
