"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { PatientDTO, QueueState } from "@/lib/queue";
import { bn, formatTime } from "@/lib/format";
import {
  AnimatedIcon,
  AwardIcon,
  BellIcon,
  ClockIcon,
  CrossBadgeIcon,
  DoctorFigureIcon,
  GradCapIcon,
  IconBadge,
  PinIcon,
  SparkleIcon,
  StethoscopeIcon,
} from "./icons";

/** Pulsing green "live" dot used in headers. */
export function LiveDot() {
  return (
    <span className="relative flex h-3 w-3">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white/70" />
    </span>
  );
}

/**
 * The giant now-serving serial — stadium scoreboard treatment: a deep
 * panel, a breathing gold halo, lit digits and a spring pop on change.
 */
export function GiantSerial({ serial }: { serial: number | null }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center">
        <div
          className="halo-breathe pointer-events-none absolute h-40 w-40 rounded-full bg-gold-400/25 blur-3xl sm:h-52 sm:w-52"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute h-28 w-28 rounded-full border border-white/15 sm:h-40 sm:w-40"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute h-40 w-40 rounded-full border border-dashed border-gold-300/25 sm:h-56 sm:w-56"
          aria-hidden
        />
        <motion.div
          key={serial ?? "none"}
          initial={{ scale: 0.45, opacity: 0, rotate: -5 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16 }}
          className="scoreboard-num font-num relative px-6 py-2 text-[7.5rem] font-extrabold leading-none text-white sm:text-[10rem]"
        >
          {serial !== null ? bn(serial) : "—"}
        </motion.div>
      </div>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.1 }}
        className="mt-1 h-1.5 w-32 rounded-full bg-gradient-to-r from-transparent via-gold-400 to-transparent"
        aria-hidden
      />
      <p className="bn-text mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-100">
        <SparkleIcon className="h-4 w-4" />
        {serial !== null ? "এখন এই সিরিয়াল চলছে" : "এখনো কাউকে ডাকা হয়নি"}
      </p>
    </div>
  );
}

/** Gold delay-announcement banner with animated bell and a sheen sweep. */
export function NoticeBanner({
  notice,
}: {
  notice: QueueState["notice"];
}) {
  if (!notice) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 20 }}
      className="bn-text relative overflow-hidden rounded-3xl border border-gold-300/70 bg-gradient-to-br from-gold-300 via-gold-400 to-gold-500 px-4 py-3.5 text-amber-950 shadow-glow-gold"
      role="status"
    >
      <div
        className="banner-sheen pointer-events-none absolute inset-y-0 w-1/3 bg-white/25 blur-md"
        aria-hidden
      />
      <div className="relative flex items-start gap-3">
        <IconBadge tone="white" size="sm" float className="bg-white/25 ring-white/50">
          <BellIcon className="h-5 w-5" />
        </IconBadge>
        <div className="min-w-0">
          <p className="font-display text-base font-bold leading-snug">
            ঘোষণা: ডাক্তার আজ {bn(notice.delayMinutes)} মিনিট দেরিতে আসবেন
          </p>
          <p className="text-sm font-medium">{notice.message}</p>
          <p className="mt-0.5 text-xs font-medium opacity-75">
            ঘোষণা দেওয়া হয়েছে {formatTime(notice.updatedAt)}-এ
          </p>
        </div>
      </div>
    </motion.div>
  );
}

const STATUS_LABEL: Record<string, { text: string; dot: string; classes: string }> = {
  WAITING: {
    text: "অপেক্ষায়",
    dot: "bg-emerald-500",
    classes:
      "bg-emerald-100 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-emerald-300/25",
  },
  IN_ROOM: {
    text: "ভিতরে আছেন",
    dot: "bg-white",
    classes: "bg-coral-500 text-white ring-coral-600/30",
  },
  DONE: {
    text: "দেখানো শেষ",
    dot: "bg-white",
    classes: "bg-emerald-600 text-white ring-emerald-700/30",
  },
  NO_SHOW: {
    text: "আসেননি",
    dot: "bg-stone-500 dark:bg-stone-300",
    classes:
      "bg-stone-200 text-stone-700 ring-stone-500/20 dark:bg-stone-700 dark:text-stone-200 dark:ring-stone-400/25",
  },
};

