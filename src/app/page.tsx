"use client";

import Link from "next/link";
import useSWR from "swr";
import { motion } from "framer-motion";
import type { QueueState } from "@/lib/queue";
import { fetcher } from "@/lib/client";
import { bn } from "@/lib/format";
import { DoctorProfileCard, LiveDot, NoticeBanner } from "@/components/QueueBits";
import {
  AnimatedIcon,
  AwardIcon,
  ClipboardIcon,
  HeartPulseIcon,
  IconBadge,
  PinIcon,
  QrIcon,
  SearchIcon,
  SparkleIcon,
  StethoscopeIcon,
  UsersIcon,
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

const cardCls =
  "relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]";

export default function HomePage() {
  // One chamber's public face — everything below is driven by the real
  // settings + live queue state; nothing here is invented content.
  const { data } = useSWR<QueueState>("/api/state", fetcher, {
    refreshInterval: 5000,
  });

  const settings = data?.settings;
  const infoRows = settings
    ? [
        settings.chamberAddress
          ? {
              icon: <PinIcon className="h-5 w-5" />,
              label: "ঠিকানা",
              value: settings.chamberAddress,
            }
          : null,
        settings.doctorExperience
          ? {
              icon: <AwardIcon className="h-5 w-5" />,
              label: "অভিজ্ঞতা",
              value: settings.doctorExperience,
            }
          : null,
      ].filter((r): r is NonNullable<typeof r> => r !== null)
    : [];

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-10 pt-10 sm:max-w-xl">
      <motion.div variants={container} initial="hidden" animate="show">
        {/* ── Hero: this chamber's identity ──────────── */}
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
          <h1 className="font-display mt-6 text-[2.5rem] font-extrabold leading-[1.12] sm:text-5xl">
            {settings ? (
              settings.chamberName
            ) : (
              <>
                Chamber Serial{" "}
                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-gold-500 bg-clip-text text-transparent drop-shadow-sm">
                  Lite
                </span>
              </>
            )}
          </h1>
          {settings && (
            <p className="bn-text mt-2 text-lg font-semibold text-emerald-800 dark:text-emerald-200">
              {settings.doctorName}
              {settings.doctorDegrees && (
                <span className="font-medium text-emerald-900/60 dark:text-emerald-100/60">
                  {" "}
                  • {settings.doctorDegrees}
                </span>
              )}
            </p>
          )}
          <p className="bn-text mt-2.5 max-w-sm text-emerald-900/70 dark:text-emerald-100/70">
            লাইভ সিরিয়াল — বাড়ি বসেই দেখুন এখন কত নম্বর চলছে, আপনার পালা
            আসতে আর কতক্ষণ।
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

        {/* ── Doctor profile ─────────────────────────── */}
        {data && (
          <motion.div variants={item} className="mt-7">
            <DoctorProfileCard settings={data.settings} />
          </motion.div>
        )}

        {/* ── Live status strip ──────────────────────── */}
        <motion.div variants={item} className="mt-4">
          {data ? (
            <section className="shadow-panel relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-emerald-500 via-emerald-700 to-teal-950 p-5 text-white ring-1 ring-white/25">
              <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
              <div
                className="animate-drift pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-gold-400/30 blur-2xl"
                aria-hidden
              />
              <div className="relative flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium text-emerald-100">
                    <LiveDot />
                    {data.ended ? "আজকের চেম্বার শেষ" : "এখন চলছে"}
                  </p>
                  <p className="font-num scoreboard-num mt-0.5 text-6xl font-extrabold leading-none">
                    {data.nowServing ? bn(data.nowServing.serial) : "—"}
                  </p>
                  <p className="bn-text mt-1.5 truncate text-emerald-100">
                    {data.nowServing
                      ? `${data.nowServing.name} এখন ভিতরে আছেন`
                      : data.ended
                        ? "আগামীকাল আবার দেখা হবে"
                        : "এখনো কাউকে ডাকা হয়নি"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1 rounded-2xl bg-white/10 px-3.5 py-3 ring-1 ring-white/20 backdrop-blur">
                  <UsersIcon className="h-6 w-6" />
                  <span className="font-num text-2xl font-extrabold leading-none">
                    {bn(data.waiting.length)}
                  </span>
                  <span className="text-xs font-medium text-emerald-100">
                    জন অপেক্ষায়
                  </span>
                </div>
              </div>
              <Link href="/patient" className="group relative mt-4 block">
                <motion.span
                  whileTap={{ scale: 0.98 }}
                  className="shadow-glow-gold font-display flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition group-hover:brightness-105"
                >
                  <HeartPulseIcon className="h-6 w-6" />
                  লাইভ সিরিয়াল দেখুন
                  <span className="font-num transition group-hover:translate-x-1">→</span>
                </motion.span>
              </Link>
            </section>
          ) : (
            <div className="shimmer relative h-44 overflow-hidden rounded-[1.75rem] bg-emerald-600/20 dark:bg-white/[0.07]" />
          )}
        </motion.div>

        {data?.notice && (
          <motion.div variants={item} className="mt-4">
            <NoticeBanner notice={data.notice} />
          </motion.div>
        )}

        {/* ── How it works (রোগীদের জন্য) ────────────── */}
        <motion.section variants={item} className="mt-6">
          <h2 className="font-display flex items-center gap-2.5 text-xl font-extrabold">
            <IconBadge tone="gold" size="sm">
              <SparkleIcon className="h-5 w-5" />
            </IconBadge>
            রোগীদের জন্য — কিভাবে কাজ করে
          </h2>
          <div className="mt-3 grid gap-2.5">
            <StepCard
              n={1}
              icon={<ClipboardIcon className="h-6 w-6" />}
              tone="emerald"
              title="রিসেপশন থেকে সিরিয়াল নিন"
              text="চেম্বারে এসে নাম লিখিয়ে আপনার সিরিয়াল নম্বরটি নিন।"
            />
            <StepCard
              n={2}
              icon={<QrIcon className="h-6 w-6" />}
              tone="gold"
              title="QR স্ক্যান করুন"
              text="রিসেপশনের পোস্টারের QR কোড স্ক্যান করুন — অথবা এই পেজটিই খুলে রাখুন।"
            />
            <StepCard
              n={3}
              icon={<SearchIcon className="h-6 w-6" />}
              tone="coral"
              title="নিজের অবস্থান দেখুন"
              text="নিজের নাম বা সিরিয়াল লিখলেই দেখবেন আপনার আগে আর কতজন আছেন।"
            />
          </div>
        </motion.section>

        {/* ── Chamber info (only fields actually set) ── */}
        {infoRows.length > 0 && (
          <motion.section variants={item} className={`${cardCls} mt-4 p-5`}>
            <h2 className="font-display flex items-center gap-2.5 text-xl font-extrabold">
              <IconBadge tone="emerald" size="sm">
                <PinIcon className="h-5 w-5" />
              </IconBadge>
              চেম্বারের তথ্য
            </h2>
            <ul className="mt-3 space-y-2.5">
              {infoRows.map((row) => (
                <li key={row.label} className="flex items-start gap-3">
                  <span className="mt-0.5 text-emerald-600 dark:text-emerald-300">
                    {row.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-emerald-900/50 dark:text-emerald-100/50">
                      {row.label}
                    </span>
                    <span className="bn-text block font-semibold leading-snug">
                      {row.value}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </motion.section>
        )}

        {/* ── Entry cards ────────────────────────────── */}
        <motion.div variants={item} className="mt-6 grid gap-3">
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
                    স্টাফ লগইন করে সিরিয়াল দিন, পরের জনকে ডাকুন, ঘোষণা
                    পাঠান।
                  </p>
                </div>
                <span className="font-num ml-auto shrink-0 text-2xl text-emerald-600 opacity-60 transition group-hover:translate-x-1 group-hover:opacity-100 dark:text-emerald-300">
                  →
                </span>
              </div>
            </motion.div>
          </Link>
        </motion.div>

        {/* ── Footer ─────────────────────────────────── */}
        <motion.footer
          variants={item}
          className="mt-10 border-t border-emerald-900/10 pt-4 text-center dark:border-white/10"
        >
          <p className="font-display font-bold">
            {settings?.chamberName ?? "Chamber Serial Lite"}
          </p>
          <p className="mt-0.5 text-xs font-medium text-emerald-900/50 dark:text-emerald-100/50">
            Powered by Chamber Serial Lite
          </p>
        </motion.footer>
      </motion.div>
    </main>
  );
}

function StepCard({
  n,
  icon,
  tone,
  title,
  text,
}: {
  n: number;
  icon: React.ReactNode;
  tone: "gold" | "coral" | "emerald";
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-3xl border border-white/50 bg-white/70 px-4 py-3.5 shadow-card backdrop-blur dark:border-white/10 dark:bg-white/[0.06]">
      <span className="font-num shadow-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-lg font-extrabold text-white ring-1 ring-white/40">
        {bn(n)}
      </span>
      <IconBadge tone={tone} size="md" float>
        {icon}
      </IconBadge>
      <span className="min-w-0">
        <span className="font-display block font-extrabold leading-snug">
          {title}
        </span>
        <span className="bn-text block text-sm leading-snug text-emerald-900/65 dark:text-emerald-100/65">
          {text}
        </span>
      </span>
    </div>
  );
}
