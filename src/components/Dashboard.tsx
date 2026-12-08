"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import type { QueueState } from "@/lib/queue";
import { fetcher, sendJson } from "@/lib/client";
import { bn, dhakaTodayPretty, formatTime } from "@/lib/format";
import { normalizeDigits } from "@/lib/search";
import {
  EmptyState,
  LiveDot,
  NoticeBanner,
  StatusPill,
  WaitingRow,
} from "./QueueBits";
import {
  AlertIcon,
  AwardIcon,
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ClipboardIcon,
  CopyIcon,
  CrossBadgeIcon,
  FlagIcon,
  GradCapIcon,
  HeartPulseIcon,
  HourglassIcon,
  IconBadge,
  ListIcon,
  LogoutIcon,
  MegaphoneIcon,
  PauseIcon,
  PhoneIcon,
  PinIcon,
  PlayIcon,
  QrIcon,
  RequeueIcon,
  SaveIcon,
  SlidersIcon,
  StethoscopeIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "./icons";

const DELAY_CHIPS = [15, 30, 45, 60, 90];

/** One-tap common visit reasons — reception can still type anything. */
const REASON_CHIPS = ["জ্বর", "Follow-up", "Report দেখানো", "নতুন সমস্যা"];

const inputCls =
  "w-full rounded-2xl border border-emerald-900/10 bg-white px-3.5 py-2.5 text-base shadow-inner outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-white/10";

const cardCls =
  "relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-4 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07] sm:p-5";

const labelCls =
  "mb-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-950 dark:text-emerald-50 [&>svg]:h-[1.05rem] [&>svg]:w-[1.05rem]";

export default function Dashboard() {
  const { data, error, mutate } = useSWR<QueueState>("/api/state", fetcher, {
    refreshInterval: 4000,
  });

  const [busy, setBusy] = useState<string>("");
  const [actionError, setActionError] = useState<string>("");
  const [copied, setCopied] = useState(false);

  // Settings form (filled once when data first arrives)
  const [doctorName, setDoctorName] = useState("");
  const [chamberName, setChamberName] = useState("");
  const [avgMinutes, setAvgMinutes] = useState("10");
  const [doctorPhotoUrl, setDoctorPhotoUrl] = useState("");
  const [doctorDegrees, setDoctorDegrees] = useState("");
  const [doctorSpecialty, setDoctorSpecialty] = useState("");
  const [doctorExperience, setDoctorExperience] = useState("");
  const [chamberAddress, setChamberAddress] = useState("");
  const settingsInit = useRef(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);

  /** Small top toast — the dashboard's standard success feedback. */
  function showToast(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3500);
  }

  // Add-patient form
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientReason, setPatientReason] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [lastAdded, setLastAdded] = useState<number | null>(null);

  // Notice form
  const [delay, setDelay] = useState(30);
  const [noticeMessage, setNoticeMessage] = useState("");
  const noticeInit = useRef(false);

  useEffect(() => {
    if (data && !settingsInit.current) {
      settingsInit.current = true;
      setDoctorName(data.settings.doctorName);
      setChamberName(data.settings.chamberName);
      setAvgMinutes(String(data.settings.avgMinutesPerPatient));
      setDoctorPhotoUrl(data.settings.doctorPhotoUrl ?? "");
      setDoctorDegrees(data.settings.doctorDegrees ?? "");
      setDoctorSpecialty(data.settings.doctorSpecialty ?? "");
      setDoctorExperience(data.settings.doctorExperience ?? "");
      setChamberAddress(data.settings.chamberAddress ?? "");
    }
    if (data?.notice && !noticeInit.current) {
      noticeInit.current = true;
      setDelay(data.notice.delayMinutes);
      setNoticeMessage(data.notice.message);
    }
  }, [data]);

  /** Run an action, refresh state from its response, surface any error. */
  async function run(key: string, fn: () => Promise<QueueState>) {
    setBusy(key);
    setActionError("");
    try {
      const next = await fn();
      await mutate(next, { revalidate: false });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "কাজটি করা যায়নি।",
      );
    } finally {
      setBusy("");
    }
  }

  /** Save chamber settings, then clear the boxes so the form feels done. */
  async function saveSettings() {
    setBusy("settings");
    setActionError("");
    try {
      const next = await sendJson("/api/settings", "PUT", {
        doctorName,
        chamberName,
        avgMinutesPerPatient: Number(avgMinutes),
        doctorPhotoUrl,
        doctorDegrees,
        doctorSpecialty,
        doctorExperience,
        chamberAddress,
      });
      await mutate(next, { revalidate: false });
      // Saved — reset every input box, as the staff expect after a save.
      // The saved values come back into the boxes on the next page load.
      setDoctorName("");
      setChamberName("");
      setAvgMinutes("10");
      setDoctorPhotoUrl("");
      setDoctorDegrees("");
      setDoctorSpecialty("");
      setDoctorExperience("");
      setChamberAddress("");
      showToast("চেম্বারের তথ্য সেভ হয়েছে।");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "কাজটি করা যায়নি।",
      );
    } finally {
      setBusy("");
    }
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the call fails, going home is the safe move.
    }
    window.location.href = "/";
  }

  if (error && !data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
        <IconBadge tone="coral" size="lg">
          <AlertIcon className="h-8 w-8" />
        </IconBadge>
        <p className="bn-text mt-4 text-lg font-semibold">
          তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।
        </p>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => void mutate()}
          className="shadow-glow mt-4 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 font-semibold text-white ring-1 ring-white/30"
        >
          <PlayIcon className="h-5 w-5" />
          আবার চেষ্টা
        </motion.button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="shimmer relative h-48 overflow-hidden rounded-[2rem] bg-emerald-600/25 dark:bg-white/10" />
        <div className="shimmer relative mt-4 h-64 overflow-hidden rounded-[1.75rem] bg-emerald-600/20 dark:bg-white/[0.07]" />
      </div>
    );
  }

  const summaryText = [
    `📋 ${data.settings.chamberName} — দিনের হিসাব`,
    `${data.settings.doctorName}`,
    `মোট রোগী: ${bn(data.counts.total)} জন`,
    `দেখানো হয়েছে: ${bn(data.counts.done)} জন`,
    `আসেননি: ${bn(data.counts.noShow)} জন`,
    `অপেক্ষায় ছিলেন: ${bn(data.counts.waiting)} জন`,
  ].join("\n");

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError("কপি করা যায়নি — লেখাটি হাতে সিলেক্ট করে কপি করুন।");
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-16 sm:px-4">
      {/* ── Toast (success feedback, top centre) ─────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="shadow-glow fixed inset-x-0 top-3 z-50 mx-auto flex w-fit max-w-[92vw] items-center gap-2 rounded-full bg-emerald-600 py-2.5 pl-3.5 pr-5 font-semibold text-white ring-1 ring-white/30"
            role="status"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
              <CheckIcon className="h-4 w-4" />
            </span>
            <span className="bn-text">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
      {/* ── Command-centre header ───────────────────── */}
      <motion.header
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 17 }}
        className="shadow-panel relative mt-3 overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-emerald-500 via-emerald-700 to-teal-950 px-5 pb-6 pt-5 text-white ring-1 ring-white/25"
      >
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="animate-drift pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-gold-400/30 blur-2xl" aria-hidden />
        <div className="animate-drift pointer-events-none absolute -bottom-20 left-6 h-44 w-44 rounded-full bg-coral-500/25 blur-2xl [animation-delay:1.5s]" aria-hidden />
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/80 to-transparent"
          aria-hidden
        />
        <div className="relative">
          {data.authEnabled && (
            <button
              onClick={() => void logout()}
              className="absolute right-0 top-0 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-coral-500/80"
            >
              <LogoutIcon className="h-4 w-4" />
              লগআউট
            </button>
          )}
          <div className="flex items-center gap-3">
            <IconBadge tone="white" size="md" float>
              <StethoscopeIcon className="h-6 w-6" />
            </IconBadge>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-100">
                <LiveDot />
                <span>লাইভ কিউ • {dhakaTodayPretty()}</span>
              </div>
              <h1 className="font-display mt-0.5 truncate text-3xl font-extrabold leading-tight drop-shadow-sm sm:text-4xl">
                {data.settings.chamberName}
              </h1>
              <p className="bn-text truncate text-emerald-100">
                {data.settings.doctorName}
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile
              icon={<UsersIcon className="h-6 w-6" />}
              label="মোট রোগী"
              value={data.counts.total}
              delay={0.05}
            />
            <StatTile
              icon={<HourglassIcon className="h-6 w-6" />}
              label="অপেক্ষায়"
              value={data.counts.waiting}
              delay={0.12}
            />
            <StatTile
              icon={<CheckIcon className="h-6 w-6" />}
              label="দেখানো শেষ"
              value={data.counts.done}
              delay={0.19}
            />
            <StatTile
              icon={<XIcon className="h-6 w-6" />}
              label="আসেননি"
              value={data.counts.noShow}
              delay={0.26}
            />
          </div>
        </div>
      </motion.header>

      {data.isPaused && (
        <Banner
          icon={<PauseIcon className="h-5 w-5 shrink-0" />}
          text="চেম্বার এখন বিরতিতে আছে — রোগীরা এই বার্তা দেখছেন।"
        />
      )}
      {data.ended && (
        <Banner
          icon={<FlagIcon className="h-5 w-5 shrink-0" />}
          text="আজকের চেম্বার শেষ — নতুন দিনে কিউ নিজে থেকে শুরু হবে।"
        />
      )}
      {actionError && (
        <Banner
          icon={<AlertIcon className="h-5 w-5 shrink-0" />}
          text={actionError}
          danger
        />
      )}

      <div className="mt-4">
        <NoticeBanner notice={data.notice} />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-5">
        {/* ── Left: queue control ─────────────────────── */}
        <div className="space-y-4 md:col-span-3">
          <section className={cardCls}>
            {data.nowServing ? (
              <div className="flex items-center gap-3">
                <motion.span
                  key={data.nowServing.id}
                  initial={{ scale: 0.6, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 15 }}
                  className="font-num shadow-glow-coral flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-coral-400 to-coral-600 text-2xl font-extrabold text-white ring-1 ring-white/40"
                >
                  {bn(data.nowServing.serial)}
                </motion.span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold">
                    {data.nowServing.name}
                  </p>
                  <p className="bn-text text-sm text-emerald-900/60 dark:text-emerald-100/60">
                    ভিতরে আছেন • ডাকা হয়েছে {formatTime(data.nowServing.calledAt)}
                    {data.nowServing.reason && (
                      <> • {data.nowServing.reason}</>
                    )}
                    {data.nowServing.age !== null && (
                      <> • বয়স {bn(data.nowServing.age)}</>
                    )}
                  </p>
                </div>
                <StatusPill status="IN_ROOM" />
              </div>
            ) : (
              <EmptyState
                icon={<StethoscopeIcon className="h-8 w-8" />}
                title="এখন কেউ ভিতরে নেই — পরের জনকে ডাকুন।"
              />
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              whileHover={{ scale: 1.01 }}
              disabled={
                busy !== "" ||
                data.isPaused ||
                data.ended ||
                (!data.nowServing && data.waiting.length === 0)
              }
              onClick={() =>
                void run("call", () => sendJson("/api/call-next", "POST", {}))
              }
              className="font-display shadow-glow mt-4 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 py-4 text-xl font-extrabold text-white ring-1 ring-white/30 transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <MegaphoneIcon className="h-7 w-7" />
              {busy === "call" ? "ডাকা হচ্ছে…" : "পরের জনকে ডাকুন"}
            </motion.button>

            {data.nowServing && (
              <div className="mt-3 flex gap-2">
                <ActionButton
                  label="হয়ে গেছে"
                  icon={<CheckIcon className="h-5 w-5" />}
                  tone="emerald"
                  busy={busy === `done-${data.nowServing.id}`}
                  onClick={() =>
                    void run(`done-${data.nowServing!.id}`, () =>
                      sendJson(`/api/patients/${data.nowServing!.id}`, "POST", {
                        action: "done",
                      }),
                    )
                  }
                />
                <ActionButton
                  label="আসেননি"
                  icon={<XIcon className="h-5 w-5" />}
                  tone="coral"
                  busy={busy === `noshow-${data.nowServing.id}`}
                  onClick={() =>
                    void run(`noshow-${data.nowServing!.id}`, () =>
                      sendJson(`/api/patients/${data.nowServing!.id}`, "POST", {
                        action: "no-show",
                      }),
                    )
                  }
                />
                <ActionButton
                  label="পেছনে দিন"
                  icon={<RequeueIcon className="h-5 w-5" />}
                  tone="gold"
                  busy={busy === `requeue-${data.nowServing.id}`}
                  onClick={() =>
                    void run(`requeue-${data.nowServing!.id}`, () =>
                      sendJson(`/api/patients/${data.nowServing!.id}`, "POST", {
                        action: "requeue",
                      }),
                    )
                  }
                />
              </div>
            )}
          </section>

          <section className={cardCls}>
            <div className="flex items-center gap-3">
              <IconBadge tone="gold" size="sm">
                <ListIcon className="h-5 w-5" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold">
                অপেক্ষার তালিকা{" "}
                <span className="font-num text-emerald-600 dark:text-emerald-400">
                  ({bn(data.waiting.length)})
                </span>
              </h2>
            </div>
            {data.waiting.length === 0 ? (
              <EmptyState
                icon={<HourglassIcon className="h-8 w-8" />}
                title="এখন কেউ অপেক্ষায় নেই।"
                subtitle="নতুন রোগী যোগ করলেই এখানে সিরিয়াল দেখা যাবে।"
              />
            ) : (
              <ul className="mt-3.5 space-y-2">
                <AnimatePresence initial={false}>
                  {data.waiting.map((p) => (
                    <WaitingRow key={p.id} patient={p} showDetails>
                      <span className="flex shrink-0 gap-1">
                        <MiniButton
                          title="দেখানো শেষ"
                          icon={<CheckIcon className="h-5 w-5" />}
                          onClick={() =>
                            void run(`done-${p.id}`, () =>
                              sendJson(`/api/patients/${p.id}`, "POST", {
                                action: "done",
                              }),
                            )
                          }
                        />
                        <MiniButton
                          title="আসেননি"
                          icon={<XIcon className="h-5 w-5" />}
                          onClick={() =>
                            void run(`noshow-${p.id}`, () =>
                              sendJson(`/api/patients/${p.id}`, "POST", {
                                action: "no-show",
                              }),
                            )
                          }
                        />
                        <MiniButton
                          title="পেছনে দিন"
                          icon={<RequeueIcon className="h-5 w-5" />}
                          onClick={() =>
                            void run(`requeue-${p.id}`, () =>
                              sendJson(`/api/patients/${p.id}`, "POST", {
                                action: "requeue",
                              }),
                            )
                          }
                        />
                      </span>
                    </WaitingRow>
                  ))}
                </AnimatePresence>
              </ul>
            )}

            {data.finished.length > 0 && (
              <>
                <h3 className="font-display mt-5 flex items-center gap-2 text-base font-bold">
                  <CheckIcon className="h-5 w-5" />
                  শেষ হয়েছে
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {data.finished.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center gap-2 text-sm opacity-80"
                    >
                      <span className="font-num font-bold">
                        {bn(p.serial)}.
                      </span>
                      <span className="flex-1 truncate">{p.name}</span>
                      <StatusPill status={p.status} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        {/* ── Right: forms & controls ─────────────────── */}
        <div className="space-y-4 md:col-span-2">
          <section className={cardCls}>
            <div className="flex items-center gap-3">
              <IconBadge tone="emerald" size="sm">
                <UserPlusIcon className="h-5 w-5" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold">নতুন রোগী</h2>
            </div>
            <form
              className="mt-3.5 space-y-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                const before = data.counts.total;
                void run("add", async () => {
                  const next = await sendJson("/api/patients", "POST", {
                    name: patientName,
                    phone: patientPhone,
                    reason: patientReason,
                    age:
                      patientAge.trim() === ""
                        ? undefined
                        : Number(normalizeDigits(patientAge)),
                  });
                  const added = next.waiting[next.waiting.length - 1];
                  const inRoomSerial = next.nowServing?.serial;
                  setLastAdded(
                    next.counts.total > before
                      ? Math.max(
                          ...next.waiting.map((w) => w.serial),
                          inRoomSerial ?? 0,
                          added?.serial ?? 0,
                        )
                      : null,
                  );
                  setPatientName("");
                  setPatientPhone("");
                  setPatientReason("");
                  setPatientAge("");
                  return next;
                });
              }}
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                  <UserPlusIcon className="h-5 w-5 opacity-70" />
                </span>
                <input
                  className={`${inputCls} pl-10`}
                  placeholder="রোগীর নাম *"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  required
                />
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                  <PhoneIcon className="h-5 w-5 opacity-70" />
                </span>
                <input
                  className={`${inputCls} pl-10`}
                  placeholder="ফোন নম্বর (না দিলেও চলবে)"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  inputMode="tel"
                />
              </div>
              <div className="flex gap-2.5">
                <input
                  className={`${inputCls} font-num w-24 shrink-0 text-center`}
                  placeholder="বয়স"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  inputMode="numeric"
                  aria-label="রোগীর বয়স (না দিলেও চলবে)"
                />
                <div className="relative min-w-0 flex-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                    <HeartPulseIcon className="h-5 w-5 opacity-70" />
                  </span>
                  <input
                    className={`${inputCls} pl-10`}
                    placeholder="সমস্যা / আসার কারণ"
                    value={patientReason}
                    onChange={(e) => setPatientReason(e.target.value)}
                    aria-label="সমস্যা বা আসার কারণ (না দিলেও চলবে)"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REASON_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setPatientReason(patientReason === chip ? "" : chip)
                    }
                    className={`rounded-full px-3 py-1 text-xs font-bold ring-1 transition active:scale-95 ${
                      patientReason === chip
                        ? "shadow-glow-coral bg-gradient-to-r from-coral-400 to-coral-600 text-white ring-white/40"
                        : "bg-coral-500/10 text-coral-700 ring-coral-500/20 hover:bg-coral-500/20 dark:bg-coral-400/10 dark:text-coral-300 dark:ring-coral-300/20"
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                whileHover={{ scale: 1.01 }}
                type="submit"
                disabled={busy !== "" || data.isPaused || data.ended}
                className="shadow-glow-gold font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-base font-bold text-amber-950 ring-1 ring-white/40 transition enabled:hover:brightness-105 disabled:opacity-40"
              >
                <UserPlusIcon className="h-5 w-5" />
                {busy === "add" ? "যোগ করা হচ্ছে…" : "সিরিয়াল দিন"}
              </motion.button>
              {lastAdded !== null && (
                <motion.p
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bn-text flex items-center justify-center gap-1.5 text-center font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <CheckIcon className="h-5 w-5 shrink-0" />
                  সিরিয়াল নম্বর:{" "}
                  <span className="font-num text-xl">{bn(lastAdded)}</span>
                </motion.p>
              )}
            </form>
          </section>

          <section className={cardCls}>
            <div className="flex items-center gap-3">
              <IconBadge tone="gold" size="sm">
                <BellIcon className="h-5 w-5" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold">দেরির ঘোষণা</h2>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {DELAY_CHIPS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDelay(m)}
                  className={`font-num rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 transition active:scale-95 ${
                    delay === m
                      ? "shadow-glow-gold bg-gradient-to-r from-gold-400 to-gold-500 text-amber-950 ring-white/40"
                      : "bg-emerald-600/10 text-emerald-800 ring-emerald-600/15 hover:bg-emerald-600/20 dark:bg-white/10 dark:text-emerald-100 dark:ring-white/15"
                  }`}
                >
                  {bn(m)} মিনিট
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={180}
                value={delay}
                onChange={(e) => setDelay(Number(e.target.value))}
                className="font-num w-20 rounded-full border border-emerald-900/10 px-3 py-1.5 text-center text-sm font-bold shadow-inner outline-none focus:border-gold-500 focus:ring-4 focus:ring-gold-500/20 dark:border-white/15 dark:bg-white/10"
                aria-label="কাস্টম দেরি (মিনিট)"
              />
            </div>
            <input
              className={`${inputCls} mt-2.5`}
              placeholder="বার্তা — যেমন: রাস্তায় জ্যাম, একটু দেরি হবে"
              value={noticeMessage}
              onChange={(e) => setNoticeMessage(e.target.value)}
            />
            <div className="mt-2.5 flex gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                whileHover={{ scale: 1.01 }}
                disabled={busy !== ""}
                onClick={() =>
                  void run("notice", () =>
                    sendJson("/api/notice", "POST", {
                      delayMinutes: delay,
                      message: noticeMessage,
                    }),
                  )
                }
                className="shadow-glow-gold font-display inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-2.5 font-bold text-amber-950 ring-1 ring-white/40 disabled:opacity-40"
              >
                <BellIcon className="h-5 w-5" />
                {busy === "notice" ? "পাঠানো হচ্ছে…" : "ঘোষণা দিন"}
              </motion.button>
              {data.notice && (
                <button
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("notice-clear", () =>
                      sendJson("/api/notice", "DELETE"),
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-coral-500/50 px-3.5 font-semibold text-coral-600 transition hover:bg-coral-500 hover:text-white disabled:opacity-40 dark:text-coral-400"
                >
                  <XIcon className="h-4 w-4" />
                  মুছুন
                </button>
              )}
            </div>
          </section>

          <section className={cardCls}>
            <div className="flex items-center gap-3">
              <IconBadge tone="emerald" size="sm">
                <SlidersIcon className="h-5 w-5" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold">চেম্বারের তথ্য</h2>
            </div>
            <form
              className="mt-3.5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void saveSettings();
              }}
            >
              <div>
                <label className={labelCls}>
                  <StethoscopeIcon />
                  ডাক্তারের নাম
                </label>
                <input
                  className={inputCls}
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>
                  <PinIcon />
                  চেম্বারের নাম
                </label>
                <input
                  className={inputCls}
                  value={chamberName}
                  onChange={(e) => setChamberName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>
                  <HourglassIcon />
                  প্রতি রোগী গড়ে কত মিনিট?
                </label>
                <input
                  className={`${inputCls} font-num`}
                  type="number"
                  min={1}
                  max={120}
                  value={avgMinutes}
                  onChange={(e) => setAvgMinutes(e.target.value)}
                  required
                />
              </div>

              <div className="border-t border-dashed border-emerald-900/10 pt-3 dark:border-white/10">
                <p className="bn-text flex items-center gap-1.5 text-sm font-bold text-emerald-800 dark:text-emerald-200">
                  <StethoscopeIcon className="h-[1.05rem] w-[1.05rem]" />
                  ডাক্তারের প্রোফাইল (রোগীরা দেখবেন)
                </p>
              </div>
              <div>
                <label className={labelCls}>
                  <GradCapIcon />
                  ডিগ্রি / যোগ্যতা
                </label>
                <input
                  className={inputCls}
                  placeholder="যেমন: MBBS, FCPS (মেডিসিন)"
                  value={doctorDegrees}
                  onChange={(e) => setDoctorDegrees(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>
                  <CrossBadgeIcon />
                  বিশেষজ্ঞতা
                </label>
                <input
                  className={inputCls}
                  placeholder="যেমন: মেডিসিন বিশেষজ্ঞ"
                  value={doctorSpecialty}
                  onChange={(e) => setDoctorSpecialty(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>
                  <AwardIcon />
                  অভিজ্ঞতা
                </label>
                <input
                  className={inputCls}
                  placeholder="যেমন: ১২ বছরের অভিজ্ঞতা"
                  value={doctorExperience}
                  onChange={(e) => setDoctorExperience(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>
                  <PinIcon />
                  ডাক্তারের ছবির লিংক (URL)
                </label>
                <input
                  className={inputCls}
                  placeholder="https://… (না দিলে placeholder avatar দেখাবে)"
                  value={doctorPhotoUrl}
                  onChange={(e) => setDoctorPhotoUrl(e.target.value)}
                  inputMode="url"
                />
              </div>
              <div>
                <label className={labelCls}>
                  <PinIcon />
                  চেম্বারের ঠিকানা
                </label>
                <input
                  className={inputCls}
                  placeholder="যেমন: হাউস ১২, রোড ৫, ধানমন্ডি, ঢাকা"
                  value={chamberAddress}
                  onChange={(e) => setChamberAddress(e.target.value)}
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                whileHover={{ scale: 1.01 }}
                type="submit"
                disabled={busy !== ""}
                className="shadow-glow font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
              >
                <SaveIcon className="h-5 w-5" />
                {busy === "settings" ? "সেভ হচ্ছে…" : "সেভ করুন"}
              </motion.button>
            </form>
          </section>

          <section className={cardCls}>
            <div className="flex items-center gap-3">
              <IconBadge tone="coral" size="sm">
                <CalendarIcon className="h-5 w-5" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold">দিনের নিয়ন্ত্রণ</h2>
            </div>
            <div className="mt-3.5 flex gap-2">
              {data.isPaused ? (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "resume" }),
                    )
                  }
                  className="shadow-glow inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-semibold text-white ring-1 ring-white/30 disabled:opacity-40"
                >
                  <PlayIcon className="h-5 w-5" />
                  আবার শুরু
                </motion.button>
              ) : (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={busy !== "" || data.ended}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "pause" }),
                    )
                  }
                  className="shadow-glow-gold inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-2.5 font-semibold text-amber-950 ring-1 ring-white/40 disabled:opacity-40"
                >
                  <PauseIcon className="h-5 w-5" />
                  বিরতি দিন
                </motion.button>
              )}
              {data.ended ? (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "reopen" }),
                    )
                  }
                  className="shadow-glow inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-semibold text-white ring-1 ring-white/30 disabled:opacity-40"
                >
                  <PlayIcon className="h-5 w-5" />
                  আবার খুলুন
                </motion.button>
              ) : (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "end" }),
                    )
                  }
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-coral-500 py-2.5 font-semibold text-coral-600 transition hover:bg-coral-500 hover:text-white disabled:opacity-40 dark:text-coral-400"
                >
                  <FlagIcon className="h-5 w-5" />
                  দিন শেষ
                </motion.button>
              )}
            </div>
            <div className="bn-text mt-3.5 rounded-2xl bg-emerald-600/[0.07] p-3.5 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10">
              <p className="mb-1.5 flex items-center gap-1.5 font-display text-sm font-bold">
                <ClipboardIcon className="h-[1.1rem] w-[1.1rem]" />
                দিনের হিসাব
              </p>
              <p className="whitespace-pre-line text-sm">{summaryText}</p>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => void copySummary()}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-600/40 py-2.5 font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-200"
            >
              {copied ? (
                <CheckIcon className="h-5 w-5" />
              ) : (
                <CopyIcon className="h-5 w-5" />
              )}
              {copied ? "কপি হয়েছে!" : "হিসাব কপি করুন"}
            </motion.button>
            <a
              href="/poster"
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-gold-500/50 py-2.5 font-semibold text-amber-700 transition hover:bg-gold-400 hover:text-amber-950 dark:text-gold-300 dark:hover:text-amber-950"
            >
              <QrIcon className="h-5 w-5" />
              QR পোস্টার — রিসেপশনের জন্য প্রিন্ট করুন
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  delay,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 220, damping: 18 }}
      className="flex items-center gap-2.5 rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/20 backdrop-blur"
    >
      <span className="shadow-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
        {icon}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="font-num block text-xl font-extrabold">
          {bn(value)}
        </span>
        <span className="block truncate text-xs font-medium text-emerald-100">
          {label}
        </span>
      </span>
    </motion.div>
  );
}

function Banner({
  text,
  icon,
  danger = false,
}: {
  text: string;
  icon: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <motion.p
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bn-text mt-3 flex items-center gap-2.5 rounded-3xl border px-4 py-2.5 text-sm font-semibold ${
        danger
          ? "border-coral-500/25 bg-coral-500/10 text-coral-700 dark:text-coral-300"
          : "border-gold-500/30 bg-gold-400/20 text-amber-800 dark:border-gold-300/25 dark:bg-gold-400/10 dark:text-gold-200"
      }`}
      role="status"
    >
      {icon}
      {text}
    </motion.p>
  );
}

const ACTION_TONES = {
  emerald:
    "bg-emerald-600/10 text-emerald-800 ring-emerald-600/20 hover:bg-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-100 dark:ring-emerald-300/20",
  coral:
    "bg-coral-500/10 text-coral-700 ring-coral-500/25 hover:bg-coral-500/20 dark:bg-coral-400/10 dark:text-coral-300 dark:ring-coral-300/25",
  gold:
    "bg-gold-400/15 text-amber-800 ring-gold-500/25 hover:bg-gold-400/25 dark:bg-gold-400/10 dark:text-gold-200 dark:ring-gold-300/25",
} as const;

function ActionButton({
  label,
  icon,
  tone,
  busy,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  tone: keyof typeof ACTION_TONES;
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      disabled={busy}
      onClick={onClick}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-semibold ring-1 transition disabled:opacity-40 ${ACTION_TONES[tone]}`}
    >
      {icon}
      {busy ? "…" : label}
    </motion.button>
  );
}

function MiniButton({
  title,
  icon,
  onClick,
}: {
  title: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/10 ring-1 ring-emerald-600/15 transition hover:bg-emerald-600/20 active:scale-90 dark:bg-white/10 dark:ring-white/15"
    >
      {icon}
    </button>
  );
}