export function StatusPill({ status }: { status: string }) {
  const label = STATUS_LABEL[status] ?? STATUS_LABEL.WAITING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${label.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${label.dot}`} aria-hidden />
      {label.text}
    </span>
  );
}

/**
 * One waiting-list row, shared by dashboard and patient views.
 * `showDetails` (dashboard only) adds the visit reason + age under the
 * name — the public patient page never prints reasons (health privacy).
 */
export function WaitingRow({
  patient,
  highlight = false,
  showDetails = false,
  children,
}: {
  patient: PatientDTO;
  highlight?: boolean;
  showDetails?: boolean;
  children?: React.ReactNode;
}) {
  const detailText = showDetails
    ? [
        patient.reason,
        patient.age !== null ? `বয়স ${bn(patient.age)}` : null,
      ]
        .filter((x): x is string => Boolean(x))
        .join(" • ")
    : "";
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-card ${
        highlight
          ? "border-gold-400/80 bg-gradient-to-r from-gold-400/25 via-gold-300/15 to-white ring-2 ring-gold-400/50 dark:from-gold-400/20 dark:via-gold-400/5 dark:to-white/5"
          : "border-emerald-900/5 bg-white dark:border-white/10 dark:bg-white/[0.06]"
      }`}
    >
      <span className="font-num shadow-badge flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-700 text-lg font-bold text-white ring-1 ring-white/40">
        {bn(patient.serial)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {patient.name}
          {highlight && (
            <span className="ml-1 text-sm font-bold text-gold-700 dark:text-gold-300">
              (আপনি)
            </span>
          )}
        </span>
        {patient.estimatedWaitMinutes !== null && (
          <span className="bn-text flex items-center gap-1 text-xs text-emerald-900/60 dark:text-emerald-100/60">
            <ClockIcon className="h-3.5 w-3.5 shrink-0" />
            আনুমানিক অপেক্ষা ~{bn(patient.estimatedWaitMinutes)} মিনিট
          </span>
        )}
        {detailText && (
          <span className="bn-text block truncate text-xs font-semibold text-coral-700 dark:text-coral-300">
            {detailText}
          </span>
        )}
      </span>
      {children}
    </motion.li>
  );
}

/**
 * Doctor photo with a graceful fallback: if no photo URL is set (or the
 * image fails to load) a premium gradient avatar with the doctor figure
 * icon is shown instead — never a broken-image glyph.
 */
