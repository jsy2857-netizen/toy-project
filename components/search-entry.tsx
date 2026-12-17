import { Search } from "lucide-react";
import Link from "next/link";

/** 홈의 종목 검색 입구. 입력창처럼 보이지만 누르면 종목 검색 화면으로 간다. */
export function SearchEntry() {
  return (
    <Link
      href="/stocks"
      className="flex items-center gap-2.5 rounded-2xl bg-card px-4.5 py-3.5 text-[0.9375rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
    >
      <Search aria-hidden className="size-4" />
      종목 이름이나 코드로 검색
    </Link>
  );
}
