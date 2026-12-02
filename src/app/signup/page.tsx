import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Create account — Lake Street Coffee", robots: { index: false } };

export default async function SignupPage() {
  if (await getSession()) redirect("/account");
  return (
    <AuthShell
      title="Join Lake Street"
      footer={
        <>
          Already have an account?{" "}
          <a className="text-mint underline" href="/login">
            Sign in
          </a>
        </>
      }
    >
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
