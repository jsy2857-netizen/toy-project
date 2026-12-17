import { cn } from "@/lib/utils";

/** 화면 공통 shell: 콘텐츠 너비, 좌우 여백, 섹션 간격을 한곳에서 정한다. */
export function PageShell({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      className={cn("mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6", className)}
      {...props}
    />
  );
}
