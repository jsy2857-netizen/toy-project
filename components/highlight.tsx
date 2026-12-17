import { splitMatch } from "@/lib/market/search";

/** 검색어와 맞은 부분을 강조한다. */
export function Highlight({ text, query }: { text: string; query?: string }) {
  const parts = query ? splitMatch(text, query) : null;
  if (!parts) return <>{text}</>;
  return (
    <>
      {parts[0]}
      <mark className="rounded-sm bg-primary/20 text-inherit">{parts[1]}</mark>
      {parts[2]}
    </>
  );
}
