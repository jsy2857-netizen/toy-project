import { describe, expect, test } from "vitest";

import { decideAccess } from "./access";

const guest = (pathname: string, search = "") => decideAccess({ pathname, search, signedIn: false, interestCount: 0 });
const member = (pathname: string, interestCount = 5, search = "") =>
  decideAccess({ pathname, search, signedIn: true, interestCount });

describe("로그인하지 않은 사용자", () => {
  test("어떤 화면 주소든 로그인 화면으로 보내고 원래 주소를 남긴다", () => {
    expect(guest("/themes/방산")).toBe(`/auth/login?next=${encodeURIComponent("/themes/방산")}`);
    expect(guest("/stocks", "?q=삼성")).toBe(`/auth/login?next=${encodeURIComponent("/stocks?q=삼성")}`);
    expect(guest("/settings")).toBe(`/auth/login?next=${encodeURIComponent("/settings")}`);
  });

  test("홈 주소는 next 없이 로그인 화면으로 보낸다", () => {
    expect(guest("/")).toBe("/auth/login");
  });

  test("로그인·회원 가입 화면은 그대로 보여 준다", () => {
    expect(guest("/auth/login")).toBeNull();
    expect(guest("/auth/sign-up")).toBeNull();
  });
});

describe("로그인한 사용자", () => {
  test("로그인·회원 가입 화면 주소로 오면 홈으로 보낸다", () => {
    expect(member("/auth/login")).toBe("/");
    expect(member("/auth/sign-up")).toBe("/");
  });

  test("관심 테마가 3개 이상이면 다른 화면은 그대로 보여 준다", () => {
    expect(member("/", 3)).toBeNull();
    expect(member("/stocks/005930")).toBeNull();
  });

  test("관심 테마가 3개 미만이면 선택 화면 외에는 선택 화면으로 보내고 원래 주소를 남긴다", () => {
    expect(member("/", 2)).toBe("/onboarding/themes");
    expect(member("/themes/방산", 0)).toBe(`/onboarding/themes?next=${encodeURIComponent("/themes/방산")}`);
    expect(member("/settings", 1)).toBe(`/onboarding/themes?next=${encodeURIComponent("/settings")}`);
    expect(member("/onboarding/themes", 2)).toBeNull();
  });

  test("로그인 화면 주소도 3개 미만이면 결국 선택 화면을 거친다(먼저 홈으로 간 뒤 이동)", () => {
    expect(member("/auth/login", 0)).toBe("/");
  });

  test("이미 3개 이상이면 선택 화면 주소는 홈으로 보낸다", () => {
    expect(member("/onboarding/themes", 3)).toBe("/");
  });
});

describe("화면 이동이 아닌 요청", () => {
  test("서버 액션 같은 POST 요청은 로그인 상태나 관심 테마와 상관없이 이동시키지 않는다", () => {
    for (const signedIn of [false, true]) {
      expect(decideAccess({ pathname: "/auth/sign-up", search: "", signedIn, interestCount: 0, isNavigation: false })).toBeNull();
    }
  });
});
