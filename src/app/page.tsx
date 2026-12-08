"use client";

import Link from "next/link";
import useSWR from "swr";
import { motion } from "framer-motion";
import type { QueueState } from "@/lib/queue";
import { fetcher } from "@/lib/client";
import { bn } from "@/lib/format";
import { DoctorProfileCard, LiveDot } from "@/components/QueueBits";
import {
  AnimatedIcon,
  BellIcon,
  BoltIcon,
  ClipboardIcon,
  HeartPulseIcon,
  IconBadge,
  SparkleIcon,
  StethoscopeIcon,
} from "@/components/icons";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.11 } },
};
const item = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 120, damping: 17 },
  },
};

export default function HomePage() {
  // Show the doctor's profile here too when the chamber has set one up.
  const { data } = useSWR<QueueState>("/api/state", fetcher, {
    refreshInterval: 30000,
  });

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-14 pt-10 sm:max-w-xl">
      <motion.div variants={container} initial="hidden" animate="show">
        {/* ── Hero ─────────────────────────────────── */}
        <motion.div variants={item} className="flex flex-col items-center text-center">
          <div className="relative">
            <div
              className="halo-breathe pointer-events-none absolute inset-0 -m-5 rounded-full bg-emerald-400/25 blur-2xl"
              aria-hidden
            />
            <motion.div
              whileHover={{ rotate: -5, scale: 1.05 }}
              className="shadow-glow relative flex h-24 w-24 items-center justify-center rounded-[1.7rem] bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 ring-1 ring-white/40"
            >
              <span className="icon-float inline-flex">
                <StethoscopeIcon className="h-12 w-12" />
              </span>
              <span className="absolute -right-2.5 -top-2.5">
                <AnimatedIcon delay={0.4}>
                  <SparkleIcon className="h-7 w-7" />
                </AnimatedIcon>
              </span>
            </motion.div>
          </div>
          <h1 className="font-display mt-6 text-[2.6rem] font-extrabold leading-[1.08] sm:text-6xl">
            Chamber Serial{" "}
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-gold-500 bg-clip-text text-transparent drop-shadow-sm">
              Lite
            </span>
          </h1>
          <p className="bn-text mt-3 max-w-sm text-emerald-900/70 dark:text-emerald-100/70">
            ডাক্তারের চেম্বারের লাইভ সিরিয়াল — রোগী বাড়ি বসেই দেখুন এখন কত
            নম্বর চলছে, আপনার পালা আসতে আর কতক্ষণ।
          </p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-sm font-semibold text-emerald-800 shadow-card ring-1 ring-white/60 backdrop-blur dark:bg-white/10 dark:text-emerald-100 dark:ring-white/15">
            <LiveDot /> এখন লাইভ
          </span>

          {/* Decorative serial medallions — the product in one glance */}
          <div className="mt-6 flex items-end gap-2.5" aria-hidden>
            {[
              { n: 1, cls: "from-coral-400 to-coral-600 shadow-glow-coral text-white", size: "h-14 w-14 text-2xl" },
              { n: 2, cls: "from-emerald-400 to-teal-600 shadow-glow text-white", size: "h-12 w-12 text-xl" },
              { n: 3, cls: "from-gold-300 to-gold-500 shadow-glow-gold text-amber-950", size: "h-12 w-12 text-xl" },
              { n: 4, cls: "from-emerald-400 to-teal-600 shadow-glow text-white", size: "h-12 w-12 text-xl" },
            ].map((m, i) => (
              <motion.span
                key={m.n}
                initial={{ opacity: 0, y: 18, scale: 0.7 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.35 + i * 0.1, type: "spring", stiffness: 240, damping: 15 }}
                className={`font-num shadow-badge flex items-center justify-center rounded-2xl bg-gradient-to-br font-extrabold ring-1 ring-white/40 ${m.cls} ${m.size}`}
              >
                {bn(m.n)}
              </motion.span>
            ))}
          </div>
        </motion.div>

        {/* ── Entry cards ──────────────────────────── */}
        <motion.div variants={item} className="mt-9 grid gap-3">
          <Link href="/patient" className="group block">
            <motion.div
              whileTap={{ scale: 0.98 }}
              whileHover={{ scale: 1.012 }}
              className="shadow-glow relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-700 p-5 text-white ring-1 ring-white/30 transition group-hover:brightness-110"
            >
              <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
              <div className="relative flex items-center gap-4">
                <IconBadge tone="white" size="lg" float>
                  <HeartPulseIcon className="h-8 w-8" />
                </IconBadge>
                <div className="min-w-0">
                  <p className="font-display text-2xl font-extrabold">
                    আমি রোগী
                  </p>
                  <p className="bn-text mt-0.5 text-emerald-50/90">
                    লাইভ সিরিয়াল দেখুন — এখন কত চলছে, আপনার আগে কতজন।
                  </p>
                </div>
                <span className="font-num ml-auto shrink-0 text-2xl opacity-70 transition group-hover:translate-x-1 group-hover:opacity-100">
                  →
                </span>
              </div>
            </motion.div>
          </Link>
          <Link href="/dashboard" className="group block">
            <motion.div
              whileTap={{ scale: 0.98 }}
              whileHover={{ scale: 1.012 }}
              className="relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-5 shadow-lift backdrop-blur-xl transition group-hover:border-gold-400/60 dark:border-white/10 dark:bg-white/[0.07]"
            >
              <div className="relative flex items-center gap-4">
                <IconBadge tone="gold" size="lg" float>
                  <ClipboardIcon className="h-8 w-8" />
                </IconBadge>
                <div className="min-w-0">
                  <p className="font-display text-2xl font-extrabold">
                    আমি সহকারী
                  </p>
                  <p className="bn-text mt-0.5 text-emerald-900/60 dark:text-emerald-100/60">
                    সিরিয়াল দিন, পরের জনকে ডাকুন, দেরির ঘোষণা পাঠান।
                  </p>
                </div>
                <span className="font-num ml-auto shrink-0 text-2xl text-emerald-600 opacity-60 transition group-hover:translate-x-1 group-hover:opacity-100 dark:text-emerald-300">
                  →
                </span>
              </div>
            </motion.div>
          </Link>
        </motion.div>

        {/* ── Doctor profile (when configured) ─────── */}
        {data && (
          <motion.div variants={item} className="mt-4">
            <DoctorProfileCard settings={data.settings} compact />
          </motion.div>
        )}

        {/* ── Feature cards ────────────────────────── */}
        <motion.div variants={item} className="mt-4 grid grid-cols-3 gap-2.5">
          <FeatureCard
            icon={<BoltIcon className="h-6 w-6" />}
            tone="gold"
            text="প্রতি ৪ সেকেন্ডে লাইভ আপডেট"
            delay={0}
          />
          <FeatureCard
            icon={<BellIcon className="h-6 w-6" />}
            tone="coral"
            text="ডাক্তার দেরি করলে ঘোষণা"
            delay={0.08}
          />
          <FeatureCard
            icon={<SparkleIcon className="h-6 w-6" />}
            tone="emerald"
            text="পরিষ্কার বড় বাংলা নম্বর"
            delay={0.16}
          />
        </motion.div>
      </motion.div>
    </main>
  );
}

function FeatureCard({
  icon,
  tone,
  text,
  delay,
}: {
  icon: React.ReactNode;
  tone: "gold" | "coral" | "emerald";
  text: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 + delay, type: "spring", stiffness: 180, damping: 17 }}
      className="flex flex-col items-center gap-2 rounded-3xl border border-white/50 bg-white/70 px-2.5 py-4 text-center shadow-card backdrop-blur dark:border-white/10 dark:bg-white/[0.06]"
    >
      <IconBadge tone={tone} size="sm" float>
        {icon}
      </IconBadge>
      <p className="bn-text text-[0.8rem] font-semibold leading-snug text-emerald-950 dark:text-emerald-50">
        {text}
      </p>
    </motion.div>
  );
}
