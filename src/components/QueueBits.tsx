"use client";

import { motion } from "framer-motion";
import type { PatientDTO, QueueState } from "@/lib/queue";
import { bn, formatTime } from "@/lib/format";

/** Pulsing green "live" dot used in headers. */
export function LiveDot() {
  return (
    <span className="relative flex h-3 w-3">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white/70" />
    </span>
  );
}

/** The giant now-serving serial — pops with a spring whenever it changes. */
export function GiantSerial({ serial }: { serial: number | null }) {
  return (
    <div className="flex flex-col items-center">
      <motion.div
        key={serial ?? "none"}
        initial={{ scale: 0.5, opacity: 0, rotate: -4 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="font-num text-[7rem] font-extrabold leading-none text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] sm:text-[9rem]"
      >
        {serial !== null ? bn(serial) : "—"}
      </motion.div>
      <p className="bn-text mt-1 text-sm font-medium text-emerald-100">
        {serial !== null ? "এখন এই সিরিয়াল চলছে" : "এখনো কাউকে ডাকা হয়নি"}
      </p>
    </div>
  );
}

/** Gold delay-announcement banner (patient + dashboard views). */
export function NoticeBanner({
  notice,
}: {
  notice: QueueState["notice"];
}) {
  if (!notice) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bn-text rounded-2xl border border-gold-400/60 bg-gradient-to-r from-gold-400 to-gold-500 px-4 py-3 text-amber-950 shadow-card"
      role="status"
    >
      <p className="font-display text-base font-bold">
        📢 ঘোষণা: ডাক্তার আজ {bn(notice.delayMinutes)} মিনিট দেরিতে আসবেন
      </p>
      <p className="text-sm font-medium">{notice.message}</p>
      <p className="mt-0.5 text-xs opacity-80">
        ঘোষণা দেওয়া হয়েছে {formatTime(notice.updatedAt)}-এ
      </p>
    </motion.div>
  );
}

const STATUS_LABEL: Record<string, { text: string; classes: string }> = {
  WAITING: {
    text: "অপেক্ষায়",
    classes: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  },
  IN_ROOM: {
    text: "ভিতরে আছেন",
    classes: "bg-coral-500 text-white",
  },
  DONE: {
    text: "দেখানো শেষ",
    classes: "bg-emerald-600 text-white",
  },
  NO_SHOW: {
    text: "আসেননি",
    classes: "bg-stone-300 text-stone-700 dark:bg-stone-700 dark:text-stone-200",
  },
};

export function StatusPill({ status }: { status: string }) {
  const label = STATUS_LABEL[status] ?? STATUS_LABEL.WAITING;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${label.classes}`}
    >
      {label.text}
    </span>
  );
}

/** One waiting-list row, shared by dashboard and patient views. */
export function WaitingRow({
  patient,
  highlight = false,
  children,
}: {
  patient: PatientDTO;
  highlight?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-card ${
        highlight
          ? "border-gold-400 bg-gold-400/15 ring-2 ring-gold-400/60"
          : "border-emerald-900/5 bg-white dark:border-white/10 dark:bg-white/5"
      }`}
    >
      <span className="font-num flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-lg font-bold text-white shadow-glow">
        {bn(patient.serial)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {patient.name}
          {highlight && (
            <span className="ml-1 text-sm font-bold text-gold-600">(আপনি)</span>
          )}
        </span>
        <span className="bn-text block text-xs text-emerald-900/60 dark:text-emerald-100/60">
          {patient.estimatedWaitMinutes !== null
            ? `আনুমানিক অপেক্ষা ~${bn(patient.estimatedWaitMinutes)} মিনিট`
            : ""}
        </span>
      </span>
      {children}
    </motion.li>
  );
}
