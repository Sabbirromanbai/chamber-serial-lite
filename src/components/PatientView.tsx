"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import type { QueueState } from "@/lib/queue";
import { fetcher } from "@/lib/client";
import { bn, dhakaTodayPretty } from "@/lib/format";
import { GiantSerial, LiveDot, NoticeBanner, WaitingRow } from "./QueueBits";

const STORAGE_KEY = "csl-own-serial";

/** Let patients type Bengali digits too: ১২ -> "12" */
function normalizeDigits(value: string): string {
  const map: Record<string, string> = {
    "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
    "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
  };
  return value.replace(/[০-৯]/g, (d) => map[d] ?? d);
}

export default function PatientView() {
  const [ownSerial, setOwnSerial] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [loaded, setLoaded] = useState(false);

  // Remember the patient's serial on this device.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const n = Number(saved);
      if (Number.isInteger(n) && n > 0) setOwnSerial(n);
    }
    setLoaded(true);
  }, []);

  const { data, error } = useSWR<QueueState>(
    loaded
      ? ownSerial
        ? `/api/state?serial=${ownSerial}`
        : "/api/state"
      : null,
    fetcher,
    { refreshInterval: 4000 },
  );

  function saveSerial(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(normalizeDigits(input));
    if (Number.isInteger(n) && n > 0) {
      setOwnSerial(n);
      window.localStorage.setItem(STORAGE_KEY, String(n));
    }
  }

  function clearSerial() {
    setOwnSerial(null);
    setInput("");
    window.localStorage.removeItem(STORAGE_KEY);
  }

  if (error && !data) {
    return (
      <p className="bn-text mx-auto max-w-md px-4 py-16 text-center text-lg font-semibold">
        তথ্য লোড করা যায়নি। একটু পরে আবার দেখুন।
      </p>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-md animate-pulse px-4 py-10">
        <div className="h-72 rounded-[2rem] bg-emerald-200/60 dark:bg-white/10" />
        <div className="mt-4 h-40 rounded-3xl bg-emerald-200/40 dark:bg-white/5" />
      </div>
    );
  }

  const own = data.own;
  const nextThree = data.waiting.slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-md px-3 pb-16 sm:px-4">
      {/* ── Hero: now serving ─────────────────────────── */}
      <header className="relative mt-3 overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 px-5 pb-7 pt-5 text-center text-white shadow-glow">
        <div className="animate-drift pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full bg-gold-400/30 blur-2xl" />
        <div className="animate-drift pointer-events-none absolute -bottom-24 right-0 h-48 w-48 rounded-full bg-coral-500/25 blur-2xl [animation-delay:2s]" />
        <div className="relative">
          <p className="font-display text-lg font-bold">{data.settings.chamberName}</p>
          <p className="bn-text text-sm text-emerald-100">
            {data.settings.doctorName}
          </p>
          <div className="mt-2 flex items-center justify-center gap-2 text-xs font-medium text-emerald-100">
            <LiveDot />
            <span>লাইভ আপডেট • {dhakaTodayPretty()}</span>
          </div>
          <div className="mt-3">
            <GiantSerial serial={data.nowServing?.serial ?? null} />
          </div>
          {data.nowServing && (
            <p className="bn-text mt-1 font-medium text-emerald-100">
              {data.nowServing.name} এখন ভিতরে আছেন
            </p>
          )}
          {nextThree.length > 0 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <span className="text-xs font-medium text-emerald-100">এরপর:</span>
              {nextThree.map((p) => (
                <span
                  key={p.id}
                  className="font-num rounded-full bg-white/15 px-3 py-0.5 text-base font-bold backdrop-blur"
                >
                  {bn(p.serial)}
                </span>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mt-4 space-y-4">
        <NoticeBanner notice={data.notice} />

        {data.isPaused && (
          <p className="bn-text rounded-2xl bg-gold-400/20 px-4 py-3 text-center font-semibold text-amber-800 dark:text-gold-300" role="status">
            ⏸️ চেম্বার এখন বিরতিতে আছে। বিরতি শেষ হলে সিরিয়াল আবার চলবে।
          </p>
        )}
        {data.ended && (
          <p className="bn-text rounded-2xl bg-coral-500/15 px-4 py-3 text-center font-semibold text-coral-600 dark:text-coral-400" role="status">
            🏁 আজকের চেম্বার শেষ হয়ে গেছে। আগামীকাল আবার দেখা হবে।
          </p>
        )}

        {/* ── Own serial card / form ──────────────────── */}
        {ownSerial === null ? (
          <section className="rounded-3xl border border-emerald-900/5 bg-white/90 p-5 shadow-card dark:border-white/10 dark:bg-white/5">
            <h2 className="font-display text-lg font-bold">
              আপনার সিরিয়াল কত নম্বর?
            </h2>
            <p className="bn-text mt-1 text-sm text-emerald-900/60 dark:text-emerald-100/60">
              নম্বরটি লিখলেই দেখতে পাবেন আপনার আগে আর কতজন আছে।
            </p>
            <form onSubmit={saveSerial} className="mt-3 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                inputMode="numeric"
                placeholder="যেমন: ১২"
                className="font-num min-w-0 flex-1 rounded-xl border border-emerald-900/10 bg-white px-4 py-3 text-center text-xl font-bold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/15 dark:bg-white/10"
                aria-label="আপনার সিরিয়াল নম্বর"
              />
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 font-display font-bold text-white shadow-glow"
              >
                দেখুন
              </motion.button>
            </form>
          </section>
        ) : (
          <section className="rounded-3xl border border-gold-400/50 bg-gradient-to-br from-gold-400/20 via-white to-white p-5 shadow-card dark:border-gold-400/30 dark:from-gold-400/10 dark:via-white/5 dark:to-white/5">
            {own === null ? (
              <p className="bn-text font-medium">
                সিরিয়াল <span className="font-num font-bold">{bn(ownSerial)}</span>{" "}
                আজকের তালিকায় পাওয়া যায়নি। নম্বরটি ঠিক আছে তো?
              </p>
            ) : own.status === "IN_ROOM" ? (
              <motion.p
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bn-text text-center text-xl font-bold text-emerald-700 dark:text-emerald-300"
              >
                🎉 আপনার পালা এসেছে! এখনই ভিতরে যান।
              </motion.p>
            ) : own.status === "WAITING" ? (
              <div className="text-center">
                <p className="bn-text font-medium">
                  আপনার সিরিয়াল{" "}
                  <span className="font-num text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    {bn(own.serial)}
                  </span>
                </p>
                <p className="bn-text mt-1 text-lg">
                  আপনার আগে আর{" "}
                  <span className="font-num font-extrabold">
                    {bn((own.position ?? 1) - 1 + (data.nowServing ? 1 : 0))}
                  </span>{" "}
                  জন আছেন
                </p>
                <p className="bn-text mt-0.5 text-emerald-900/70 dark:text-emerald-100/70">
                  আনুমানিক অপেক্ষা:{" "}
                  <span className="font-num text-xl font-bold text-coral-500">
                    ~{bn(own.estimatedWaitMinutes ?? 0)} মিনিট
                  </span>
                </p>
              </div>
            ) : own.status === "DONE" ? (
              <p className="bn-text text-center font-semibold">
                ✅ আপনার ডাক্তার দেখানো হয়ে গেছে। সুস্থ থাকুন!
              </p>
            ) : (
              <p className="bn-text text-center font-semibold">
                আপনার সিরিয়ালটি &quot;আসেননি&quot; হিসেবে চিহ্নিত হয়েছে।
                প্রয়োজনে চেম্বারে যোগাযোগ করুন।
              </p>
            )}
            <button
              onClick={clearSerial}
              className="mt-3 w-full rounded-xl border border-emerald-600/30 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300"
            >
              অন্য সিরিয়াল দেখুন
            </button>
          </section>
        )}

        {/* ── Waiting list ────────────────────────────── */}
        <section className="rounded-3xl border border-emerald-900/5 bg-white/90 p-4 shadow-card dark:border-white/10 dark:bg-white/5 sm:p-5">
          <h2 className="font-display text-lg font-bold">
            অপেক্ষার তালিকা{" "}
            <span className="font-num text-emerald-600">
              ({bn(data.waiting.length)})
            </span>
          </h2>
          {data.waiting.length === 0 ? (
            <p className="bn-text mt-2 text-emerald-900/60 dark:text-emerald-100/60">
              এখন কেউ অপেক্ষায় নেই।
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              <AnimatePresence initial={false}>
                {data.waiting.map((p) => (
                  <WaitingRow
                    key={p.id}
                    patient={p}
                    highlight={ownSerial !== null && p.serial === ownSerial}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )}
          <p className="bn-text mt-4 text-center text-xs text-emerald-900/50 dark:text-emerald-100/50">
            এই পেজটি প্রতি কয়েক সেকেন্ডে নিজে নিজেই আপডেট হয় — রিলোড করতে হবে না।
          </p>
        </section>
      </div>
    </div>
  );
}
