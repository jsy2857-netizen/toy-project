import { describe, expect, test } from "vitest";

import { hasEnoughInterests, interestCountLabel, normalizeInterestThemes } from "./interest-themes";

describe("interest themes", () => {
  test("테마 목록에 없는 이름과 중복을 버리고 테마 목록 순서로 정리한다", () => {
    expect(normalizeInterestThemes(["조선", "없는 테마", "방산", "조선", 3])).toEqual(["방산", "조선"]);
    expect(normalizeInterestThemes("방산")).toEqual([]);
  });

  test("3개 미만이면 남은 개수를 안내하고 3개 이상이면 선택 개수만 보여 준다", () => {
    expect(interestCountLabel(0)).toBe("0개 선택 · 3개 더 골라 주세요");
    expect(interestCountLabel(2)).toBe("2개 선택 · 1개 더 골라 주세요");
    expect(interestCountLabel(3)).toBe("3개 선택");
    expect(interestCountLabel(20)).toBe("20개 선택");
    expect(hasEnoughInterests(["a", "b"])).toBe(false);
    expect(hasEnoughInterests(["a", "b", "c"])).toBe(true);
  });
});
