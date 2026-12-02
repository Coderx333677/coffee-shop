import { prisma } from "@/lib/prisma";
import { setReservationStatus } from "./actions";

const BADGE: Record<string, string> = {
  NEW: "bg-caramel/20 text-caramel",
  CONFIRMED: "bg-mint/20 text-mint",
  CANCELLED: "bg-white/10 text-dim",
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[18px] border border-line bg-[rgba(244,234,216,.05)] p-5">
      <strong className="block font-serif text-[38px] font-normal">{value}</strong>
      <span className="text-[11px] uppercase tracking-[.14em] text-dim">{label}</span>
    </div>
  );
}

export default async function AdminReservations() {
  const startOfToday = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const [reservations, pending, upcoming, total] = await Promise.all([
    prisma.reservation.findMany({ orderBy: [{ date: "asc" }, { createdAt: "asc" }], where: { date: { gte: startOfToday } }, take: 200 }),
    prisma.reservation.count({ where: { status: "NEW", date: { gte: startOfToday } } }),
    prisma.reservation.count({ where: { status: { not: "CANCELLED" }, date: { gte: startOfToday } } }),
    prisma.reservation.count(),
  ]);

  return (
    <>
      <div className="mb-10 grid grid-cols-3 gap-4 max-[640px]:grid-cols-1">
        <Stat label="Awaiting confirmation" value={pending} />
        <Stat label="Upcoming bookings" value={upcoming} />
        <Stat label="All-time requests" value={total} />
      </div>

      <h1 className="!mb-5 !text-[32px]">Upcoming reservations</h1>
      {reservations.length === 0 ? (
        <p>No upcoming reservations.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-[14px]">
            <thead className="text-[11px] uppercase tracking-[.14em] text-dim">
              <tr>
                {["Date", "Guest", "Email", "Party", "Status", ""].map((h) => (
                  <th key={h} className="border-b border-line px-3 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.id} className="border-b border-line align-middle">
                  <td className="px-3 py-3">{r.date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</td>
                  <td className="px-3 py-3 font-medium">{r.name}</td>
                  <td className="px-3 py-3 text-dim">{r.email}</td>
                  <td className="px-3 py-3">{r.guests}</td>
                  <td className="px-3 py-3">
                    <span className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${BADGE[r.status]}`}>{r.status.toLowerCase()}</span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-2">
                      {r.status !== "CONFIRMED" && (
                        <form action={setReservationStatus}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value="CONFIRMED" />
                          <button className="btn btn-sm" type="submit">Confirm</button>
                        </form>
                      )}
                      {r.status !== "CANCELLED" && (
                        <form action={setReservationStatus}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value="CANCELLED" />
                          <button className="btn btn-ghost btn-sm" type="submit">Cancel</button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
