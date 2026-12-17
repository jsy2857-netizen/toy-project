import { THEME_LIST } from "@/lib/analysis/themes";

export const MIN_INTEREST_THEMES = 3;
export const THEME_NAMES = THEME_LIST.map((t) => t.name);

/** 테마 목록에 있는 이름만, 중복 없이, 테마 목록 순서로 남긴다. */
export function normalizeInterestThemes(names: unknown): string[] {
  if (!Array.isArray(names)) return [];
  const picked = new Set(names.filter((n): n is string => typeof n === "string"));
  return THEME_NAMES.filter((n) => picked.has(n));
}

/** 선택 개수 문구: "N개 선택 · M개 더 골라 주세요" 또는 "N개 선택". */
export function interestCountLabel(count: number): string {
  return count >= MIN_INTEREST_THEMES
    ? `${count}개 선택`
    : `${count}개 선택 · ${MIN_INTEREST_THEMES - count}개 더 골라 주세요`;
}

export const hasEnoughInterests = (names: string[]) => names.length >= MIN_INTEREST_THEMES;
