/**
 * Staff login for the dashboard — one chamber, one shared staff login.
 *
 * Credentials come from environment variables (STAFF_USERNAME /
 * STAFF_PASSWORD, set as Worker secrets — `wrangler secret put` or the
 * Cloudflare dashboard). A successful login sets an httpOnly cookie holding an HMAC-signed
 * token (the password itself is the signing key and never leaves the
 * server).
 *
 * FAIL-SAFE: when STAFF_PASSWORD is not set, auth is DISABLED and the
 * dashboard behaves exactly as before (open). This keeps a fresh deploy
 * from locking the owner out before he has set the password.
 * The moment STAFF_PASSWORD exists, the gate turns on.
 *
 * Uses Web Crypto only, so the same code runs in Node routes and in the
 * Edge middleware. (SaaS phase replaces this with Better Auth — ROADMAP.)
 */

export const SESSION_COOKIE = "csl-session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function isAuthEnabled(): boolean {
  return Boolean(process.env.STAFF_PASSWORD?.trim());
}

export function expectedUsername(): string {
  return process.env.STAFF_USERNAME?.trim() || "admin";
}

function secret(): string {
  return process.env.STAFF_PASSWORD ?? "";
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmac(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(message),
  );
  return toBase64Url(new Uint8Array(sig));
}

async function digest(value: string): Promise<string> {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return toBase64Url(new Uint8Array(hash));
}

/** Check a login attempt; digests are compared so timing leaks nothing. */
export async function checkCredentials(
  username: string,
  password: string,
): Promise<boolean> {
  if (!isAuthEnabled()) return false;
  const [uGiven, uExpected, pGiven, pExpected] = await Promise.all([
    digest(username),
    digest(expectedUsername()),
    digest(password),
    digest(secret()),
  ]);
  return timingSafeEqual(uGiven, uExpected) && timingSafeEqual(pGiven, pExpected);
}

export async function createSessionToken(): Promise<string> {
  const payload = `${expectedUsername()}.${Date.now() + SESSION_MAX_AGE_SECONDS * 1000}`;
  return `${payload}.${await hmac(payload)}`;
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<boolean> {
  if (!token || !isAuthEnabled()) return false;
  const parts = token.split(".");
  if (parts.length < 3) return false;
  const signature = parts.pop() as string;
  const expires = parts.pop() as string;
  const username = parts.join(".");
  if (username !== expectedUsername()) return false;
  const expMs = Number(expires);
  if (!Number.isFinite(expMs) || expMs < Date.now()) return false;
  const expected = await hmac(`${username}.${expires}`);
  return timingSafeEqual(signature, expected);
}
