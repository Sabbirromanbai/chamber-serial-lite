"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertIcon,
  LogoutIcon,
  SlidersIcon,
  StethoscopeIcon,
} from "@/components/icons";

const inputCls =
  "w-full rounded-2xl border border-emerald-900/10 bg-white px-3.5 py-3 text-base shadow-inner outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-white/10";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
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
      const next =
        new URLSearchParams(window.location.search).get("next") ??
        "/dashboard";
      window.location.href = next.startsWith("/") ? next : "/dashboard";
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
            স্টাফ লগইন
          </h1>
          <p className="bn-text mt-1.5 text-sm text-emerald-900/60 dark:text-emerald-100/60">
            ড্যাশবোর্ড শুধু চেম্বারের স্টাফদের জন্য। রোগীদের কোনো লগইন লাগে
            না।
          </p>
        </div>

        <form
          onSubmit={submit}
          className="relative mt-6 space-y-3 overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-5 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]"
        >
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
          <div>
            <label
              htmlFor="staff-password"
              className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
            >
              <LogoutIcon className="h-[1.05rem] w-[1.05rem]" />
              পাসওয়ার্ড
            </label>
            <input
              id="staff-password"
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
            disabled={busy}
            className="shadow-glow font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-lg font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
          >
            <StethoscopeIcon className="h-5 w-5" />
            {busy ? "লগইন হচ্ছে…" : "লগইন করুন"}
          </motion.button>
        </form>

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
