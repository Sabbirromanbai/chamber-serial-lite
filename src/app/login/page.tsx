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

const inputCls =
  "w-full rounded-2xl border-2 border-emerald-900/25 bg-white px-3.5 py-3 text-base text-emerald-950 shadow-[inset_0_2px_5px_rgba(4,47,46,0.10)] outline-none transition placeholder:text-emerald-900/35 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/25 dark:border-white/30 dark:bg-white/15 dark:text-white dark:placeholder:text-white/40";

type Mode = "loading" | "better-auth" | "legacy" | "open";

type CurrentUser = { name?: string; email?: string; role?: string } | null;

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  OWNER: "Owner",
  STAFF: "Staff",
  DOCTOR: "Doctor",
};

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("loading");
  const [currentUser, setCurrentUser] = useState<CurrentUser>(null);
  const [switching, setSwitching] = useState(false);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [meRes, setupRes] = await Promise.all([
          fetch("/api/me"),
          fetch("/api/setup"),
        ]);
        const me = (await meRes.json().catch(() => null)) as {
          authConfigured?: boolean;
          legacyMode?: boolean;
          user?: CurrentUser;
        } | null;
        setCurrentUser(me?.user ?? null);
        const setup = (await setupRes.json().catch(() => null)) as {
          needed?: boolean;
        } | null;
        setSetupNeeded(Boolean(setup?.needed));
        if (me?.authConfigured) setMode("better-auth");
        else if (me?.legacyMode) setMode("legacy");
        else setMode("open");
      } catch {
        setMode("open");
      }
    })();
  }, []);

  /**
   * Route by role after sign-in (owner's locked flow): SUPER_ADMIN
   * lands on the admin panel (/admin); OWNER / STAFF / DOCTOR land on
   * the chamber dashboard (or the page they were headed to). In
   * legacy/open mode there is no user, so the old default applies.
   */
  async function goNext() {
    const next = new URLSearchParams(window.location.search).get("next");
    try {
      const res = await fetch("/api/me");
      const me = (await res.json().catch(() => null)) as {
        user?: { role?: string } | null;
      } | null;
      if (me?.user?.role === "SUPER_ADMIN") {
        window.location.href =
          next && next.startsWith("/admin") ? next : "/admin";
        return;
      }
    } catch {
      // Fall through to the chamber default below.
    }
    window.location.href =
      next && next.startsWith("/") && !next.startsWith("/admin")
        ? next
        : "/dashboard";
  }

  /** Log the current account out, then show the form again so a
   *  different chamber account can sign in on this same device. */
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
      if (mode === "better-auth") {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) {
          throw new Error("ইমেইল বা পাসওয়ার্ড ভুল হয়েছে — আবার চেষ্টা করুন।");
        }
        await goNext();
        return;
      }
      // Legacy shared staff login.
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "লগইন করা যায়নি — আবার চেষ্টা করুন।",
        );
      }
      await goNext();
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
              className="halo-breathe pointer-events-none absolute inset-0 -m-4 rounded-full bg-emerald-400/25 blur-2xl"
              aria-hidden
            />
            <span className="shadow-glow relative flex h-20 w-20 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 ring-1 ring-white/40">
              <span className="icon-float inline-flex">
                <StethoscopeIcon className="h-10 w-10" />
              </span>
            </span>
          </div>
          <h1 className="font-display mt-5 text-3xl font-extrabold">
            চেম্বার লগইন
          </h1>
          <p className="bn-text mt-1.5 text-sm text-emerald-900/60 dark:text-emerald-100/60">
            Chamber-এর Owner, Staff আর Doctor-দের জন্য। রোগীদের কোনো
            লগইন লাগে না।
          </p>
        </div>

        {mode === "better-auth" && currentUser ? (
          <div className="relative mt-6 overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-5 text-center shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]">
            <p className="bn-text font-semibold">
              আপনি ইতিমধ্যে লগইন আছেন
            </p>
            <p className="bn-text mt-1 text-sm text-emerald-900/60 dark:text-emerald-100/60">
              {currentUser.name || currentUser.email}
              {currentUser.role
                ? ` — ${ROLE_LABEL[currentUser.role] ?? currentUser.role}`
                : ""}
            </p>
            <button
              type="button"
              onClick={() => void goNext()}
              className="shadow-glow font-display mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-lg font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
            >
              <StethoscopeIcon className="h-5 w-5" />
              {currentUser.role === "SUPER_ADMIN"
                ? "Admin Panel-এ যান"
                : "ড্যাশবোর্ডে যান"}
            </button>
            <button
              type="button"
              onClick={() => void switchAccount()}
              disabled={switching}
              className="font-display mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-600/40 bg-white/70 py-3 font-bold text-emerald-800 transition hover:bg-white disabled:opacity-40 dark:bg-white/10 dark:text-emerald-100"
            >
              <LogoutIcon className="h-5 w-5" />
              {switching
                ? "লগআউট হচ্ছে…"
                : "লগআউট করে অন্য অ্যাকাউন্টে লগইন করুন"}
            </button>
          </div>
        ) : mode === "open" ? (
          <div className="relative mt-6 overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-5 text-center shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]">
            <p className="bn-text font-semibold">
              লগইন এখনো চালু হয়নি — ড্যাশবোর্ড এখন খোলা আছে।
            </p>
            <Link
              href="/dashboard"
              className="shadow-glow font-display mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-lg font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
            >
              <StethoscopeIcon className="h-5 w-5" />
              ড্যাশবোর্ডে যান
            </Link>
          </div>
        ) : (
          <form
            onSubmit={submit}
            className="relative mt-6 space-y-3 overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-5 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]"
          >
            {mode === "better-auth" ? (
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
                >
                  <SlidersIcon className="h-[1.05rem] w-[1.05rem]" />
                  ইমেইল
                </label>
                <input
                  id="login-email"
                  type="email"
                  className={inputCls}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="staff-username"
                  className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
                >
                  <SlidersIcon className="h-[1.05rem] w-[1.05rem]" />
                  ইউজারনেম
                </label>
                <input
                  id="staff-username"
                  className={inputCls}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            )}
            <div>
              <label
                htmlFor="login-password"
                className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
              >
                <LogoutIcon className="h-[1.05rem] w-[1.05rem]" />
                পাসওয়ার্ড
              </label>
              <input
                id="login-password"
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
                className="bn-text flex items-center gap-2 rounded-2xl border border-coral-500/25 bg-coral-500/10 px-3.5 py-2.5 text-sm font-semibold text-coral-700 dark:text-coral-300"
                role="alert"
              >
                <AlertIcon className="h-5 w-5 shrink-0" />
                {error}
              </motion.p>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={busy || mode === "loading"}
              className="shadow-glow font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-lg font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
            >
              <StethoscopeIcon className="h-5 w-5" />
              {busy ? "লগইন হচ্ছে…" : "লগইন করুন"}
            </motion.button>
          </form>
        )}

        {/* Separate admin door — deliberately distinct from the
            chamber login above so nobody lands in the wrong place. */}
        <Link href="/admin/login" className="group mt-4 block">
          <span className="flex items-center gap-3 rounded-[1.75rem] border border-gold-500/30 bg-gradient-to-r from-gold-400/15 to-gold-500/5 px-5 py-4 shadow-card backdrop-blur transition group-hover:border-gold-500/60 dark:from-gold-400/10 dark:to-transparent">
            <span className="shadow-badge flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 ring-1 ring-white/40">
              <ShieldIcon className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="font-display block font-extrabold text-gold-700 dark:text-gold-300">
                Admin লগইন
              </span>
              <span className="bn-text block text-sm text-emerald-900/60 dark:text-emerald-100/60">
                শুধুমাত্র Super Admin-এর জন্য — platform management।
              </span>
            </span>
            <span className="font-num ml-auto shrink-0 text-xl text-gold-600 transition group-hover:translate-x-1 dark:text-gold-300">
              →
            </span>
          </span>
        </Link>

        {setupNeeded && (
          <p className="bn-text mt-4 text-center text-sm font-semibold">
            এখনো কোনো অ্যাকাউন্ট তৈরি হয়নি —{" "}
            <Link
              href="/setup"
              className="text-emerald-700 underline underline-offset-4 dark:text-emerald-300"
            >
              প্রথম অ্যাকাউন্ট (Super Admin) তৈরি করুন
            </Link>
          </p>
        )}

        <p className="mt-5 text-center">
          <Link
            href="/"
            className="bn-text text-sm font-semibold text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
          >
            ← হোমপেজে ফিরুন
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
