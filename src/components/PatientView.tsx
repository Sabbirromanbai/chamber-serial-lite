"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import type { PatientDTO, QueueState } from "@/lib/queue";
import { fetcher, stateSwrConfig, type ApiError } from "@/lib/client";
import { bn, dhakaTodayPretty } from "@/lib/format";
import { findNameMatches, maskPhone, parseSerialQuery } from "@/lib/search";
import {
  DoctorProfileCard,
  EmptyState,
  GiantSerial,
  LiveDot,
  NoticeBanner,
  WaitingRow,
} from "./QueueBits";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  FlagIcon,
  HeartPulseIcon,
  HourglassIcon,
  IconBadge,
  ListIcon,
  PauseIcon,
  PhoneIcon,
  SearchIcon,
  SparkleIcon,
  UsersIcon,
  XIcon,
} from "./icons";

const STORAGE_KEY = "csl-own-serial";

const cardCls =
  "relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]";

interface OwnSelection {
  doctorId: string;
  serial: number;
}

/**
 * Shown instead of the live queue when the chamber's subscription
 * has run out (the state API stops serving the queue then). Polite
 * and short — the patient just needs to contact the chamber directly.
 */
function ServiceOffNotice({ chamberName }: { chamberName?: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <IconBadge tone="coral" size="lg">
        <PauseIcon className="h-8 w-8" />
      </IconBadge>
      <h1 className="font-display mt-4 text-xl font-bold">
        সেবাটি সাময়িকভাবে বন্ধ আছে
      </h1>
      <p className="bn-text mt-2 leading-relaxed text-emerald-900/70 dark:text-emerald-100/70">
        দুঃখিত{chamberName ? ` — ${chamberName}-এর` : " — এই চেম্বারের"}{" "}
        অনলাইন সিরিয়াল সেবাটি এখন বন্ধ আছে। সিরিয়ালের জন্য অনুগ্রহ করে
        চেম্বারে সরাসরি যোগাযোগ করুন।
      </p>
    </div>
  );
}

