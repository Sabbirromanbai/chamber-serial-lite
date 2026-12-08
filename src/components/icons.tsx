"use client";

/**
 * Chamber Serial Lite — colourful icon set.
 *
 * Every icon is a hand-built multi-colour SVG in the emerald / gold /
 * coral palette (no emoji, no monochrome line icons). Icons are drawn
 * on a 24×24 grid with a mix of soft fills and coloured strokes so they
 * stay readable on light cards, dark panels and gradient buttons alike.
 *
 * Animation lives in the wrappers below: `AnimatedIcon` springs icons
 * in on mount, `IconBadge` puts them on a soft tinted tile, and the
 * `float` option adds a calm CSS float (transform only — cheap on
 * low-end Android phones, gentle enough for elderly patients).
 */

import { motion } from "framer-motion";
import type { ReactNode } from "react";

type IconProps = { className?: string };

const E500 = "#10b981";
const E600 = "#059669";
const E700 = "#047857";
const G100 = "#fef3c7";
const G400 = "#fbbf24";
const G500 = "#f59e0b";
const G600 = "#d97706";
const C500 = "#ff6b57";
const C600 = "#f04e36";
const WHITE = "#ffffff";

/* ── Wrappers ──────────────────────────────────────────────────────── */

/** Springs an icon in on mount; optional gentle float afterwards. */
export function AnimatedIcon({
  children,
  className = "",
  delay = 0,
  float = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  float?: boolean;
}) {
  return (
    <motion.span
      initial={{ scale: 0.3, opacity: 0, rotate: -14 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 15, delay }}
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      aria-hidden
    >
      {float ? (
        <span className="icon-float inline-flex">{children}</span>
      ) : (
        children
      )}
    </motion.span>
  );
}

const BADGE_TONES = {
  emerald:
    "bg-emerald-500/15 ring-emerald-600/25 dark:bg-emerald-400/15 dark:ring-emerald-300/25",
  gold: "bg-gold-400/20 ring-gold-600/30 dark:bg-gold-400/15 dark:ring-gold-300/25",
  coral:
    "bg-coral-500/15 ring-coral-600/25 dark:bg-coral-400/15 dark:ring-coral-300/25",
  white: "bg-white/15 ring-white/30",
} as const;

const BADGE_SIZES = {
  sm: "h-9 w-9 rounded-xl",
  md: "h-11 w-11 rounded-2xl",
  lg: "h-14 w-14 rounded-[1.15rem]",
} as const;

/** An icon resting on a soft tinted glass tile with a fine ring. */
export function IconBadge({
  children,
  tone = "emerald",
  size = "md",
  float = false,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof BADGE_TONES;
  size?: keyof typeof BADGE_SIZES;
  float?: boolean;
  delay?: number;
  className?: string;
}) {
  return (
    <AnimatedIcon
      float={float}
      delay={delay}
      className={`shadow-badge ring-1 backdrop-blur ${BADGE_TONES[tone]} ${BADGE_SIZES[size]} ${className}`}
    >
      {children}
    </AnimatedIcon>
  );
}

/* ── Icons ─────────────────────────────────────────────────────────── */

export function StethoscopeIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"
        fill="none"
        stroke={E500}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"
        fill="none"
        stroke={G500}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="20" cy="10" r="2.1" fill={G400} stroke={G600} strokeWidth="1.3" />
      <circle cx="4" cy="2" r="1.25" fill={C500} />
      <circle cx="12" cy="2" r="1.25" fill={C500} />
    </svg>
  );
}