export function DoctorAvatar({
  photoUrl,
  size = "lg",
}: {
  photoUrl: string | null;
  size?: "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const dims =
    size === "lg"
      ? "h-24 w-24 rounded-[1.6rem] sm:h-28 sm:w-28"
      : "h-16 w-16 rounded-3xl";
  const showPhoto = Boolean(photoUrl) && !failed;
  return (
    <div
      className={`relative shrink-0 overflow-hidden shadow-badge ring-2 ring-gold-300/70 ${dims} ${
        showPhoto
          ? "bg-emerald-100 dark:bg-white/10"
          : "bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800"
      }`}
    >
      {showPhoto ? (
        // Plain <img>: the URL is assistant-entered and arbitrary, so the
        // Next image optimiser's remote allow-list would reject it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl ?? ""}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center">
          <DoctorFigureIcon className={size === "lg" ? "h-14 w-14" : "h-9 w-9"} />
        </span>
      )}
      <span
        className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-500 shadow-badge ring-2 ring-white/80 dark:ring-emerald-950/60"
        aria-hidden
      >
        <StethoscopeIcon className="h-4 w-4" />
      </span>
    </div>
  );
}

/** The profile fields DoctorProfileCard renders (DoctorDTO fits). */
export interface DoctorProfile {
  name: string;
  degrees: string | null;
  specialty: string | null;
  experience: string | null;
  photoUrl: string | null;
}

/**
 * Premium doctor profile card — photo, name, degrees, specialty,
 * experience and chamber address. Shown at the top of the patient
 * page and (compact) on the homepage.
 */
export function DoctorProfileCard({
  doctor,
  chamberAddress,
  compact = false,
}: {
  doctor: DoctorProfile;
  chamberAddress?: string | null;
  compact?: boolean;
}) {
  const facts: { icon: React.ReactNode; text: string }[] = [];
  if (doctor.degrees)
    facts.push({ icon: <GradCapIcon />, text: doctor.degrees });
  if (doctor.specialty)
    facts.push({ icon: <CrossBadgeIcon />, text: doctor.specialty });
  if (doctor.experience)
    facts.push({ icon: <AwardIcon />, text: doctor.experience });
  if (chamberAddress)
    facts.push({ icon: <PinIcon />, text: chamberAddress });

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 18 }}
      className="relative overflow-hidden rounded-[2rem] border border-white/50 bg-white/80 p-4 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07] sm:p-5"
      aria-label="ডাক্তারের পরিচিতি"
    >
      <div
        className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-gold-400/20 blur-2xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-14 -left-8 h-32 w-32 rounded-full bg-emerald-400/20 blur-2xl"
        aria-hidden
      />
      <div className="relative flex items-center gap-4">
        <AnimatedIcon float>
          <DoctorAvatar photoUrl={doctor.photoUrl} size={compact ? "md" : "lg"} />
        </AnimatedIcon>
        <div className="min-w-0 flex-1">
          <p className="bn-text flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            <StethoscopeIcon className="h-4 w-4" />
            আপনার ডাক্তার
          </p>
          <h2 className="font-display mt-0.5 truncate text-2xl font-extrabold leading-tight text-emerald-950 dark:text-white sm:text-[1.7rem]">
            {doctor.name}
          </h2>
          {doctor.specialty && (
            <p className="bn-text font-semibold text-coral-600 dark:text-coral-400">
              {doctor.specialty}
            </p>
          )}
          {doctor.degrees && (
            <p className="bn-text text-sm font-medium text-emerald-900/70 dark:text-emerald-100/70">
              {doctor.degrees}
            </p>
          )}
        </div>
      </div>
      {facts.length > 0 && (
        <div className="relative mt-3.5 flex flex-wrap gap-1.5">
          {facts.map((fact, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 260, damping: 16 }}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/10 px-3 py-1 text-[0.8rem] font-semibold text-emerald-900 ring-1 ring-emerald-600/15 dark:bg-white/10 dark:text-emerald-50 dark:ring-white/15"
            >
              <span className="inline-flex shrink-0 [&>svg]:h-[1.1rem] [&>svg]:w-[1.1rem]">
                {fact.icon}
              </span>
              {fact.text}
            </motion.span>
          ))}
        </div>
      )}
    </motion.section>
  );
}

/**
 * Tasteful empty state: a softly layered medallion with a floating
 * colourful icon — never a blank grey box.
 */
export function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center px-4 py-6 text-center"
    >
      <div className="relative flex items-center justify-center">
        <div
          className="absolute h-24 w-24 rounded-full bg-gradient-to-br from-emerald-400/20 via-gold-400/20 to-coral-400/20 blur-md"
          aria-hidden
        />
        <div
          className="absolute h-[4.7rem] w-[4.7rem] rounded-full border border-dashed border-emerald-600/25 dark:border-emerald-300/25"
          aria-hidden
        />
        <IconBadge tone="gold" size="lg" float className="relative">
          {icon}
        </IconBadge>
      </div>
      <p className="bn-text mt-3.5 font-semibold text-emerald-950 dark:text-emerald-50">
        {title}
      </p>
      {subtitle && (
        <p className="bn-text mt-0.5 max-w-[16rem] text-sm text-emerald-900/60 dark:text-emerald-100/60">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
