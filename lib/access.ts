import { MIN_INTEREST_THEMES } from "@/lib/interest-themes";

export const ONBOARDING_PATH = "/onboarding/themes";

export type AccessInput = {
  pathname: string;
  search: string;
  signedIn: boolean;
  /** 로그인한 사용자의 관심 테마 개수. 로그인하지 않았으면 쓰지 않는다. */
  interestCount: number;
  /** 화면 이동(GET·HEAD)이 아닌 요청(서버 액션 등)은 이동시키지 않는다. 액션이 스스로 로그인을 확인한다. */
  isNavigation?: boolean;
};

const isAuthPath = (p: string) => p === "/auth" || p.startsWith("/auth/");
const isOnboardingPath = (p: string) => p === "/onboarding" || p.startsWith("/onboarding/");

const withNext = (target: string, pathname: string, search: string) =>
  pathname === "/" && !search ? target : `${target}?next=${encodeURIComponent(pathname + search)}`;

/**
 * 화면 접근 규칙. 이동해야 하면 이동할 주소(경로와 쿼리)를, 그대로 보여 주면 null을 돌려준다.
 * - 로그인하지 않으면 로그인 화면 외에는 로그인 화면으로 보내고 원래 주소를 next로 남긴다.
 * - 로그인했으면 로그인·회원 가입 화면은 홈으로 보낸다.
 * - 관심 테마가 3개 미만이면 관심 테마 선택 화면 외에는 그 화면으로 보낸다.
 */
export function decideAccess({ pathname, search, signedIn, interestCount, isNavigation = true }: AccessInput): string | null {
  if (!isNavigation) return null;
  if (!signedIn) return isAuthPath(pathname) ? null : withNext("/auth/login", pathname, search);
  if (isAuthPath(pathname)) return "/";
  if (interestCount < MIN_INTEREST_THEMES) return isOnboardingPath(pathname) ? null : withNext(ONBOARDING_PATH, pathname, search);
  return isOnboardingPath(pathname) ? "/" : null;
}