export function MegaphoneIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="m3 11 18-5v12L3 14v-3z"
        fill={C500}
        fillOpacity="0.92"
        stroke={C600}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M16.5 7.25 21 6v12l-4.5-1z" fill={G400} fillOpacity="0.9" />
      <path
        d="M11.6 16.8a3 3 0 1 1-5.8-1.6"
        fill="none"
        stroke={E600}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function UserPlusIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle
        cx="10"
        cy="8"
        r="3.4"
        fill={G100}
        fillOpacity="0.4"
        stroke={E600}
        strokeWidth="1.9"
      />
      <path
        d="M4.5 20c.7-3.4 2.9-5.2 5.5-5.2 1.1 0 2.1.3 3 .8"
        fill="none"
        stroke={E600}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M18.8 9.6v5M16.3 12.1h5"
        stroke={G500}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BellIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M3.4 5.4a9 9 0 0 0-1 3.2M20.6 5.4a9 9 0 0 1 1 3.2"
        fill="none"
        stroke={E500}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0c0 4.3 1.8 5.7 1.8 5.7H4.4s1.8-1.4 1.8-5.7"
        fill={G400}
        stroke={G600}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="3.4" r="1.3" fill={E500} />
      <circle cx="12" cy="19.2" r="1.7" fill={C500} />
    </svg>
  );
}

export function SlidersIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M3 7h9M18.5 7H21M3 12h3.5M12.5 12H21M3 17h10.5M19.5 17H21"
        stroke={E600}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="15" cy="7" r="2.3" fill={G400} stroke={G600} strokeWidth="1.3" />
      <circle cx="9" cy="12" r="2.3" fill={C500} stroke={C600} strokeWidth="1.3" />
      <circle cx="16.5" cy="17" r="2.3" fill={E500} stroke={E700} strokeWidth="1.3" />
    </svg>
  );
}

export function PauseIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="6.4" y="5" width="3.7" height="14" rx="1.85" fill={G400} stroke={G600} strokeWidth="1.2" />
      <rect x="13.9" y="5" width="3.7" height="14" rx="1.85" fill={C500} stroke={C600} strokeWidth="1.2" />
    </svg>
  );
}

export function PlayIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M9 6.8v10.4c0 .8.9 1.3 1.6.9l8-5.2c.6-.4.6-1.4 0-1.8l-8-5.2c-.7-.4-1.6.1-1.6.9z"
        fill={E500}
        stroke={E600}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="5.2" cy="12" r="1.3" fill={G400} />
    </svg>
  );
}

export function FlagIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M5.5 21.5v-17" stroke={E700} strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M5.5 4.8c4.5-2.4 8 1.8 13 .2v8.6c-5 1.6-8.5-2.6-13-.2z"
        fill={C500}
        stroke={C600}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClipboardIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect
        x="5.5"
        y="4.5"
        width="13"
        height="17"
        rx="2"
        fill={WHITE}
        fillOpacity="0.1"
        stroke={E600}
        strokeWidth="1.9"
      />
      <rect x="9" y="2.3" width="6" height="4.2" rx="1.4" fill={G400} stroke={G600} strokeWidth="1.2" />
      <path d="M8.8 11.2h6.4" stroke={C500} strokeWidth="2" strokeLinecap="round" />
      <path d="M8.8 15.2h4.2" stroke={G600} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" fill={E500} stroke={E700} strokeWidth="1.2" />
      <path
        d="M8.3 12.4l2.5 2.5 4.9-5.4"
        fill="none"
        stroke={WHITE}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function XIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" fill={C500} stroke={C600} strokeWidth="1.2" />
      <path
        d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"
        stroke={WHITE}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function RequeueIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 3.8v10.2m0 0-3.8-3.8M12 14l3.8-3.8"
        fill="none"
        stroke={G600}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 16.8v1.9a1.8 1.8 0 0 0 1.8 1.8h12.4a1.8 1.8 0 0 0 1.8-1.8v-1.9"
        fill="none"
        stroke={E600}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SearchIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle
        cx="11"
        cy="11"
        r="6.8"
        fill={G100}
        fillOpacity="0.35"
        stroke={E600}
        strokeWidth="2.1"
      />
      <path d="M15.8 15.8 20.6 20.6" stroke={G600} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="11" cy="11" r="2.1" fill={C500} />
    </svg>
  );
}

