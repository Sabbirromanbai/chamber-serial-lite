"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LiveDot } from "@/components/QueueBits";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 120, damping: 18 },
  },
};

export default function HomePage() {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-14 pt-10 sm:max-w-xl">
      {/* decorative gradient blobs */}
      <div className="animate-drift pointer-events-none absolute -left-20 top-10 -z-10 h-64 w-64 rounded-full bg-emerald-400/25 blur-3xl" />
      <div className="animate-drift pointer-events-none absolute -right-16 top-64 -z-10 h-56 w-56 rounded-full bg-gold-400/25 blur-3xl [animation-delay:2s]" />

      <motion.div variants={container} initial="hidden" animate="show">
        <motion.div variants={item} className="flex flex-col items-center text-center">
          <motion.div
            whileHover={{ rotate: -6, scale: 1.05 }}
            className="flex h-20 w-20 items-center justify-center rounded-[1.4rem] bg-gradient-to-br from-emerald-500 to-teal-700 text-4xl shadow-glow"
          >
            🩺
          </motion.div>
          <h1 className="font-display mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
            Chamber Serial{" "}
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-gold-500 bg-clip-text text-transparent">
              Lite
            </span>
          </h1>
          <p className="bn-text mt-3 max-w-sm text-emerald-900/70 dark:text-emerald-100/70">
            ডাক্তারের চেম্বারের লাইভ সিরিয়াল — রোগী বাড়ি বসেই দেখুন এখন কত
            নম্বর চলছে, আপনার পালা আসতে আর কতক্ষণ।
          </p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-sm font-semibold text-emerald-800 shadow-card dark:bg-white/10 dark:text-emerald-100">
            <LiveDot /> এখন লাইভ
          </span>
        </motion.div>

        <motion.div variants={item} className="mt-10 grid gap-3">
          <Link href="/patient" className="group">
            <motion.div
              whileTap={{ scale: 0.98 }}
              className="rounded-3xl bg-gradient-to-r from-emerald-500 to-teal-600 p-5 text-white shadow-glow transition group-hover:brightness-110"
            >
              <p className="font-display text-2xl font-extrabold">
                🙋 আমি রোগী
              </p>
              <p className="bn-text mt-1 text-emerald-50/90">
                লাইভ সিরিয়াল দেখুন — এখন কত চলছে, আপনার আগে কতজন।
              </p>
            </motion.div>
          </Link>
          <Link href="/dashboard" className="group">
            <motion.div
              whileTap={{ scale: 0.98 }}
              className="rounded-3xl border border-emerald-900/5 bg-white/90 p-5 shadow-card backdrop-blur transition group-hover:border-gold-400/60 dark:border-white/10 dark:bg-white/5"
            >
              <p className="font-display text-2xl font-extrabold">
                🗂️ আমি সহকারী
              </p>
              <p className="bn-text mt-1 text-emerald-900/60 dark:text-emerald-100/60">
                সিরিয়াল দিন, পরের জনকে ডাকুন, দেরির ঘোষণা পাঠান।
              </p>
            </motion.div>
          </Link>
        </motion.div>

        <motion.div
          variants={item}
          className="mt-8 flex flex-wrap justify-center gap-2 text-sm font-medium"
        >
          {["⚡ প্রতি ৪ সেকেন্ডে লাইভ আপডেট", "📢 দেরির ঘোষণা", "🔢 পরিষ্কার বাংলা নম্বর"].map(
            (chip) => (
              <span
                key={chip}
                className="rounded-full bg-white/70 px-3 py-1.5 shadow-card dark:bg-white/10"
              >
                {chip}
              </span>
            ),
          )}
        </motion.div>
      </motion.div>
    </main>
  );
}
