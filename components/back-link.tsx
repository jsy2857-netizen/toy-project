import Link from "next/link";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="self-start rounded-lg py-1 pr-2 text-[0.9375rem] font-medium hover:underline hover:underline-offset-4">
      ← {children}
    </Link>
  );
}
