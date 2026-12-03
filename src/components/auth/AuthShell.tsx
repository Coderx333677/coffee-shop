import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="w-full max-w-[420px] rounded-[22px] border border-line bg-[rgba(244,234,216,.05)] p-9 backdrop-blur-[10px]">
        <Link href="/" className="mb-8 block font-serif text-[24px] font-semibold">
          Lake Street<em className="text-mint">.</em>
        </Link>
        <h1 className="mb-6 !text-[34px] !leading-tight">{title}</h1>
        {children}
        <div className="mt-6 border-t border-line pt-5 text-[13px] text-dim">{footer}</div>
      </div>
    </main>
  );
}
