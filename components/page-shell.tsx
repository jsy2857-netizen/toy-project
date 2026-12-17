import { cn } from "@/lib/utils";

/**
 * 로그인 후 화면 공통 shell. 회색 바탕 위에 한 줄 세로 열을 두고, 콘텐츠 너비·좌우 여백·섹션 간격을
 * 한곳에서 정한다. 개별 화면은 정보 순서만 정한다.
 */
export function PageShell({ className, children, ...props }: React.ComponentProps<"main">) {
  return (
    <main className="flex w-full flex-1 flex-col bg-muted" {...props}>
      <div className={cn("mx-auto flex w-full max-w-160 flex-1 flex-col gap-3 px-3 py-4 sm:px-4 sm:py-6", className)}>
        {children}
      </div>
    </main>
  );
}
