import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";
import { isBetterAuthEnabled } from "./auth-config";

export { isBetterAuthEnabled };

/** Public URL of the deployed app (used when BETTER_AUTH_URL is unset). */
export const DEFAULT_BASE_URL =
  "https://chamber-serial-lite.sabbirbai811.workers.dev";

/**
 * Better Auth — real user accounts with roles.
 *
 * Only ACTIVE when BETTER_AUTH_SECRET is set (see auth-config.ts for
 * the mode ladder). Until then this instance exists but its routes are
 * not served (the [...all] route returns 404) and the app keeps the
 * legacy/open behaviour, so a deploy can never lock the owner out.
 *
 * Public sign-up is DISABLED on purpose: accounts are created only by
 * the first-run setup (/setup, first SUPER_ADMIN) or by an OWNER /
 * SUPER_ADMIN from the dashboard (see src/lib/session.ts).
 *
 * Sessions are database-backed via the Prisma adapter, which runs on
 * Cloudflare Workers through the Neon serverless driver (prisma.ts).
 */
export const auth = betterAuth({
  appName: "Chamber Serial Lite",
  // The placeholder is never used for real sessions: the auth routes
  // stay closed until a real BETTER_AUTH_SECRET is configured.
  secret:
    process.env.BETTER_AUTH_SECRET ??
    "placeholder-secret-auth-disabled-until-better-auth-secret-is-set",
  baseURL: process.env.BETTER_AUTH_URL ?? DEFAULT_BASE_URL,
  trustedOrigins: [
    DEFAULT_BASE_URL,
    "https://chamber-serial-lite.vercel.app",
    "http://localhost:3000",
  ],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      // Role + tenancy are set by the server only (input: false), never
      // by anything a client sends.
      role: {
        type: "string",
        required: false,
        defaultValue: "STAFF",
        input: false,
      },
      chamberId: { type: "string", required: false, input: false },
      doctorId: { type: "string", required: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh at most once a day
  },
});

export type AuthSession = typeof auth.$Infer.Session;
