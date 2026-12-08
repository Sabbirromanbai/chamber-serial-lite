/**
 * Auth mode switches — deliberately import-free so the Edge middleware
 * can use them without pulling in Better Auth or Prisma.
 *
 * Mode ladder (first match wins):
 *  1. Better Auth mode — BETTER_AUTH_SECRET is set. Real user accounts
 *     with roles (SUPER_ADMIN / OWNER / STAFF / DOCTOR).
 *  2. Legacy mode — STAFF_PASSWORD is set (the original shared staff
 *     login, see legacy-auth.ts). Kept so an existing deployment keeps
 *     working until the owner switches Better Auth on.
 *  3. Open mode — neither is set. The dashboard is open; this fail-safe
 *     means a fresh deploy can never lock the owner out before he has
 *     configured a login.
 */

export function isBetterAuthEnabled(): boolean {
  return Boolean(process.env.BETTER_AUTH_SECRET?.trim());
}

export function isLegacyAuthEnabled(): boolean {
  return Boolean(process.env.STAFF_PASSWORD?.trim());
}

export function isAnyAuthEnabled(): boolean {
  return isBetterAuthEnabled() || isLegacyAuthEnabled();
}
