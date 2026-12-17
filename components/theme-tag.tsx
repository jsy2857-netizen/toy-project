import { cn } from "@/lib/utils";
import type { ThemeTag as Tag } from "@/lib/home/promising";

/** 종목의 테마 태그. 유망 테마면 강조 색에 "유망", 둘 이상이면 "외 N", 없으면 "테마 없음". */
export function ThemeTag({ tag, className }: { tag: Tag; className?: string }) {
  const base = "inline-flex max-w-full flex-wrap items-baseline gap-x-1 rounded-lg px-2 py-1 text-xs font-semibold leading-snug [word-break:keep-all]";
  if (!tag) return <span className={cn(base, "bg-muted text-muted-foreground", className)}>테마 없음</span>;
  const suffix = [tag.hot ? "유망" : null, tag.more > 0 ? `외 ${tag.more}` : null].filter(Boolean).join(" · ");
  return (
    <span className={cn(base, tag.hot ? "bg-primary/10 text-primary" : "bg-muted text-foreground", className)}>
      {tag.name}
      {suffix && <small className="font-normal opacity-80">{suffix}</small>}
    </span>
  );
}
