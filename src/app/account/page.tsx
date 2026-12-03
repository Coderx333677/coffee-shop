import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { prisma } from "@/lib/prisma";
import { isAdmin, requireUser } from "@/lib/session";
import { cancelMyReservation } from "./actions";

export const metadata: Metadata = { title: "My account — Lake Street Coffee", robots: { index: false } };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { NEW: "Requested", CONFIRMED: "Confirmed", CANCELLED: "Cancelled" };

export default async function AccountPage() {
  const { user } = await requireUser();
  const reservations = await prisma.reservation.findMany({
    where: { OR: [{ userId: user.id }, { email: user.email.toLowerCase() }] },
    orderBy: { date: "desc" },
    take: 50,
  });

  return (
    <main className="mx-auto max-w-[820px] px-5 py-14">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="font-serif text-[24px] font-semibold">
          Lake Street<em className="text-mint">.</em>
        </Link>
        <div className="flex items-center gap-3">
          {isAdmin(user as { role?: unknown }) && (
            <a className="btn btn-sm" href="/admin">
              Admin dashboard
            </a>
          )}
          <SignOutButton />
        </div>
      </header>

      <h1 className="!text-[44px]">Hello, {user.name.split(" ")[0]}</h1>
      <p className="mb-10 mt-2">{user.email}</p>

      <h2 className="!mb-4 !text-[28px]">Your reservations</h2>
      {reservations.length === 0 ? (
        <p>
          Nothing booked yet. <Link className="text-mint underline" href="/#visit">Save a seat</Link> and it will show up here.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--line)] border-y border-line">
          {reservations.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <b className="font-serif text-[20px] font-normal">
                  {r.date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
                </b>
                <small className="block text-dim">
                  {r.guests} {r.guests === 1 ? "guest" : "guests"} · {STATUS[r.status]}
                </small>
              </div>
              {r.status !== "CANCELLED" && (
                <form action={cancelMyReservation}>
                  <input type="hidden" name="id" value={r.id} />
                  <button className="btn btn-ghost btn-sm" type="submit">
                    Cancel
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