export function ClockIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="8.8" fill={G100} stroke={G600} strokeWidth="1.8" />
      <path
        d="M12 7.4V12l3.4 2.1"
        fill="none"
        stroke={E600}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.4" fill={C500} />
    </svg>
  );
}

export function UsersIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="9.5" cy="9" r="3.2" fill="none" stroke={E600} strokeWidth="1.9" />
      <path
        d="M3.6 19.2c.6-3.1 3-4.8 5.9-4.8 1.5 0 2.9.5 3.9 1.3"
        fill="none"
        stroke={E600}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="17.2" cy="10" r="2.5" fill="none" stroke={G600} strokeWidth="1.9" />
      <path
        d="M16.8 14.6c2 .3 3.4 1.8 3.8 4.2"
        fill="none"
        stroke={G600}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CalendarIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect
        x="3.5"
        y="5"
        width="17"
        height="15.5"
        rx="2.2"
        fill={WHITE}
        fillOpacity="0.08"
        stroke={E600}
        strokeWidth="1.9"
      />
      <path d="M3.5 10h17" stroke={E600} strokeWidth="1.9" />
      <path d="M8 3v3.4M16 3v3.4" stroke={G600} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="8" cy="14" r="1.25" fill={C500} />
      <circle cx="12" cy="14" r="1.25" fill={C500} />
      <circle cx="16" cy="14" r="1.25" fill={C500} />
      <circle cx="8" cy="17.3" r="1.25" fill={G500} />
      <circle cx="12" cy="17.3" r="1.25" fill={E500} />
    </svg>
  );
}

export function PhoneIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"
        fill={E500}
        fillOpacity="0.16"
        stroke={E600}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="19.4" cy="4.4" r="1.4" fill={G400} />
    </svg>
  );
}

export function SparkleIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 3.5l1.8 5.3 5.3 1.8-5.3 1.8L12 17.7l-1.8-5.3L4.9 10.6l5.3-1.8z"
        fill={G400}
        stroke={G600}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M18.6 15.6l.85 2.25 2.25.85-2.25.85-.85 2.25-.85-2.25-2.25-.85 2.25-.85z"
        fill={C500}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeartPulseIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 20.6C6.9 16.7 3.4 13.4 3.4 9.7 3.4 7.1 5.4 5.1 7.9 5.1c1.7 0 3.2.9 4.1 2.3.9-1.4 2.4-2.3 4.1-2.3 2.5 0 4.5 2 4.5 4.6 0 3.7-3.5 7-8.6 10.9z"
        fill={C500}
        stroke={C600}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M6.3 11.8h2.9l1.4-2.4 2.1 3.6 1.4-1.2h3.6"
        fill="none"
        stroke={WHITE}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HourglassIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M5.8 3.2h12.4M5.8 20.8h12.4" stroke={G600} strokeWidth="2.3" strokeLinecap="round" />
      <path
        d="M7 3.2c0 4.5 5 5.6 5 8.8 0 3.2-5 4.3-5 8.8M17 3.2c0 4.5-5 5.6-5 8.8 0 3.2 5 4.3 5 8.8"
        fill="none"
        stroke={E600}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M9.3 5.6h5.4L12 8.1z" fill={C500} />
      <path d="M9.6 18.4h4.8L12 15.9z" fill={G500} />
    </svg>
  );
}

export function MoonIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M19.8 14.6A8.4 8.4 0 1 1 9.4 4.2a6.8 6.8 0 0 0 10.4 10.4z"
        fill={G400}
        stroke={G600}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="17.6" cy="5.4" r="1.3" fill={C500} />
    </svg>
  );
}

