import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export const isAdmin = (user: { role?: unknown } | null | undefined) => user?.role === "admin";

/** Server-side guard: redirect to /login when signed out. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Server-side guard for every admin page AND every admin server action. */
export async function requireAdmin() {
  const session = await requireUser();
  if (!isAdmin(session.user as { role?: unknown })) redirect("/account");
  return session;
}
