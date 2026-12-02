"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const field =
  "mb-3 w-full border-0 border-b border-line bg-transparent py-[13px] text-cream outline-0 transition-colors placeholder:text-dim focus:border-caramel";

/** Only allow same-site relative redirects (blocks open-redirect via ?next=). */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "");
    const password = String(fd.get("password") ?? "");

    const res =
      mode === "signup"
        ? await authClient.signUp.email({ name: String(fd.get("name") ?? ""), email, password })
        : await authClient.signIn.email({ email, password });

    setPending(false);
    if (res.error) {
      setError(res.error.message ?? "Something went wrong. Please try again.");
      return;
    }
    router.push(safeNext(next));
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit}>
      {mode === "signup" && <input className={field} name="name" placeholder="Your name" autoComplete="name" required maxLength={120} />}
      <input className={field} type="email" name="email" placeholder="Email" autoComplete="email" required maxLength={254} />
      <input
        className={field}
        type="password"
        name="password"
        placeholder={mode === "signup" ? "Password (min 8 characters)" : "Password"}
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        required
        minLength={8}
        maxLength={128}
      />
      <button className="btn mt-2.5 w-full disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "One moment…" : mode === "signup" ? "Create account" : "Sign in"}
      </button>
      <p role="alert" aria-live="polite" className="mt-3 min-h-[1.5em] text-[13px] !text-[#f0a38f]">
        {error}
      </p>
    </form>
  );
}