export function CopyIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect
        x="8.8"
        y="8.8"
        width="11.4"
        height="11.4"
        rx="2.2"
        fill={G400}
        fillOpacity="0.3"
        stroke={G600}
        strokeWidth="1.9"
      />
      <rect
        x="3.8"
        y="3.8"
        width="11.4"
        height="11.4"
        rx="2.2"
        fill={WHITE}
        fillOpacity="0.12"
        stroke={E600}
        strokeWidth="1.9"
      />
    </svg>
  );
}

export function SaveIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M5.5 4.5h10.8l3.2 3.2v11.8h-14z"
        fill={WHITE}
        fillOpacity="0.08"
        stroke={E600}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M8.5 4.5v4.6h6.6V4.5" fill={G400} stroke={G600} strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="8.3" y="13.4" width="7.4" height="6.1" fill={C500} fillOpacity="0.9" stroke={C600} strokeWidth="1" />
    </svg>
  );
}

export function AlertIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 4.2 21 19.5H3z"
        fill={G400}
        stroke={G600}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M12 10v4.4" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="16.9" r="1.2" fill="#78350f" />
    </svg>
  );
}

export function GradCapIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 4.2 2.8 8.6 12 13l9.2-4.4z"
        fill={E500}
        stroke={E700}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M6.8 10.9v4.3c0 1.6 2.3 3 5.2 3s5.2-1.4 5.2-3v-4.3L12 13.4z"
        fill={G400}
        stroke={G600}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M21.2 8.6v5" stroke={C600} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="21.2" cy="15.2" r="1.1" fill={C500} />
    </svg>
  );
}

export function AwardIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M9.2 13.6 7.4 20.6l4.6-2.4 4.6 2.4-1.8-7"
        fill={C500}
        stroke={C600}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.2" r="5.6" fill={G400} stroke={G600} strokeWidth="1.4" />
      <path
        d="M12 6.3l.9 1.9 2.1.3-1.5 1.5.35 2.1L12 11l-1.85 1.1.35-2.1-1.5-1.5 2.1-.3z"
        fill={WHITE}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CrossBadgeIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" fill={E500} stroke={E700} strokeWidth="1.2" />
      <path d="M12 8.2v7.6M8.2 12h7.6" stroke={WHITE} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="18.6" cy="5.4" r="1.5" fill={G400} stroke={G600} strokeWidth="0.8" />
    </svg>
  );
}

export function PinIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 21.4S5.2 15.6 5.2 10.2a6.8 6.8 0 0 1 13.6 0c0 5.4-6.8 11.2-6.8 11.2z"
        fill={C500}
        stroke={C600}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.2" r="2.6" fill={G100} stroke={G600} strokeWidth="1.2" />
    </svg>
  );
}

export function CameraIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M4 8.5A1.5 1.5 0 0 1 5.5 7h1.7l1.6-2.4a1 1 0 0 1 .83-.45h4.74a1 1 0 0 1 .83.45L16.8 7h1.7A1.5 1.5 0 0 1 20 8.5v8A1.5 1.5 0 0 1 18.5 18h-13A1.5 1.5 0 0 1 4 16.5z"
        fill={E500}
        stroke={E700}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12.2" r="3.4" fill={G100} stroke={G600} strokeWidth="1.3" />
      <circle cx="12" cy="12.2" r="1.4" fill={C500} />
      <circle cx="17.6" cy="9.6" r="0.9" fill={G400} />
    </svg>
  );
}

export function CashIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect
        x="2.5"
        y="6"
        width="19"
        height="12"
        rx="2.5"
        fill={E500}
        stroke={E700}
        strokeWidth="1.2"
      />
      <circle cx="12" cy="12" r="3.1" fill={G100} stroke={G600} strokeWidth="1.2" />
      <circle cx="5.9" cy="9.4" r="1" fill={G400} />
      <circle cx="18.1" cy="14.6" r="1" fill={G400} />
      <path d="M12 10.2v3.6M10.9 11h1.7a1 1 0 0 1 0 2h-1.4" stroke={E700} strokeWidth="1.1" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function BoltIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M13.2 2.8 5 13.4h5.6l-1.7 7.4L17.4 10h-5.8z"
        fill={G400}
        stroke={G600}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ListIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M10 6.5h9.5M10 12h9.5M10 17.5h9.5" stroke={E600} strokeWidth="2" strokeLinecap="round" />
      <circle cx="5.5" cy="6.5" r="1.7" fill={G500} />
      <circle cx="5.5" cy="12" r="1.7" fill={C500} />
      <circle cx="5.5" cy="17.5" r="1.7" fill={E500} />
    </svg>
  );
}

