"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

/** A signed-in guest can cancel their own booking (matched by account or by the email they booked with). */
export async function cancelMyReservation(formData: FormData): Promise<void> {
  const { user } = await requireUser();
  const id = String(formData.get("id") ?? "");
  await prisma.reservation.updateMany({
    where: { id, status: { not: "CANCELLED" }, OR: [{ userId: user.id }, { email: user.email.toLowerCase() }] },
    data: { status: "CANCELLED" },
  });
  revalidatePath("/account");
  revalidatePath("/admin");
}
