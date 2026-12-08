"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertIcon,
  LogoutIcon,
  ShieldIcon,
  SlidersIcon,
  StethoscopeIcon,
} from "@/components/icons";
import { authClient } from "@/lib/auth-client";
import { logoutEverywhere } from "@/lib/logout";

/**
 * The SEPARATE admin login (owner's locked entry flow). Only the
 * Super Admin belongs here: same Better Auth backend as /login, but
 * a distinct door with a distinct look — and after sign-in the role
 * is checked, so a chamber account (OWNER / STAFF / DOCTOR) is signed
 * straight back out with a pointer to the chamber login. Nobody can
 * land in the wrong place by accident.
 */

const inputCls =
  "w-full rounded-2xl border-2 border-white/35 bg-white/15 px-3.5 py-3 text-base text-white shadow-[inset_0_2px_5px_rgba(0,0,0,0.25)] outline-none transition placeholder:text-emerald-100/50 focus:border-gold-400 focus:ring-4 focus:ring-gold-400/25";

type Mode = "loading" | "better-auth" | "legacy" | "open";

type CurrentUser = { name?: string; email?: string; role?: string } | null;

export default function AdminLoginPage() {
  const [mode, setMode] = useState<Mode>("loading");
  const [currentUser, setCurrentUser] = useState<CurrentUser>(null);
  const [switching, setSwitching] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/me");
        const me = (await res.json().catch(() => null)) as {
          authConfigured?: boolean;
          legacyMode?: boolean;
          user?: CurrentUser;
        } | null;
        setCurrentUser(me?.user ?? null);
        if (me?.authConfigured) setMode("better-auth");
        else if (me?.legacyMode) setMode("legacy");
        else setMode("open");
      } catch {
        setMode("open");
      }
    })();
  }, []);

  /** Log the current account out, then show this form again. */
  async function switchAccount() {
    setSwitching(true);
    await logoutEverywhere();
    setCurrentUser(null);
    setSwitching(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        throw new Error("ইমেইল বা পাসওয়ার্ড ভুল হয়েছে — আবার চেষ্টা করুন।");
      }
      const res = await fetch("/api/me");
      const me = (await res.json().catch(() => null)) as {
        user?: { role?: string } | null;
      } | null;
      if (me?.user?.role !== "SUPER_ADMIN") {
        // Wrong door: end the session again immediately.
        await authClient.signOut().catch(() => undefined);
        throw new Error(
          "এই অ্যাকাউন্ট Super Admin নয় — Admin Panel-এ শুধু Super Admin ঢুকতে পারবেন। Chamber-এর জন্য চেম্বার লগইন ব্যবহার করুন।",
        );
      }
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href =
        next && next.startsWith("/admin") ? next : "/admin";
    } catch (err) {
      setError(err instanceof Error ? err.message : "লগইন করা যায়নি।");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 16 }}
        className="w-full"
      >
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <div
              className="halo-breathe pointer-events-none absolute inset-0 -m-4 rounded-full bg-gold-400/25 blur-2xl"
              aria-hidden
            />
            <span className="shadow-glow-gold relative flex h-20 w-20 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-gold-300 via-gold-400 to-gold-600 ring-1 ring-white/40">
              <span className="icon-float inline-flex">
                <ShieldIcon className="h-10 w-10" />
              </span>
            </span>
          </div>
          <h1 className="font-display mt-5 text-3xl font-extrabold">
            Admin লগইন
          </h1>
          <p className="bn-text mt-1.5 text-sm text-emerald-900/60 dark:text-emerald-100/60">
            শুধুমাত্র Super Admin-এর জন্য — পুরো platform-এর management।
            Chamber-এর Owner / Staff / Doctor হলে{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-700 underline underline-offset-4 dark:text-emerald-300"
            >
              চেম্বার লগইন
            </Link>{" "}
            ব্যবহার করুন।
          </p>
        </div>

        {mode === "better-auth" && currentUser?.role === "SUPER_ADMIN" ? (
          <div className="shadow-panel relative mt-6 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-emerald-600 via-emerald-800 to-teal-950 p-5 text-center text-white ring-1 ring-white/25">
            <p className="bn-text font-semibold">
              আপনি ইতিমধ্যে Super Admin হিসেবে লগইন আছেন
            </p>
            <p className="bn-text mt-1 text-sm text-emerald-100/70">
              {currentUser.name || currentUser.email}
            </p>
            <Link
              href="/admin"
              className="shadow-glow-gold font-display mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105"
            >
              <ShieldIcon className="h-5 w-5" />
              Admin Panel-এ যান
            </Link>
            <button
              type="button"
              onClick={() => void switchAccount()}
              disabled={switching}
              className="font-display mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 py-3 font-bold text-white transition hover:bg-white/20 disabled:opacity-40"
            >
              <LogoutIcon className="h-5 w-5" />
              {switching
                ? "লগআউট হচ্ছে…"
                : "লগআউট করে অন্য অ্যাকাউন্টে লগইন করুন"}
            </button>
          </div>
        ) : mode === "better-auth" ? (
          <form
            onSubmit={submit}
            className="shadow-panel relative mt-6 space-y-3 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-emerald-600 via-emerald-800 to-teal-950 p-5 text-white ring-1 ring-white/25"
          >
            {currentUser && (
              <p className="bn-text flex items-center justify-between gap-2 rounded-2xl border border-gold-400/40 bg-gold-500/15 px-3.5 py-2.5 text-sm font-semibold text-gold-200">
                <span>
                  আপনি এখন {currentUser.role} হিসেবে লগইন আছেন — Admin
                  অ্যাকাউন্ট দিয়ে লগইন করলেই session বদলে যাবে।
                </span>
                <button
                  type="button"
                  onClick={() => void switchAccount()}
                  disabled={switching}
                  className="shrink-0 rounded-xl border border-white/30 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-white/20 disabled:opacity-40"
                >
                  লগআউট
                </button>
              </p>
            )}
            <div
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/80 to-transparent"
              aria-hidden
            />
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
              >
                <SlidersIcon className="h-[1.05rem] w-[1.05rem]" />
                Admin ইমেইল
              </label>
              <input
                id="admin-email"
                type="email"
                className={inputCls}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
              >
                <LogoutIcon className="h-[1.05rem] w-[1.05rem]" />
                পাসওয়ার্ড
              </label>
              <input
                id="admin-password"
                type="password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="bn-text flex items-center gap-2 rounded-2xl border border-coral-400/40 bg-coral-500/15 px-3.5 py-2.5 text-sm font-semibold text-coral-300"
                role="alert"
              >
                <AlertIcon className="h-5 w-5 shrink-0" />
                {error}
              </motion.p>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={busy}
              className="shadow-glow-gold font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105 disabled:opacity-40"
            >
              <ShieldIcon className="h-5 w-5" />
              {busy ? "লগইন হচ্ছে…" : "Admin Panel-এ ঢুকুন"}
            </motion.button>
          </form>
        ) : (
          <div className="shadow-panel relative mt-6 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-emerald-600 via-emerald-800 to-teal-950 p-5 text-center text-white ring-1 ring-white/25">
            <p className="bn-text font-semibold">
              {mode === "loading"
                ? "লোড হচ্ছে…"
                : mode === "legacy"
                  ? "Admin Panel-এর জন্য user account login দরকার — এখন shared staff login চালু আছে।"
                  : "লগইন এখনো চালু হয়নি — Admin Panel এখন খোলা আছে।"}
            </p>
            {mode === "open" && (
              <Link
                href="/admin"
                className="shadow-glow-gold font-display mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105"
              >
                <ShieldIcon className="h-5 w-5" />
                Admin Panel-এ যান
              </Link>
            )}
            {mode === "legacy" && (
              <Link
                href="/login"
                className="shadow-glow font-display mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-lg font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
              >
                <StethoscopeIcon className="h-5 w-5" />
                চেম্বার লগইনে যান
              </Link>
            )}
          </div>
        )}

        <p className="mt-5 flex items-center justify-center gap-4 text-center">
          <Link
            href="/"
            className="bn-text text-sm font-semibold text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
          >
            ← হোমপেজে ফিরুন
          </Link>
          <Link
            href="/login"
            className="bn-text inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
          >
            <StethoscopeIcon className="h-4 w-4" />
            চেম্বার লগইন
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
