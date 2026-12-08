"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertIcon,
  LogoutIcon,
  SlidersIcon,
  StethoscopeIcon,
  UserPlusIcon,
} from "@/components/icons";

const inputCls =
  "w-full rounded-2xl border-2 border-emerald-900/25 bg-white px-3.5 py-3 text-base text-emerald-950 shadow-[inset_0_2px_5px_rgba(4,47,46,0.10)] outline-none transition placeholder:text-emerald-900/35 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/25 dark:border-white/30 dark:bg-white/15 dark:text-white dark:placeholder:text-white/40";

type Phase = "loading" | "form" | "not-configured" | "done-already" | "done";

export default function SetupPage() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/setup");
        const data = (await res.json().catch(() => null)) as {
          authConfigured?: boolean;
          needed?: boolean;
        } | null;
        if (!data?.authConfigured) setPhase("not-configured");
        else if (data.needed) setPhase("form");
        else setPhase("done-already");
      } catch {
        setPhase("not-configured");
      }
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "অ্যাকাউন্ট তৈরি করা যায়নি — আবার চেষ্টা করুন।",
        );
      }
      setPhase("done");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "অ্যাকাউন্ট তৈরি করা যায়নি।",
      );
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
            <span className="shadow-glow-gold relative flex h-20 w-20 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-gold-300 via-gold-500 to-amber-600 ring-1 ring-white/40">
              <span className="icon-float inline-flex">
                <UserPlusIcon className="h-10 w-10" />
              </span>
            </span>
          </div>
          <h1 className="font-display mt-5 text-3xl font-extrabold">
            প্রথম সেটআপ
          </h1>
          <p className="bn-text mt-1.5 text-sm text-emerald-900/60 dark:text-emerald-100/60">
            সবার প্রথমে মালিকের (Super Admin) অ্যাকাউন্ট তৈরি করুন। এই
            সেটআপ একবারই করা যায় — হয়ে গেলে এই পেজ নিজে থেকে বন্ধ হয়ে
            যাবে।
          </p>
        </div>

        {phase === "loading" && (
          <p className="bn-text mt-6 text-center font-semibold">
            যাচাই করা হচ্ছে…
          </p>
        )}

        {phase === "not-configured" && (
          <div className="bn-text mt-6 rounded-[1.75rem] border border-gold-500/30 bg-gold-400/15 p-5 font-semibold text-amber-900 shadow-lift dark:text-gold-200">
            লগইন সিস্টেম এখনো চালু হয়নি। আগে Cloudflare-এ Worker-এর
            Settings → Variables and Secrets-এ{" "}
            <span className="font-num">BETTER_AUTH_SECRET</span> নামে একটি
            Secret যোগ করতে হবে। তারপর এই পেজে ফিরে আসুন।
          </div>
        )}

        {phase === "done-already" && (
          <div className="bn-text mt-6 rounded-[1.75rem] border border-white/50 bg-white/80 p-5 text-center font-semibold shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]">
            সেটআপ আগেই হয়ে গেছে।{" "}
            <Link
              href="/login"
              className="text-emerald-700 underline underline-offset-4 dark:text-emerald-300"
            >
              লগইন পেজে যান
            </Link>
          </div>
        )}

        {phase === "done" && (
          <div className="bn-text mt-6 rounded-[1.75rem] border border-white/50 bg-white/80 p-5 text-center font-semibold shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]">
            <p className="flex items-center justify-center gap-2">
              <StethoscopeIcon className="h-5 w-5" />
              Super Admin অ্যাকাউন্ট তৈরি হয়েছে!
            </p>
            <Link
              href="/login"
              className="shadow-glow font-display mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-lg font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
            >
              এখন লগইন করুন
            </Link>
          </div>
        )}

        {phase === "form" && (
          <form
            onSubmit={submit}
            className="relative mt-6 space-y-3 overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-5 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]"
          >
            <div>
              <label
                htmlFor="setup-name"
                className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
              >
                <UserPlusIcon className="h-[1.05rem] w-[1.05rem]" />
                আপনার নাম
              </label>
              <input
                id="setup-name"
                className={inputCls}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>
            <div>
              <label
                htmlFor="setup-email"
                className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
              >
                <SlidersIcon className="h-[1.05rem] w-[1.05rem]" />
                ইমেইল (লগইনের জন্য)
              </label>
              <input
                id="setup-email"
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
                htmlFor="setup-password"
                className="mb-1 flex items-center gap-1.5 text-sm font-semibold"
              >
                <LogoutIcon className="h-[1.05rem] w-[1.05rem]" />
                পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
              </label>
              <input
                id="setup-password"
                type="password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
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
              className="shadow-glow-gold font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-bold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105 disabled:opacity-40"
            >
              <UserPlusIcon className="h-5 w-5" />
              {busy ? "তৈরি হচ্ছে…" : "Super Admin অ্যাকাউন্ট তৈরি করুন"}
            </motion.button>
          </form>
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
