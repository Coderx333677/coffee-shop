"use client";

import { useActionState, useEffect, useRef } from "react";
import { reserveSeat, type ReserveState } from "@/app/actions";

const field =
  "mb-3 w-full border-0 border-b border-line bg-transparent py-[13px] text-cream outline-0 transition-colors placeholder:text-dim focus:border-caramel [color-scheme:dark]";

export function ReservationForm({ className }: { className: string }) {
  const [state, action, pending] = useActionState<ReserveState | null, FormData>(reserveSeat, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  // today in the visitor's own timezone, so "today" is always bookable
  const min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  return (
    <form ref={formRef} action={action} className={className}>
      <h3 className="mb-[18px] font-serif text-[30px] font-normal text-mint">Save a seat</h3>
      <input className={field} type="text" name="name" placeholder="Your name" autoComplete="name" required maxLength={120} />
      <input className={field} type="email" name="email" placeholder="Email" autoComplete="email" required maxLength={254} />
      <div className="flex gap-3">
        <input className={`${field} flex-1`} type="date" name="date" aria-label="Date" min={min} required />
        <select className={`${field} w-[96px]`} name="guests" aria-label="Guests" defaultValue="2">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n} className="bg-bg">
              {n} {n === 1 ? "guest" : "guests"}
            </option>
          ))}
        </select>
      </div>
      {/* honeypot — hidden from people, irresistible to bots */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" />
      <button className="btn mt-2.5 disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "Reserving…" : "Reserve"}
      </button>
      <small role="status" aria-live="polite" className={`mt-3 block ${state && !state.ok ? "text-[#f0a38f]" : "text-mint"}`}>
        {state?.message}
      </small>
    </form>
  );
}
