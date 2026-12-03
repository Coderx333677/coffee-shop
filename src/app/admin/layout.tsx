import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin — Lake Street Coffee", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = await requireAdmin();
  const link = "text-[12px] uppercase tracking-[.16em] text-dim transition-colors hover:text-cream";

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-10">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-8">
          <Link href="/" className="font-serif text-[24px] font-semibold">
            Lake Street<em className="text-mint">.</em> <span className="text-[13px] font-normal text-dim">admin</span>
          </Link>
          <nav className="flex gap-6" aria-label="Admin">
            <a className={link} href="/admin">Reservations</a>
            <a className={link} href="/admin/menu">Menu</a>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[13px] text-dim max-[600px]:hidden">{user.email}</span>
          <SignOutButton />
        </div>
      </header>
      {children}
    </div>
  );
}
