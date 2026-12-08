"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import type { QueueState } from "@/lib/queue";
import { fetcher, sendJson } from "@/lib/client";
import { bn, dhakaTodayPretty, formatTime } from "@/lib/format";
import { LiveDot, NoticeBanner, StatusPill, WaitingRow } from "./QueueBits";

const DELAY_CHIPS = [15, 30, 45, 60, 90];

const inputCls =
  "w-full rounded-xl border border-emerald-900/10 bg-white px-3.5 py-2.5 text-base outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/15 dark:bg-white/10";

const cardCls =
  "rounded-3xl border border-emerald-900/5 bg-white/90 p-4 shadow-card backdrop-blur dark:border-white/10 dark:bg-white/5 sm:p-5";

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
  const settingsInit = useRef(false);

  // Add-patient form
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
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

  if (error && !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="bn-text text-lg font-semibold">
          তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।
        </p>
        <button
          onClick={() => void mutate()}
          className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 font-semibold text-white"
        >
          আবার চেষ্টা
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse px-4 py-10">
        <div className="h-44 rounded-3xl bg-emerald-200/60 dark:bg-white/10" />
        <div className="mt-4 h-64 rounded-3xl bg-emerald-200/40 dark:bg-white/5" />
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
      {/* ── Hero header ─────────────────────────────── */}
      <header className="relative mt-3 overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 px-5 pb-6 pt-5 text-white shadow-glow">
        <div className="animate-drift pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-gold-400/30 blur-2xl" />
        <div className="animate-drift pointer-events-none absolute -bottom-20 left-6 h-44 w-44 rounded-full bg-coral-500/25 blur-2xl [animation-delay:1.5s]" />
        <div className="relative">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-100">
            <LiveDot />
            <span>লাইভ কিউ • {dhakaTodayPretty()}</span>
          </div>
          <h1 className="font-display mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
            {data.settings.chamberName}
          </h1>
          <p className="bn-text text-emerald-100">{data.settings.doctorName}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <CountChip label="মোট রোগী" value={data.counts.total} />
            <CountChip label="অপেক্ষায়" value={data.counts.waiting} />
            <CountChip label="দেখানো শেষ" value={data.counts.done} />
            <CountChip label="আসেননি" value={data.counts.noShow} />
          </div>
        </div>
      </header>

      {data.isPaused && (
        <Banner text="⏸️ চেম্বার এখন বিরতিতে আছে — রোগীরা এই বার্তা দেখছেন।" />
      )}
      {data.ended && (
        <Banner text="🏁 আজকের চেম্বার শেষ — নতুন দিনে কিউ নিজে থেকে শুরু হবে।" />
      )}
      {actionError && <Banner text={`⚠️ ${actionError}`} danger />}

      <div className="mt-4">
        <NoticeBanner notice={data.notice} />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-5">
        {/* ── Left: queue control ─────────────────────── */}
        <div className="space-y-4 md:col-span-3">
          <section className={cardCls}>
            {data.nowServing ? (
              <div className="flex items-center gap-3">
                <span className="font-num flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-coral-400 to-coral-600 text-2xl font-extrabold text-white shadow-card">
                  {bn(data.nowServing.serial)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold">
                    {data.nowServing.name}
                  </p>
                  <p className="bn-text text-sm text-emerald-900/60 dark:text-emerald-100/60">
                    ভিতরে আছেন • ডাকা হয়েছে {formatTime(data.nowServing.calledAt)}
                  </p>
                </div>
                <StatusPill status="IN_ROOM" />
              </div>
            ) : (
              <p className="bn-text text-center font-medium text-emerald-900/70 dark:text-emerald-100/70">
                এখন কেউ ভিতরে নেই — পরের জনকে ডাকুন।
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={
                busy !== "" ||
                data.isPaused ||
                data.ended ||
                (!data.nowServing && data.waiting.length === 0)
              }
              onClick={() =>
                void run("call", () => sendJson("/api/call-next", "POST", {}))
              }
              className="font-display mt-4 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-4 text-xl font-extrabold text-white shadow-glow transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy === "call" ? "ডাকা হচ্ছে…" : "📣 পরের জনকে ডাকুন"}
            </motion.button>

            {data.nowServing && (
              <div className="mt-3 flex gap-2">
                <ActionButton
                  label="✓ হয়ে গেছে"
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
                    <WaitingRow key={p.id} patient={p}>
                      <span className="flex shrink-0 gap-1">
                        <MiniButton
                          label="✓"
                          title="দেখানো শেষ"
                          onClick={() =>
                            void run(`done-${p.id}`, () =>
                              sendJson(`/api/patients/${p.id}`, "POST", {
                                action: "done",
                              }),
                            )
                          }
                        />
                        <MiniButton
                          label="✕"
                          title="আসেননি"
                          onClick={() =>
                            void run(`noshow-${p.id}`, () =>
                              sendJson(`/api/patients/${p.id}`, "POST", {
                                action: "no-show",
                              }),
                            )
                          }
                        />
                        <MiniButton
                          label="↓"
                          title="পেছনে দিন"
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
                <h3 className="font-display mt-5 text-base font-bold">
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
            <h2 className="font-display text-lg font-bold">➕ নতুন রোগী</h2>
            <form
              className="mt-3 space-y-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                const before = data.counts.total;
                void run("add", async () => {
                  const next = await sendJson("/api/patients", "POST", {
                    name: patientName,
                    phone: patientPhone,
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
                  return next;
                });
              }}
            >
              <input
                className={inputCls}
                placeholder="রোগীর নাম *"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                required
              />
              <input
                className={inputCls}
                placeholder="ফোন নম্বর (না দিলেও চলবে)"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                inputMode="tel"
              />
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={busy !== "" || data.isPaused || data.ended}
                className="w-full rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 font-display text-base font-bold text-amber-950 shadow-card transition enabled:hover:brightness-105 disabled:opacity-40"
              >
                {busy === "add" ? "যোগ করা হচ্ছে…" : "সিরিয়াল দিন"}
              </motion.button>
              {lastAdded !== null && (
                <p className="bn-text text-center font-semibold text-emerald-700 dark:text-emerald-300">
                  ✅ সিরিয়াল নম্বর:{" "}
                  <span className="font-num text-xl">{bn(lastAdded)}</span>
                </p>
              )}
            </form>
          </section>

          <section className={cardCls}>
            <h2 className="font-display text-lg font-bold">📢 দেরির ঘোষণা</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DELAY_CHIPS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDelay(m)}
                  className={`font-num rounded-full px-3.5 py-1.5 text-sm font-bold transition ${
                    delay === m
                      ? "bg-gold-500 text-white shadow-card"
                      : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-white/10 dark:text-emerald-100"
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
                className="font-num w-20 rounded-full border border-emerald-900/10 px-3 py-1.5 text-center text-sm font-bold outline-none focus:border-gold-500 dark:border-white/15 dark:bg-white/10"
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
                disabled={busy !== ""}
                onClick={() =>
                  void run("notice", () =>
                    sendJson("/api/notice", "POST", {
                      delayMinutes: delay,
                      message: noticeMessage,
                    }),
                  )
                }
                className="flex-1 rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 py-2.5 font-display font-bold text-amber-950 shadow-card disabled:opacity-40"
              >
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
                  className="rounded-xl border border-coral-500/50 px-3.5 font-semibold text-coral-600 disabled:opacity-40"
                >
                  মুছুন
                </button>
              )}
            </div>
          </section>

          <section className={cardCls}>
            <h2 className="font-display text-lg font-bold">⚙️ চেম্বারের তথ্য</h2>
            <form
              className="mt-3 space-y-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                void run("settings", () =>
                  sendJson("/api/settings", "PUT", {
                    doctorName,
                    chamberName,
                    avgMinutesPerPatient: Number(avgMinutes),
                  }),
                );
              }}
            >
              <label className="block text-sm font-medium">
                ডাক্তারের নাম
                <input
                  className={`${inputCls} mt-1`}
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium">
                চেম্বারের নাম
                <input
                  className={`${inputCls} mt-1`}
                  value={chamberName}
                  onChange={(e) => setChamberName(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium">
                প্রতি রোগী গড়ে কত মিনিট?
                <input
                  className={`${inputCls} font-num mt-1`}
                  type="number"
                  min={1}
                  max={120}
                  value={avgMinutes}
                  onChange={(e) => setAvgMinutes(e.target.value)}
                  required
                />
              </label>
              <button
                type="submit"
                disabled={busy !== ""}
                className="w-full rounded-xl bg-emerald-600 py-2.5 font-display font-bold text-white transition hover:bg-emerald-500 disabled:opacity-40"
              >
                {busy === "settings" ? "সেভ হচ্ছে…" : "সেভ করুন"}
              </button>
            </form>
          </section>

          <section className={cardCls}>
            <h2 className="font-display text-lg font-bold">🗓️ দিনের নিয়ন্ত্রণ</h2>
            <div className="mt-3 flex gap-2">
              {data.isPaused ? (
                <button
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "resume" }),
                    )
                  }
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 font-semibold text-white disabled:opacity-40"
                >
                  ▶️ আবার শুরু
                </button>
              ) : (
                <button
                  disabled={busy !== "" || data.ended}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "pause" }),
                    )
                  }
                  className="flex-1 rounded-xl bg-gold-500 py-2.5 font-semibold text-white disabled:opacity-40"
                >
                  ⏸️ বিরতি দিন
                </button>
              )}
              {data.ended ? (
                <button
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "reopen" }),
                    )
                  }
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 font-semibold text-white disabled:opacity-40"
                >
                  আবার খুলুন
                </button>
              ) : (
                <button
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("day", () =>
                      sendJson("/api/day", "POST", { action: "end" }),
                    )
                  }
                  className="flex-1 rounded-xl border-2 border-coral-500 py-2.5 font-semibold text-coral-600 disabled:opacity-40"
                >
                  🏁 দিন শেষ
                </button>
              )}
            </div>
            <div className="bn-text mt-3 whitespace-pre-line rounded-2xl bg-emerald-50 p-3 text-sm dark:bg-white/5">
              {summaryText}
            </div>
            <button
              onClick={() => void copySummary()}
              className="mt-2 w-full rounded-xl border border-emerald-600/40 py-2 font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300"
            >
              {copied ? "✅ কপি হয়েছে!" : "📋 হিসাব কপি করুন"}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function CountChip({ label, value }: { label: string; value: number }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm backdrop-blur">
      <span className="font-num text-base font-bold">{bn(value)}</span>
      {label}
    </span>
  );
}

function Banner({
  text,
  danger = false,
}: {
  text: string;
  danger?: boolean;
}) {
  return (
    <motion.p
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bn-text mt-3 rounded-2xl px-4 py-2.5 text-sm font-semibold ${
        danger
          ? "bg-coral-500/15 text-coral-600 dark:text-coral-400"
          : "bg-gold-400/20 text-amber-800 dark:text-gold-300"
      }`}
      role="status"
    >
      {text}
    </motion.p>
  );
}

function ActionButton({
  label,
  busy,
  onClick,
}: {
  label: string;
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      disabled={busy}
      onClick={onClick}
      className="flex-1 rounded-xl bg-emerald-100 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-200 disabled:opacity-40 dark:bg-white/10 dark:text-emerald-100"
    >
      {busy ? "…" : label}
    </motion.button>
  );
}

function MiniButton({
  label,
  title,
  onClick,
}: {
  label: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-sm font-bold text-emerald-800 transition hover:bg-emerald-200 active:scale-95 dark:bg-white/10 dark:text-emerald-100"
    >
      {label}
    </button>
  );
}
