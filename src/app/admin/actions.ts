"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

/* Every action re-checks the admin role on the server — the UI hiding a button is not security. */

const STATUSES = ["NEW", "CONFIRMED", "CANCELLED"] as const;

export async function setReservationStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = z.enum(STATUSES).safeParse(formData.get("status"));
  if (!id || !status.success) return;
  await prisma.reservation.update({ where: { id }, data: { status: status.data } });
  revalidatePath("/admin");
  revalidatePath("/account");
}

const itemSchema = z.object({
  category: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(160).default(""),
  price: z.coerce.number().min(0).max(999),
  position: z.coerce.number().int().min(0).max(999).default(0),
});

function refreshMenu() {
  revalidatePath("/"); // public page (ISR) picks the change up immediately
  revalidatePath("/admin/menu");
}

export async function createMenuItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = itemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await prisma.menuItem.create({ data: parsed.data });
  refreshMenu();
}

export async function updateMenuItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const parsed = itemSchema.safeParse(Object.fromEntries(formData));
  if (!Number.isInteger(id) || !parsed.success) return;
  await prisma.menuItem.update({
    where: { id },
    data: { ...parsed.data, isAvailable: formData.get("isAvailable") === "on" },
  });
  refreshMenu();
}

export async function deleteMenuItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await prisma.menuItem.delete({ where: { id } }).catch(() => {});
  refreshMenu();
}
