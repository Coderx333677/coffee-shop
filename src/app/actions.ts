"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isDbConfigured, prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export type ReserveState = { ok: boolean; message: string };

const today = () => new Date().toISOString().slice(0, 10);

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(120),
  email: z.string().trim().email("That email doesn't look right.").max(254),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a date.")
    .refine((d) => d >= today(), "Please pick today or a future date."),
  guests: z.coerce.number().int().min(1, "At least one guest.").max(12, "For more than 12 guests, please call us."),
});

export async function reserveSeat(_prev: ReserveState | null, formData: FormData): Promise<ReserveState> {
  // Honeypot: real people never fill this hidden field
  if (formData.get("company")) return { ok: true, message: "Thank you — your seat is saved ☕" };

  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    date: formData.get("date"),
    guests: formData.get("guests"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check your details." };
  }

  if (!isDbConfigured) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[reserve] DATABASE_URL not set — logging instead:", parsed.data);
      return { ok: true, message: "Thank you — your seat is saved ☕ (dev mode: not stored)" };
    }
    return { ok: false, message: "Reservations are offline right now. Please call us instead." };
  }

  try {
    // Link the booking to the account when the visitor is signed in
    const session = await getSession().catch(() => null);
    await prisma.reservation.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        date: new Date(`${parsed.data.date}T00:00:00.000Z`),
        guests: parsed.data.guests,
        userId: session?.user.id ?? null,
      },
    });
  } catch (e) {
    console.error("[reserve] insert failed:", e instanceof Error ? e.message : e);
    return { ok: false, message: "Something went wrong. Please try again in a moment." };
  }

  revalidatePath("/admin");
  revalidatePath("/account");
  return { ok: true, message: "Thank you — your seat is saved ☕" };
}
