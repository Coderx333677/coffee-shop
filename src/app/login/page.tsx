import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in — Lake Street Coffee", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getSession()) redirect("/account");
  return (
    <AuthShell
      title="Welcome back"
      footer={
        <>
          New here?{" "}
          <a className="text-mint underline" href="/signup">
            Create an account
          </a>
        </>
      }
    >
      <AuthForm mode="login" next={next} />
    </AuthShell>
  );
}