export default function PatientView() {
  const [ownSel, setOwnSel] = useState<OwnSelection | null>(null);
  // A per-chamber QR/link (?chamber=<id>) scopes this page to that
  // chamber's queue (F1); without it the page is the default
  // chamber's, exactly as before.
  const [chamberId, setChamberId] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loaded, setLoaded] = useState(false);
  // Name-search results: null = no search yet, [] = no match,
  // 2+ = the visitor must pick which entry is hers.
  const [matches, setMatches] = useState<PatientDTO[] | null>(null);
  const [searchedName, setSearchedName] = useState("");

  // Remember the patient's doctor + serial on this device. A ?doctor=
  // link (e.g. from the homepage) preselects that doctor.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("doctor");
    if (fromUrl) setDoctorId(fromUrl);
    const chamberFromUrl = params.get("chamber");
    if (chamberFromUrl) setChamberId(chamberFromUrl);
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Partial<OwnSelection>;
        if (
          typeof parsed.doctorId === "string" &&
          typeof parsed.serial === "number" &&
          Number.isInteger(parsed.serial) &&
          parsed.serial > 0
        ) {
          setOwnSel({ doctorId: parsed.doctorId, serial: parsed.serial });
          setDoctorId(parsed.doctorId);
        }
      } catch {
        // Older builds stored a bare serial number — ignore it.
      }
    }
    setLoaded(true);
  }, []);

  const chamberQuery = chamberId
    ? `chamber=${encodeURIComponent(chamberId)}`
    : null;
  const { data, error } = useSWR<QueueState>(
    loaded
      ? ownSel
        ? `/api/state?doctor=${ownSel.doctorId}&serial=${ownSel.serial}${chamberQuery ? `&${chamberQuery}` : ""}`
        : chamberQuery
          ? `/api/state?${chamberQuery}`
          : "/api/state"
      : null,
    fetcher,
    { refreshInterval: 4000, ...stateSwrConfig },
  );

  // The doctor whose queue is on screen (chosen, remembered, or first).
  const doctor =
    data?.doctors.find((d) => d.id === (ownSel?.doctorId ?? doctorId)) ??
    data?.doctors[0] ??
    null;
  const ownSerial =
    ownSel && doctor && ownSel.doctorId === doctor.id ? ownSel.serial : null;

  function chooseSerial(n: number) {
    if (!doctor) return;
    const sel = { doctorId: doctor.id, serial: n };
    setOwnSel(sel);
    setMatches(null);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sel));
  }

  function selectDoctor(id: string) {
    setDoctorId(id);
    setMatches(null);
    setInput("");
    if (ownSel && ownSel.doctorId !== id) {
      setOwnSel(null);
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }

  /**
   * One friendly lookup box: a bare number (Bengali digits OK) is a serial
   * lookup, exactly as before. Anything else is a name search over today's
   * waiting list + the patient in the room — one match opens it directly,
   * several matches ask the visitor to pick hers (phone tail tells them
   * apart), and no match shows a kind "ask reception" message.
   */
  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !doctor) return;
    const serial = parseSerialQuery(input);
    if (serial !== null) {
      chooseSerial(serial);
      return;
    }
    const candidates = [
      ...(doctor.nowServing ? [doctor.nowServing] : []),
      ...doctor.waiting,
    ];
    const found = findNameMatches(candidates, input);
    if (found.length === 1) {
      chooseSerial(found[0].serial);
      return;
    }
    setSearchedName(input.trim());
    setMatches(found);
  }

  function clearSerial() {
    setOwnSel(null);
    setInput("");
    setMatches(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }

  if (error && !data) {
    // A signed-in account of an expired chamber gets the 403 block
    // from /api/state — show the same polite notice, not an error.
    if ((error as ApiError).code === "SUBSCRIPTION_EXPIRED") {
      return <ServiceOffNotice />;
    }
    // Any other failure (usually the database still waking up) is
    // NOT a dead end: SWR retries on its own (stateSwrConfig) and the
    // 4-second poll keeps going, so stay on a "connecting" state —
    // never a stuck error screen a patient wouldn't know to refresh.
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="flex flex-col items-center text-center">
          <LiveDot />
          <p className="bn-text mt-3 text-lg font-semibold">
            লাইভ সিরিয়াল লোড হচ্ছে…
          </p>
          <p className="bn-text mt-1 text-sm text-emerald-900/60 dark:text-emerald-100/60">
            সার্ভারের সাথে সংযোগ হচ্ছে — একটু অপেক্ষা করুন, নিজে
            থেকেই চলে আসবে।
          </p>
        </div>
        <div className="shimmer relative mt-6 h-56 overflow-hidden rounded-[2rem] bg-emerald-600/25 dark:bg-white/10" />
        <div className="shimmer relative mt-4 h-72 overflow-hidden rounded-[2rem] bg-emerald-600/20 dark:bg-white/[0.07]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="shimmer relative h-56 overflow-hidden rounded-[2rem] bg-emerald-600/25 dark:bg-white/10" />
        <div className="shimmer relative mt-4 h-72 overflow-hidden rounded-[2rem] bg-emerald-600/20 dark:bg-white/[0.07]" />
        <div className="shimmer relative mt-4 h-40 overflow-hidden rounded-[1.75rem] bg-emerald-600/15 dark:bg-white/5" />
      </div>
    );
  }

  // Subscription expired — the queue is not served at all; show the
  // polite notice instead of an empty queue.
  if (data.subscription.expired) {
    return <ServiceOffNotice chamberName={data.settings.chamberName} />;
  }

  const own = data.own;
  if (!doctor) return null;
  const nextThree = doctor.waiting.slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-md px-3 pb-16 sm:px-4">
      {/* ── Doctor chooser (only when the chamber has 2+) ── */}
      {data.doctors.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="ডাক্তার বেছে নিন">
          {data.doctors.map((d) => (
            <button
              key={d.id}
              role="tab"
              aria-selected={d.id === doctor.id}
              onClick={() => selectDoctor(d.id)}
              className={`font-display rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${
                d.id === doctor.id
                  ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-glow ring-white/30"
                  : "bg-white/70 text-emerald-800 ring-emerald-900/10 backdrop-blur hover:bg-white dark:bg-white/10 dark:text-emerald-100 dark:ring-white/15"
              }`}
            >
              {d.name}
              {d.specialty && (
                <span className="bn-text ml-1.5 text-xs font-semibold opacity-80">
                  • {d.specialty}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* ── Doctor profile ──────────────────────────── */}
      <div className="mt-3">
        <DoctorProfileCard
          doctor={doctor}
          chamberAddress={data.settings.chamberAddress}
        />
      </div>

      {/* ── Hero: now serving ─────────────────────────── */}
      <motion.header
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 17, delay: 0.08 }}
        className="shadow-panel relative mt-4 overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-emerald-500 via-emerald-700 to-teal-950 px-5 pb-7 pt-5 text-center text-white ring-1 ring-white/25"
      >
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="animate-drift pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full bg-gold-400/30 blur-2xl" aria-hidden />
        <div className="animate-drift pointer-events-none absolute -bottom-24 right-0 h-48 w-48 rounded-full bg-coral-500/25 blur-2xl [animation-delay:2s]" aria-hidden />
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/80 to-transparent"
          aria-hidden
        />
        <div className="relative">
          <p className="font-display text-lg font-bold drop-shadow-sm">
            {data.settings.chamberName}
          </p>
          <p className="bn-text text-sm text-emerald-100">
            {doctor.name}
          </p>
          <div className="mt-2.5 inline-flex items-center justify-center gap-2 rounded-full bg-black/20 px-3 py-1 text-xs font-medium text-emerald-50 ring-1 ring-white/20 backdrop-blur">
            <LiveDot />
            <span>লাইভ আপডেট • {dhakaTodayPretty()}</span>
          </div>
          <div className="mt-2">
            <GiantSerial serial={doctor.nowServing?.serial ?? null} />
          </div>
          {doctor.nowServing && (
            <p className="bn-text mt-1.5 inline-flex items-center gap-1.5 font-medium text-emerald-100">
              <HeartPulseIcon className="h-5 w-5 shrink-0" />
              {doctor.nowServing.name} এখন ভিতরে আছেন
            </p>
          )}
          {nextThree.length > 0 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <span className="text-xs font-medium text-emerald-100">এরপর:</span>
              {nextThree.map((p, i) => (
                <motion.span
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 260, damping: 15 }}
                  className="font-num shadow-badge rounded-full bg-white/15 px-3 py-0.5 text-base font-bold ring-1 ring-white/25 backdrop-blur"
                >
                  {bn(p.serial)}
                </motion.span>
              ))}
            </div>
          )}
        </div>
      </motion.header>

      <div className="mt-4 space-y-4">
        <NoticeBanner notice={doctor.notice ?? data.notice} />

        {data.isPaused && (
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bn-text flex items-center justify-center gap-2.5 rounded-3xl border border-gold-500/30 bg-gold-400/20 px-4 py-3 text-center font-semibold text-amber-800 dark:border-gold-300/25 dark:bg-gold-400/10 dark:text-gold-200"
            role="status"
          >
            <PauseIcon className="h-6 w-6 shrink-0" />
            চেম্বার এখন বিরতিতে আছে। বিরতি শেষ হলে সিরিয়াল আবার চলবে।
          </motion.p>
        )}
        {data.ended && (
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bn-text flex items-center justify-center gap-2.5 rounded-3xl border border-coral-500/25 bg-coral-500/10 px-4 py-3 text-center font-semibold text-coral-700 dark:border-coral-400/25 dark:text-coral-300"
            role="status"
          >
            <FlagIcon className="h-6 w-6 shrink-0" />
            আজকের চেম্বার শেষ হয়ে গেছে। আগামীকাল আবার দেখা হবে।
          </motion.p>
        )}

        {/* ── Own serial card / form ──────────────────── */}
        {ownSerial === null ? (
          <section className={`${cardCls} p-5`}>
            <div className="flex items-center gap-3">
              <IconBadge tone="emerald" size="md">
                <SearchIcon className="h-6 w-6" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold leading-snug">
                আপনার সিরিয়াল খুঁজে নিন
              </h2>
            </div>
            <p className="bn-text mt-2 text-sm text-emerald-900/60 dark:text-emerald-100/60">
              আপনার নাম অথবা সিরিয়াল নম্বর লিখলেই দেখতে পাবেন আপনার আগে আর
              কতজন আছে।
            </p>
            <form onSubmit={handleSearch} className="mt-3.5 flex gap-2">
              <input
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setMatches(null);
                }}
                inputMode="text"
                placeholder="যেমন: সুমাইয়া অথবা ১২"
                className="font-num min-w-0 flex-1 rounded-2xl border border-emerald-900/10 bg-white px-4 py-3 text-center text-xl font-bold shadow-inner outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-white/10"
                aria-label="আপনার নাম বা সিরিয়াল নম্বর"
              />
              <motion.button
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.03 }}
                type="submit"
                className="shadow-glow font-display inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
              >
                <SearchIcon className="h-5 w-5" />
                দেখুন
              </motion.button>
            </form>
            <AnimatePresence>
              {matches !== null && matches.length === 0 && (
                <motion.div
                  key="no-match"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 flex items-start gap-3 rounded-2xl border border-coral-500/25 bg-coral-500/10 px-4 py-3"
                  role="status"
                >
                  <IconBadge tone="coral" size="sm">
                    <SearchIcon className="h-5 w-5" />
                  </IconBadge>
                  <p className="bn-text text-sm font-medium leading-relaxed text-coral-800 dark:text-coral-200">
                    &quot;{searchedName}&quot; — এই নামে আজকের তালিকায় পাওয়া
                    যায়নি। reception-এ জিজ্ঞেস করুন।
                  </p>
                </motion.div>
              )}
              {matches !== null && matches.length > 1 && (
                <motion.div
                  key="pick-match"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4"
                >
                  <p className="bn-text flex items-center gap-1.5 text-sm font-semibold">
                    <UsersIcon className="h-5 w-5 shrink-0" />
                    একই নামে {bn(matches.length)} জন আছেন — ফোন নম্বর মিলিয়ে
                    নিজেরটি বেছে নিন:
                  </p>
                  <ul className="mt-2.5 space-y-2">
                    {matches.map((p) => {
                      const masked = maskPhone(p.phone);
                      return (
                        <li key={p.id}>
                          <motion.button
                            whileTap={{ scale: 0.98 }}
                            onClick={() => chooseSerial(p.serial)}
                            className="shadow-card flex w-full items-center gap-3 rounded-2xl border border-emerald-900/5 bg-white px-3 py-2.5 text-left transition hover:border-emerald-500/50 hover:ring-2 hover:ring-emerald-500/20 dark:border-white/10 dark:bg-white/[0.06]"
                          >
                            <span
                              className={`font-num shadow-badge flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-700 font-bold text-white ring-1 ring-white/40 ${
                                masked
                                  ? "h-11 w-11 text-lg"
                                  : "h-14 w-14 text-2xl"
                              }`}
                            >
                              {bn(p.serial)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold">
                                {p.name}
                              </span>
                              <span className="bn-text block text-xs text-emerald-900/60 dark:text-emerald-100/60">
                                {p.status === "IN_ROOM"
                                  ? "এখন ডাক্তারের রুমে আছেন"
                                  : "অপেক্ষায় আছেন"}
                              </span>
                            </span>
                            {masked && (
                              <span className="font-num inline-flex shrink-0 items-center gap-1 text-lg font-extrabold tracking-wide text-emerald-700 dark:text-emerald-300">
                                <PhoneIcon className="h-5 w-5" />
                                {masked}
                              </span>
                            )}
                          </motion.button>
                        </li>
                      );
                    })}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        ) : (
          <motion.section
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 160, damping: 18 }}
            className="relative overflow-hidden rounded-[1.75rem] border border-gold-400/60 bg-gradient-to-br from-gold-300/30 via-white/85 to-white/80 p-5 shadow-lift backdrop-blur-xl dark:border-gold-300/30 dark:from-gold-400/15 dark:via-white/[0.07] dark:to-white/[0.05]"
          >
            <div
              className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gold-400/25 blur-2xl"
              aria-hidden
            />
            <div className="relative">
              {own === null ? (
                <div className="flex flex-col items-center text-center">
                  <IconBadge tone="coral" size="md">
                    <SearchIcon className="h-6 w-6" />
                  </IconBadge>
                  <p className="bn-text mt-3 font-medium">
                    সিরিয়াল{" "}
                    <span className="font-num font-bold">{bn(ownSerial)}</span>{" "}
                    আজকের তালিকায় পাওয়া যায়নি। নম্বরটি ঠিক আছে তো?
                  </p>
                </div>
              ) : own.status === "IN_ROOM" ? (
                <div className="flex flex-col items-center text-center">
                  <motion.span
                    initial={{ scale: 0.4, rotate: -12 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 240, damping: 13 }}
                  >
                    <IconBadge tone="coral" size="lg" float>
                      <HeartPulseIcon className="h-8 w-8" />
                    </IconBadge>
                  </motion.span>
                  <motion.p
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bn-text mt-3 text-xl font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    আপনার পালা এসেছে! এখনই ভিতরে যান।
                  </motion.p>
                  {own.reason && (
                    <p className="bn-text mt-1 inline-flex items-center gap-1.5 text-sm text-emerald-900/70 dark:text-emerald-100/70">
                      <HeartPulseIcon className="h-4 w-4 shrink-0" />
                      সমস্যা:{" "}
                      <span className="font-semibold">{own.reason}</span>
                    </p>
                  )}
                </div>
              ) : own.status === "WAITING" ? (
                <div className="text-center">
                  <p className="bn-text font-medium">
                    আপনার সিরিয়াল{" "}
                    <span className="font-num text-[1.7rem] font-extrabold leading-none text-emerald-700 dark:text-emerald-300">
                      {bn(own.serial)}
                    </span>
                  </p>
                  <p className="bn-text mt-1.5 inline-flex items-center gap-1.5 text-lg">
                    <ClockIcon className="h-5 w-5 shrink-0" />
                    আপনার আগে আর{" "}
                    <span className="font-num font-extrabold">
                      {bn((own.position ?? 1) - 1 + (doctor.nowServing ? 1 : 0))}
                    </span>{" "}
                    জন আছেন
                  </p>
                  <p className="bn-text mt-1 text-emerald-900/70 dark:text-emerald-100/70">
                    আনুমানিক অপেক্ষা:{" "}
                    <span className="font-num text-xl font-bold text-coral-600 dark:text-coral-400">
                      ~{bn(own.estimatedWaitMinutes ?? 0)} মিনিট
                    </span>
                  </p>
                  {own.reason && (
                    <p className="bn-text mt-1.5 inline-flex items-center gap-1.5 text-sm text-emerald-900/70 dark:text-emerald-100/70">
                      <HeartPulseIcon className="h-4 w-4 shrink-0" />
                      সমস্যা:{" "}
                      <span className="font-semibold">{own.reason}</span>
                    </p>
                  )}
                </div>
              ) : own.status === "DONE" ? (
                <div className="flex flex-col items-center text-center">
                  <IconBadge tone="emerald" size="md">
                    <CheckIcon className="h-6 w-6" />
                  </IconBadge>
                  <p className="bn-text mt-3 font-semibold">
                    আপনার ডাক্তার দেখানো হয়ে গেছে। সুস্থ থাকুন!
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <IconBadge tone="coral" size="md">
                    <XIcon className="h-6 w-6" />
                  </IconBadge>
                  <p className="bn-text mt-3 font-semibold">
                    আপনার সিরিয়ালটি &quot;আসেননি&quot; হিসেবে চিহ্নিত হয়েছে।
                    প্রয়োজনে চেম্বারে যোগাযোগ করুন।
                  </p>
                </div>
              )}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={clearSerial}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-600/30 bg-white/50 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:bg-white/5 dark:text-emerald-200 dark:hover:bg-emerald-600"
              >
                <SearchIcon className="h-5 w-5" />
                অন্য সিরিয়াল দেখুন
              </motion.button>
            </div>
          </motion.section>
        )}

        {/* ── Waiting list ────────────────────────────── */}
        <section className={`${cardCls} p-4 sm:p-5`}>
          <div className="flex items-center gap-3">
            <IconBadge tone="gold" size="sm">
              <ListIcon className="h-5 w-5" />
            </IconBadge>
            <h2 className="font-display text-lg font-bold">
              অপেক্ষার তালিকা{" "}
              <span className="font-num text-emerald-600 dark:text-emerald-400">
                ({bn(doctor.waiting.length)})
              </span>
            </h2>
          </div>
          {doctor.waiting.length === 0 ? (
            <EmptyState
              icon={<HourglassIcon className="h-8 w-8" />}
              title="এখন কেউ অপেক্ষায় নেই।"
              subtitle="নতুন সিরিয়াল এলে এখানেই দেখা যাবে।"
            />
          ) : (
            <ul className="mt-3.5 space-y-2">
              <AnimatePresence initial={false}>
                {doctor.waiting.map((p) => (
                  <WaitingRow
                    key={p.id}
                    patient={p}
                    highlight={ownSerial !== null && p.serial === ownSerial}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )}
          <p className="bn-text mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-emerald-900/50 dark:text-emerald-100/50">
            <SparkleIcon className="h-3.5 w-3.5 shrink-0" />
            এই পেজটি প্রতি কয়েক সেকেন্ডে নিজে নিজেই আপডেট হয় — রিলোড করতে হবে না।
          </p>
        </section>
      </div>
    </div>
  );
}