/** Placeholder doctor figure used inside the avatar fallback. */
export function DoctorFigureIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle
        cx="12"
        cy="8.4"
        r="3.6"
        fill={G100}
        stroke={E600}
        strokeWidth="1.8"
      />
      <path
        d="M5 20.4c.8-3.9 3.6-6 7-6s6.2 2.1 7 6"
        fill="none"
        stroke={E600}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M9.4 15.2v.9a2.6 2.6 0 0 0 5.2 0v-.9"
        fill="none"
        stroke={C600}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="16.9" cy="13.6" r="1.4" fill={G400} stroke={G600} strokeWidth="0.9" />
    </svg>
  );
}

export function QrIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" fill={E500} stroke={E700} strokeWidth="1.1" />
      <rect x="6" y="6" width="2" height="2" rx="0.6" fill="#fff" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" fill={G400} stroke={G600} strokeWidth="1.1" />
      <rect x="16" y="6" width="2" height="2" rx="0.6" fill="#fff" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" fill={C500} stroke={C600} strokeWidth="1.1" />
      <rect x="6" y="16" width="2" height="2" rx="0.6" fill="#fff" />
      <rect x="13.5" y="13.5" width="3" height="3" rx="0.9" fill={E600} />
      <rect x="17.5" y="13.5" width="3" height="3" rx="0.9" fill={G500} />
      <rect x="13.5" y="17.5" width="3" height="3" rx="0.9" fill={C500} />
      <rect x="17.5" y="17.5" width="3" height="3" rx="0.9" fill={E500} />
    </svg>
  );
}

export function LogoutIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M13.5 4.5H8a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h5.5"
        fill="none"
        stroke={E600}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M10.5 12H21" stroke={C500} strokeWidth="2" strokeLinecap="round" />
      <path
        d="M17.3 8.3 21 12l-3.7 3.7"
        fill="none"
        stroke={C600}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.3" cy="12" r="1.2" fill={G400} />
    </svg>
  );
}

export function ShieldIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2.6 4.8 5.2v6.1c0 4.6 3 8.4 7.2 10.1 4.2-1.7 7.2-5.5 7.2-10.1V5.2L12 2.6Z"
        fill={G100}
        stroke={G600}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="m8.6 11.8 2.4 2.4 4.4-4.6"
        fill="none"
        stroke={E600}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="5.4" r="1.05" fill={C500} />
    </svg>
  );
}

export function BuildingIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M5 21V5.2A1.7 1.7 0 0 1 6.7 3.5h6.6A1.7 1.7 0 0 1 15 5.2V21"
        fill="none"
        stroke={E600}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M15 9.5h2.8A1.7 1.7 0 0 1 19.5 11.2V21"
        fill="none"
        stroke={G600}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M3 21h18" stroke={C600} strokeWidth="1.9" strokeLinecap="round" />
      <rect x="7.4" y="6.6" width="2.1" height="2.1" rx="0.55" fill={G400} />
      <rect x="10.9" y="6.6" width="2.1" height="2.1" rx="0.55" fill={E500} />
      <rect x="7.4" y="10.6" width="2.1" height="2.1" rx="0.55" fill={E500} />
      <rect x="10.9" y="10.6" width="2.1" height="2.1" rx="0.55" fill={G400} />
      <rect x="9.2" y="15.4" width="2.6" height="5.6" rx="0.7" fill={C500} />
    </svg>
  );
}
