import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** 한 가지 일을 하는 흰 면. 제목, 보조 설명, 오른쪽 action을 같은 모양으로 둔다. */
export function Panel({
  title,
  sub,
  action,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  title?: React.ReactNode;
  sub?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card
      className={cn("gap-2 rounded-[1.25rem] py-5 shadow-none ring-0 [--card-spacing:--spacing(5)] max-sm:[--card-spacing:--spacing(4)]", className)}
      {...props}
    >
      {title && (
        <div className="flex items-baseline justify-between gap-2 px-(--card-spacing)">
          <h2 className="flex min-w-0 items-baseline gap-2 font-heading text-[1.1875rem] font-bold tracking-tight">
            {title}
            {sub && <small className="font-sans text-[0.8125rem] font-normal text-muted-foreground">{sub}</small>}
          </h2>
          {action}
        </div>
      )}
      {children}
    </Card>
  );
}

export function SoftNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mx-(--card-spacing) rounded-xl bg-muted p-4 text-sm leading-relaxed text-muted-foreground">{children}</p>
  );
}
