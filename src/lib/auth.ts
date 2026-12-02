import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

/** Emails (comma separated in ADMIN_EMAILS) that become `admin` when they sign up. */
const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
  user: {
    additionalFields: {
      // never settable from the client — only by the hook below or directly in the database
      role: { type: "string", required: false, defaultValue: "customer", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: { ...user, role: adminEmails.includes(user.email.toLowerCase()) ? "admin" : "customer" },
        }),
      },
    },
  },
  // must stay the LAST plugin: lets server actions set the session cookie
  plugins: [nextCookies()],
});
