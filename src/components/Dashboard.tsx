"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import type { DoctorDTO, QueueState } from "@/lib/queue";
import { fetcher, sendJson, stateSwrConfig } from "@/lib/client";
import { logoutEverywhere } from "@/lib/logout";
import { fileToImageDataUrl } from "@/lib/image";
import AccountsPanel from "./AccountsPanel";
import ProfileMenu from "./ProfileMenu";
import { bn, dhakaTodayPretty, formatTime } from "@/lib/format";
import {
  CLAIM_METHODS,
  findPackage,
  PACKAGES,
  PAYMENT_NUMBER,
} from "@/lib/pricing";
import { normalizeDigits } from "@/lib/search";
import {
  BKASH_LOGO_URI,
  NAGAD_LOGO_URI,
  ROCKET_LOGO_URI,
} from "@/lib/payment-logos";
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
  CameraIcon,
  CashIcon,
  CheckIcon,
  ClipboardIcon,
  CopyIcon,
  CrossBadgeIcon,
  DoctorFigureIcon,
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

/** The signed-in viewer, from /api/me (null user = legacy/open mode). */
interface MeResponse {
  authConfigured: boolean;
  legacyMode: boolean;
  /** The viewer's own chamber subscription (null = SUPER_ADMIN / no user). */
  subscription: {
    plan: string;
    subEndsAt: string | null;
    daysLeft: number | null;
    expired: boolean;
  } | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    chamberId: string | null;
    doctorId: string | null;
  } | null;
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  OWNER: "Owner (মালিক)",
  STAFF: "Staff (রিসেপশন)",
  DOCTOR: "Doctor (ডাক্তার)",
};

/** Small JSON fetcher for the /api/me and /api/accounts endpoints. */
async function jsonFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error ?? "লোড করা যায়নি।",
    );
  }
  return data as T;
}

/**
 * Inputs must LOOK like inputs (owner's rule): a clear 2px border, a
 * solid background and an inset shadow, so a box never blends into
 * the glass card behind it.
 */
const inputCls =
  "w-full rounded-2xl border-2 border-emerald-900/25 bg-white px-3.5 py-2.5 text-base text-emerald-950 shadow-[inset_0_2px_5px_rgba(4,47,46,0.10)] outline-none transition placeholder:text-emerald-900/35 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/25 dark:border-white/30 dark:bg-white/15 dark:text-white dark:placeholder:text-white/40";

const selectCls = `${inputCls} appearance-none pr-10`;

const cardCls =
  "relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-4 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07] sm:p-5";

const labelCls =
  "mb-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-950 dark:text-emerald-50 [&>svg]:h-[1.05rem] [&>svg]:w-[1.05rem]";

/**
 * Doctor photo picker: upload from a file (shrunk in the browser and
 * stored as a data URL) or paste an image link. Shows a live preview;
 * with no photo the patient page falls back to a placeholder avatar.
 */
function DoctorPhotoField({
  value,
  onChange,
  onError,
}: {
  value: string;
  onChange: (next: string) => void;
  onError: (message: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const isUpload = value.startsWith("data:");

  async function pick(file: File | undefined) {
    if (!file) return;
    setPicking(true);
    onError("");
    try {
      onChange(await fileToImageDataUrl(file, 320));
    } catch (err) {
      onError(err instanceof Error ? err.message : "ছবি আপলোড করা যায়নি।");
    } finally {
      setPicking(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <span className={labelCls}>
        <CameraIcon />
        ডাক্তারের ছবি
      </span>
      <div className="flex items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt="ডাক্তারের ছবি"
            className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-emerald-500/40"
          />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 ring-2 ring-emerald-500/30">
            <DoctorFigureIcon className="h-9 w-9" />
          </span>
        )}
        <div className="flex flex-col items-start gap-1.5">
          <button
            type="button"
            disabled={picking}
            onClick={() => fileRef.current?.click()}
            className="shadow-glow font-display inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 active:scale-95 disabled:opacity-40"
          >
            <CameraIcon className="h-5 w-5" />
            {picking ? "ছবি তৈরি হচ্ছে…" : value ? "ছবি বদলান" : "ছবি আপলোড করুন"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="text-sm font-semibold text-rose-600 underline-offset-2 transition hover:underline dark:text-rose-300"
            >
              ছবি সরিয়ে দিন
            </button>
          )}
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void pick(e.target.files?.[0])}
        aria-label="ফাইল থেকে ডাক্তারের ছবি আপলোড"
      />
      <input
        className={`${inputCls} mt-2.5`}
        placeholder="অথবা ছবির লিংক (URL) দিন"
        value={isUpload ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="url"
        aria-label="ডাক্তারের ছবির লিংক"
      />
      {isUpload && (
        <p className="bn-text mt-1 text-xs text-emerald-900/55 dark:text-emerald-100/55">
          ফাইল থেকে ছবি আপলোড করা হয়েছে — সেভ করলেই ছবিটা দেখা যাবে।
        </p>
      )}
    </div>
  );
}

/** The dashboard's sections — one open at a time, never a long mess.
 *  Billing is its OWN section (owner's rule, 2026-12-09) — it must
 *  not hide inside Settings. */
type DashView =
  | "queue"
  | "add"
  | "notice"
  | "doctors"
  | "settings"
  | "billing"
  | "accounts";

/** Little chevron for the custom-styled <select> boxes. */
function SelectChevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 opacity-60"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export default function Dashboard() {
  const { data, error, mutate } = useSWR<QueueState>("/api/state", fetcher, {
    refreshInterval: 4000,
    ...stateSwrConfig,
  });
  const { data: me } = useSWR<MeResponse>("/api/me", jsonFetcher);

  // Role-based display (the API routes enforce the same rules on the
  // server). No viewer (legacy/open mode) = the historical full access.
  const viewer = me?.user ?? null;
  const isDoctorView = viewer?.role === "DOCTOR";
  const canWorkQueue =
    !viewer ||
    viewer.role === "SUPER_ADMIN" ||
    viewer.role === "OWNER" ||
    viewer.role === "STAFF";
  const canManage =
    !viewer || viewer.role === "SUPER_ADMIN" || viewer.role === "OWNER";

  const [view, setView] = useState<DashView>("queue");
  // Expired chamber: the Owner may swap the renewal screen for the
  // billing section (the only screen still reachable while expired).
  const [showBilling, setShowBilling] = useState(false);
  const [busy, setBusy] = useState<string>("");
  const [actionError, setActionError] = useState<string>("");
  const [copied, setCopied] = useState(false);

  // Chamber settings form (filled once when data first arrives)
  const [chamberName, setChamberName] = useState("");
  const [chamberAddress, setChamberAddress] = useState("");
  const settingsInit = useRef(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);

  // Which doctor's queue is on screen
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(
    null,
  );

  // Add-doctor form (collapsed until the button is tapped)
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [newDocDegrees, setNewDocDegrees] = useState("");
  const [newDocSpecialty, setNewDocSpecialty] = useState("");
  const [newDocExperience, setNewDocExperience] = useState("");
  const [newDocPhotoUrl, setNewDocPhotoUrl] = useState("");
  const [newDocAvg, setNewDocAvg] = useState("10");

  /** Small top toast — the dashboard's standard success feedback. */
  function showToast(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3500);
  }

  // Add-patient form — the doctor is picked from the dropdown here,
  // independent of (but kept in sync with) the queue tab.
  const [formDoctorId, setFormDoctorId] = useState<string | null>(null);
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientReason, setPatientReason] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [lastAdded, setLastAdded] = useState<number | null>(null);

  // Notice form — scope "" means the whole chamber (all doctors).
  const [noticeScope, setNoticeScope] = useState<string>("");
  const [delay, setDelay] = useState(30);
  const [noticeMessage, setNoticeMessage] = useState("");

  useEffect(() => {
    if (data && !settingsInit.current) {
      settingsInit.current = true;
      setChamberName(data.settings.chamberName);
      setChamberAddress(data.settings.chamberAddress ?? "");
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
        chamberName,
        chamberAddress,
      });
      await mutate(next, { revalidate: false });
      // Saved — reset every input box, as the staff expect after a save.
      // The saved values come back into the boxes on the next page load.
      setChamberName("");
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

  /** Add a new doctor, then jump straight to their (empty) queue. */
  async function addDoctor() {
    setBusy("add-doctor");
    setActionError("");
    try {
      const next = await sendJson("/api/doctors", "POST", {
        name: newDocName,
        degrees: newDocDegrees,
        specialty: newDocSpecialty,
        experience: newDocExperience,
        photoUrl: newDocPhotoUrl,
        avgMinutesPerPatient: Number(newDocAvg),
      });
      await mutate(next, { revalidate: false });
      const created = next.doctors[next.doctors.length - 1];
      if (created) {
        setSelectedDoctorId(created.id);
        setFormDoctorId(created.id);
      }
      setNewDocName("");
      setNewDocDegrees("");
      setNewDocSpecialty("");
      setNewDocExperience("");
      setNewDocPhotoUrl("");
      setNewDocAvg("10");
      setShowAddDoctor(false);
      showToast("নতুন ডাক্তার যোগ হয়েছে।");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "কাজটি করা যায়নি।",
      );
    } finally {
      setBusy("");
    }
  }

  async function logout() {
    // Both sign-out paths, always — a surviving session cookie
    // would bounce the next visitor of /login straight back in.
    await logoutEverywhere();
    window.location.href = "/";
  }

  // Subscription expired → the whole dashboard is replaced by the
  // renewal screen (the API routes answer 403 as well; this is the
  // human-readable half). Signed-in accounts read their own chamber
  // status from /api/me; legacy/open mode runs the default chamber,
  // whose status rides on the queue state.
  const expiredEndsAt = viewer
    ? me?.subscription?.expired
      ? me.subscription.subEndsAt
      : undefined
    : data?.subscription.expired
      ? data.subscription.subEndsAt
      : undefined;
  if (expiredEndsAt !== undefined) {
    // Billing is the one thing an expired Owner may still open —
    // paying is how the chamber comes back. Staff / Doctor accounts
    // only get the renewal notice (billing is the owner's business).
    const canPay = !viewer || viewer.role === "OWNER";
    if (canPay && showBilling) {
      return (
        <div className="mx-auto w-full max-w-2xl px-4 pb-14">
          <button
            type="button"
            onClick={() => setShowBilling(false)}
            className="bn-text mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-white/60 px-4 py-2 text-sm font-semibold text-emerald-700 backdrop-blur transition hover:bg-emerald-600 hover:text-white dark:bg-white/5 dark:text-emerald-200"
          >
            ← পেছনে যান
          </button>
          <BillingSection />
        </div>
      );
    }
    return (
      <SubscriptionExpiredScreen
        subEndsAt={expiredEndsAt}
        onLogout={logout}
        onPay={canPay ? () => setShowBilling(true) : undefined}
      />
    );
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

  // A DOCTOR account only ever sees their own queue.
  const visibleDoctors = isDoctorView
    ? data.doctors.filter((d) => d.id === viewer?.doctorId)
    : data.doctors;

  // The doctor whose queue is on screen (selected tab, else the first).
  const doctor =
    visibleDoctors.find((d) => d.id === selectedDoctorId) ??
    visibleDoctors[0] ??
    data.doctors[0];

  // The doctor the add-patient form will file under (dropdown choice,
  // kept in step with the queue tab until the form picks another).
  const formDoctor =
    visibleDoctors.find((d) => d.id === (formDoctorId ?? doctor.id)) ??
    doctor;

  // The notice the form is editing right now (its scope's live one).
  const scopeNotice =
    noticeScope === ""
      ? data.notice
      : (data.doctors.find((d) => d.id === noticeScope)?.notice ?? null);

  /** Pick a queue tab — the add-patient dropdown follows along. */
  function pickDoctor(id: string) {
    setSelectedDoctorId(id);
    setFormDoctorId(id);
  }

  /** Switch the notice scope and prefill the form from its notice. */
  function pickScope(scope: string, doctorsNow: DoctorDTO[]) {
    setNoticeScope(scope);
    const existing =
      scope === ""
        ? data?.notice
        : (doctorsNow.find((d) => d.id === scope)?.notice ?? null);
    setDelay(existing?.delayMinutes ?? 30);
    setNoticeMessage(existing?.message ?? "");
  }

  const summaryText = [
    `📋 ${data.settings.chamberName} — দিনের হিসাব`,
    `${doctor.name}`,
    `মোট রোগী: ${bn(doctor.counts.total)} জন`,
    `দেখানো হয়েছে: ${bn(doctor.counts.done)} জন`,
    `আসেননি: ${bn(doctor.counts.noShow)} জন`,
    `অপেক্ষায় ছিলেন: ${bn(doctor.counts.waiting)} জন`,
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

  // Sections this viewer may open (server enforces the same rules).
  const navItems: { key: DashView; label: string; icon: React.ReactNode }[] = [
    {
      key: "queue",
      label: "সিরিয়াল",
      icon: <ListIcon className="h-6 w-6" />,
    },
    ...(canWorkQueue
      ? [
          {
            key: "add" as DashView,
            label: "নতুন রোগী",
            icon: <UserPlusIcon className="h-6 w-6" />,
          },
          {
            key: "notice" as DashView,
            label: "ঘোষণা",
            icon: <BellIcon className="h-6 w-6" />,
          },
        ]
      : []),
    ...(canManage
      ? [
          {
            key: "doctors" as DashView,
            label: "ডাক্তারগণ",
            icon: <StethoscopeIcon className="h-6 w-6" />,
          },
          {
            key: "settings" as DashView,
            label: "সেটিংস",
            icon: <SlidersIcon className="h-6 w-6" />,
          },
          {
            key: "billing" as DashView,
            label: "বিলিং",
            icon: <CashIcon className="h-6 w-6" />,
          },
        ]
      : []),
    ...(canManage && me?.authConfigured
      ? [
          {
            key: "accounts" as DashView,
            label: "অ্যাকাউন্ট",
            icon: <UsersIcon className="h-6 w-6" />,
          },
        ]
      : []),
  ];
  const activeView = navItems.some((n) => n.key === view) ? view : "queue";

  // Subscription status banner — always at the top for the chamber's
  // own people (Owner/Staff; legacy/open mode runs the default
  // chamber, whose status rides on the queue state). SUPER_ADMIN has
  // no chamber subscription and DOCTOR accounts don't see billing.
  // An expired chamber never gets here — the renewal screen above
  // has already replaced the dashboard.
  const bannerSub = viewer ? me?.subscription : data.subscription;
  const showSubBanner =
    bannerSub != null &&
    (!viewer || viewer.role === "OWNER" || viewer.role === "STAFF");

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-4 lg:flex lg:items-start lg:gap-5">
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

      {/* ── Sidebar (PC) — one tidy menu, sections on tap ── */}
      <aside className="sticky top-4 mt-4 hidden w-60 shrink-0 lg:block">
        <div className={cardCls}>
          <p className="font-display px-1 text-sm font-extrabold uppercase tracking-wide text-emerald-900/50 dark:text-emerald-100/50">
            মেনু
          </p>
          <nav className="mt-2.5 space-y-1.5" aria-label="ড্যাশবোর্ড মেনু">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                aria-current={activeView === item.key ? "page" : undefined}
                className={`font-display flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-[0.95rem] font-bold transition active:scale-[0.98] ${
                  activeView === item.key
                    ? "shadow-glow bg-gradient-to-r from-emerald-500 to-teal-600 text-white ring-1 ring-white/30"
                    : "text-emerald-900 hover:bg-emerald-600/10 dark:text-emerald-50 dark:hover:bg-white/10"
                }`}
              >
                {item.icon}
                {item.label}
                {item.key === "queue" && doctor.counts.waiting > 0 && (
                  <span
                    className={`font-num ml-auto rounded-full px-2 py-0.5 text-xs font-extrabold ${
                      activeView === "queue"
                        ? "bg-white/20 text-white"
                        : "bg-emerald-600/10 text-emerald-700 dark:text-emerald-200"
                    }`}
                  >
                    {bn(doctor.counts.waiting)}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="mt-4 space-y-1.5 border-t border-dashed border-emerald-900/10 pt-3 dark:border-white/10">
            <a
              href="/poster"
              className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-amber-700 transition hover:bg-gold-400/20 dark:text-gold-300"
            >
              <QrIcon className="h-5 w-5" />
              QR পোস্টার প্রিন্ট
            </a>
            <Link
              href="/patient"
              className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-600/10 dark:text-emerald-100"
            >
              <ListIcon className="h-5 w-5" />
              রোগীদের লাইভ পেজ
            </Link>
          </div>
        </div>
      </aside>

      {/* ── Main column ─────────────────────────────── */}
      <div
        className={`min-w-0 flex-1 lg:pb-14 ${navItems.length > 1 ? "pb-28" : "pb-10"}`}
      >
        {/* Slim top bar — chamber, viewer, logout */}
        <div className="mt-3 flex items-center gap-2.5">
          <IconBadge tone="emerald" size="sm">
            <StethoscopeIcon className="h-5 w-5" />
          </IconBadge>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-display truncate text-lg font-extrabold">
              {data.settings.chamberName}
            </p>
            <p className="flex items-center gap-1.5 truncate text-xs font-medium text-emerald-900/60 dark:text-emerald-100/60">
              <LiveDot />
              <span>
                লাইভ • {dhakaTodayPretty()}
                {viewer &&
                  ` • ${viewer.name} (${ROLE_LABELS[viewer.role] ?? viewer.role})`}
              </span>
            </p>
          </div>
          {viewer ? (
            <ProfileMenu />
          ) : (
            data.authEnabled && (
              <button
                onClick={() => void logout()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-coral-500/10 px-3 py-1.5 text-xs font-bold text-coral-600 ring-1 ring-coral-500/30 transition hover:bg-coral-500 hover:text-white dark:text-coral-300"
              >
                <LogoutIcon className="h-4 w-4" />
                লগআউট
              </button>
            )
          )}
        </div>

        {showSubBanner && bannerSub && (
          <SubscriptionBanner
            plan={bannerSub.plan}
            subEndsAt={bannerSub.subEndsAt}
            daysLeft={bannerSub.daysLeft}
          />
        )}

        {actionError && (
          <Banner
            icon={<AlertIcon className="h-5 w-5 shrink-0" />}
            text={actionError}
            danger
          />
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {activeView === "queue" && (
              <>
                {/* ── Stats header ─────────────────────── */}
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
                    <p className="bn-text truncate text-emerald-100">
                      {doctor.name}
                      {doctor.specialty && <> • {doctor.specialty}</>}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <StatTile
                        icon={<UsersIcon className="h-6 w-6" />}
                        label="মোট রোগী"
                        value={doctor.counts.total}
                        delay={0.05}
                      />
                      <StatTile
                        icon={<HourglassIcon className="h-6 w-6" />}
                        label="অপেক্ষায়"
                        value={doctor.counts.waiting}
                        delay={0.12}
                      />
                      <StatTile
                        icon={<CheckIcon className="h-6 w-6" />}
                        label="দেখানো শেষ"
                        value={doctor.counts.done}
                        delay={0.19}
                      />
                      <StatTile
                        icon={<XIcon className="h-6 w-6" />}
                        label="আসেননি"
                        value={doctor.counts.noShow}
                        delay={0.26}
                      />
                    </div>
                  </div>
                </motion.header>

                {/* ── Doctor tabs ──────────────────────── */}
                <div
                  className="mt-4 flex flex-wrap gap-2"
                  role="tablist"
                  aria-label="ডাক্তার বেছে নিন"
                >
                  {visibleDoctors.map((d) => (
                    <button
                      key={d.id}
                      role="tab"
                      aria-selected={d.id === doctor.id}
                      onClick={() => pickDoctor(d.id)}
                      className={`font-display inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${
                        d.id === doctor.id
                          ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-glow ring-white/30"
                          : "bg-white/70 text-emerald-800 ring-emerald-900/10 backdrop-blur hover:bg-white dark:bg-white/10 dark:text-emerald-100 dark:ring-white/15"
                      }`}
                    >
                      <StethoscopeIcon className="h-4 w-4" />
                      {d.name}
                      <span
                        className={`font-num rounded-full px-2 py-0.5 text-xs font-extrabold ${
                          d.id === doctor.id
                            ? "bg-white/20 text-white"
                            : "bg-emerald-600/10 text-emerald-700 dark:text-emerald-200"
                        }`}
                      >
                        {bn(d.counts.waiting)} অপেক্ষায়
                      </span>
                    </button>
                  ))}
                </div>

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

                <div className="mt-4">
                  <NoticeBanner notice={doctor.notice ?? data.notice} />
                </div>

                {/* ── Now serving + call next ──────────── */}
                <section className={`${cardCls} mt-4`}>
                  {doctor.nowServing ? (
                    <div className="flex items-center gap-3">
                      <motion.span
                        key={doctor.nowServing.id}
                        initial={{ scale: 0.6, rotate: -6 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 260, damping: 15 }}
                        className="font-num shadow-glow-coral flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-coral-400 to-coral-600 text-2xl font-extrabold text-white ring-1 ring-white/40"
                      >
                        {bn(doctor.nowServing.serial)}
                      </motion.span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-bold">
                          {doctor.nowServing.name}
                        </p>
                        <p className="bn-text text-sm text-emerald-900/60 dark:text-emerald-100/60">
                          ভিতরে আছেন • ডাকা হয়েছে {formatTime(doctor.nowServing.calledAt)}
                          {doctor.nowServing.reason && (
                            <> • {doctor.nowServing.reason}</>
                          )}
                          {doctor.nowServing.age !== null && (
                            <> • বয়স {bn(doctor.nowServing.age)}</>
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

                  {canWorkQueue && (
                    <>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        whileHover={{ scale: 1.01 }}
                        disabled={
                          busy !== "" ||
                          data.isPaused ||
                          data.ended ||
                          (!doctor.nowServing && doctor.waiting.length === 0)
                        }
                        onClick={() =>
                          void run("call", () =>
                            sendJson("/api/call-next", "POST", { doctorId: doctor.id }),
                          )
                        }
                        className="font-display shadow-glow mt-4 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 py-4 text-xl font-extrabold text-white ring-1 ring-white/30 transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <MegaphoneIcon className="h-7 w-7" />
                        {busy === "call" ? "ডাকা হচ্ছে…" : "পরের জনকে ডাকুন"}
                      </motion.button>

                      {doctor.nowServing && (
                        <div className="mt-3 flex gap-2">
                          <ActionButton
                            label="হয়ে গেছে"
                            icon={<CheckIcon className="h-5 w-5" />}
                            tone="emerald"
                            busy={busy === `done-${doctor.nowServing.id}`}
                            onClick={() =>
                              void run(`done-${doctor.nowServing!.id}`, () =>
                                sendJson(`/api/patients/${doctor.nowServing!.id}`, "POST", {
                                  action: "done",
                                }),
                              )
                            }
                          />
                          <ActionButton
                            label="আসেননি"
                            icon={<XIcon className="h-5 w-5" />}
                            tone="coral"
                            busy={busy === `noshow-${doctor.nowServing.id}`}
                            onClick={() =>
                              void run(`noshow-${doctor.nowServing!.id}`, () =>
                                sendJson(`/api/patients/${doctor.nowServing!.id}`, "POST", {
                                  action: "no-show",
                                }),
                              )
                            }
                          />
                          <ActionButton
                            label="পেছনে দিন"
                            icon={<RequeueIcon className="h-5 w-5" />}
                            tone="gold"
                            busy={busy === `requeue-${doctor.nowServing.id}`}
                            onClick={() =>
                              void run(`requeue-${doctor.nowServing!.id}`, () =>
                                sendJson(`/api/patients/${doctor.nowServing!.id}`, "POST", {
                                  action: "requeue",
                                }),
                              )
                            }
                          />
                        </div>
                      )}
                    </>
                  )}
                </section>

                {/* ── Waiting list ─────────────────────── */}
                <section className={`${cardCls} mt-4`}>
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
                      subtitle="নতুন রোগী যোগ করলেই এখানে সিরিয়াল দেখা যাবে।"
                    />
                  ) : (
                    <ul className="mt-3.5 space-y-2">
                      <AnimatePresence initial={false}>
                        {doctor.waiting.map((p) => (
                          <WaitingRow key={p.id} patient={p} showDetails>
                            {canWorkQueue ? (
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
                            ) : null}
                          </WaitingRow>
                        ))}
                      </AnimatePresence>
                    </ul>
                  )}

                  {doctor.finished.length > 0 && (
                    <>
                      <h3 className="font-display mt-5 flex items-center gap-2 text-base font-bold">
                        <CheckIcon className="h-5 w-5" />
                        শেষ হয়েছে
                      </h3>
                      <ul className="mt-2 space-y-1.5">
                        {doctor.finished.map((p) => (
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
              </>
            )}

            {activeView === "add" && canWorkQueue && (
              <section className={`${cardCls} mt-4`}>
                <div className="flex items-center gap-3">
                  <IconBadge tone="emerald" size="sm">
                    <UserPlusIcon className="h-5 w-5" />
                  </IconBadge>
                  <h2 className="font-display text-lg font-bold">নতুন রোগী যোগ করুন</h2>
                </div>
                <form
                  className="mt-4 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const target = formDoctor;
                    const before = target.counts.total;
                    void run("add", async () => {
                      const next = await sendJson("/api/patients", "POST", {
                        doctorId: target.id,
                        name: patientName,
                        phone: patientPhone,
                        reason: patientReason,
                        age:
                          patientAge.trim() === ""
                            ? undefined
                            : Number(normalizeDigits(patientAge)),
                      });
                      const nd =
                        next.doctors.find((d) => d.id === target.id) ??
                        next.doctors[0];
                      const added = nd.waiting[nd.waiting.length - 1];
                      const inRoomSerial = nd.nowServing?.serial;
                      setLastAdded(
                        nd.counts.total > before
                          ? Math.max(
                              ...nd.waiting.map((w) => w.serial),
                              inRoomSerial ?? 0,
                              added?.serial ?? 0,
                            )
                          : null,
                      );
                      // Saved — every box resets for the next patient.
                      setPatientName("");
                      setPatientPhone("");
                      setPatientReason("");
                      setPatientAge("");
                      showToast(`রোগী যোগ হয়েছে — ${target.name}`);
                      return next;
                    });
                  }}
                >
                  <div>
                    <label className={labelCls} htmlFor="add-doctor-select">
                      <StethoscopeIcon />
                      কোন ডাক্তারের কাছে যাবেন? *
                    </label>
                    <div className="relative">
                      <select
                        id="add-doctor-select"
                        className={selectCls}
                        value={formDoctor.id}
                        onChange={(e) => {
                          setFormDoctorId(e.target.value);
                          setSelectedDoctorId(e.target.value);
                        }}
                      >
                        {visibleDoctors.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                            {d.specialty ? ` — ${d.specialty}` : ""}
                          </option>
                        ))}
                      </select>
                      <SelectChevron />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="add-patient-name">
                      <UserPlusIcon />
                      রোগীর নাম *
                    </label>
                    <input
                      id="add-patient-name"
                      className={inputCls}
                      placeholder="যেমন: মোঃ করিম"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="add-patient-phone">
                      <PhoneIcon />
                      ফোন নম্বর *
                    </label>
                    <input
                      id="add-patient-phone"
                      className={inputCls}
                      placeholder="যেমন: 01XXXXXXXXX"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      inputMode="tel"
                      required
                    />
                    <p className="bn-text mt-1 text-xs text-emerald-900/55 dark:text-emerald-100/55">
                      ফোন নম্বর অবশ্যই লাগবে — একই নামের রোগী থাকলে শেষের
                      সংখ্যা দেখে আলাদা করা যায়।
                    </p>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="add-patient-age">
                      <HourglassIcon />
                      বয়স (না দিলেও চলবে)
                    </label>
                    <input
                      id="add-patient-age"
                      className={`${inputCls} font-num`}
                      placeholder="যেমন: ৩৫"
                      value={patientAge}
                      onChange={(e) => setPatientAge(e.target.value)}
                      inputMode="numeric"
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="add-patient-reason">
                      <HeartPulseIcon />
                      সমস্যা / কেন এসেছেন
                    </label>
                    <textarea
                      id="add-patient-reason"
                      className={`${inputCls} resize-none`}
                      rows={3}
                      placeholder="রোগীর সমস্যাটা এখানে লিখুন — যেমন: ৩ দিন ধরে জ্বর আর কাশি"
                      value={patientReason}
                      onChange={(e) => setPatientReason(e.target.value)}
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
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
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    whileHover={{ scale: 1.01 }}
                    type="submit"
                    disabled={busy !== "" || data.isPaused || data.ended}
                    className="shadow-glow-gold font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3.5 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition enabled:hover:brightness-105 disabled:opacity-40"
                  >
                    <UserPlusIcon className="h-6 w-6" />
                    {busy === "add" ? "যোগ করা হচ্ছে…" : "সিরিয়াল দিন"}
                  </motion.button>
                  {lastAdded !== null && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-2xl bg-emerald-600/10 p-3.5 text-center ring-1 ring-emerald-600/20 dark:bg-emerald-400/10"
                    >
                      <p className="bn-text flex items-center justify-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckIcon className="h-5 w-5 shrink-0" />
                        সিরিয়াল নম্বর:{" "}
                        <span className="font-num text-2xl font-extrabold">
                          {bn(lastAdded)}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setView("queue")}
                        className="font-display mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-bold text-white transition hover:bg-emerald-500"
                      >
                        <ListIcon className="h-4 w-4" />
                        সিরিয়াল তালিকা দেখুন
                      </button>
                    </motion.div>
                  )}
                </form>
              </section>
            )}

            {activeView === "notice" && canWorkQueue && (
              <section className={`${cardCls} mt-4`}>
                <div className="flex items-center gap-3">
                  <IconBadge tone="gold" size="sm">
                    <BellIcon className="h-5 w-5" />
                  </IconBadge>
                  <h2 className="font-display text-lg font-bold">দেরির ঘোষণা</h2>
                </div>
                <p className="bn-text mt-2 text-sm text-emerald-900/60 dark:text-emerald-100/60">
                  কোন ডাক্তার দেরি করে আসবেন বেছে নিন — শুধু ওই ডাক্তারের
                  রোগীরাই ঘোষণাটা দেখবেন। সব ডাক্তারের জন্য হলে "সব ডাক্তার"
                  রাখুন।
                </p>
                <div className="mt-3.5">
                  <label className={labelCls} htmlFor="notice-doctor-select">
                    <StethoscopeIcon />
                    কার জন্য ঘোষণা?
                  </label>
                  <div className="relative">
                    <select
                      id="notice-doctor-select"
                      className={selectCls}
                      value={noticeScope}
                      onChange={(e) => pickScope(e.target.value, data.doctors)}
                    >
                      <option value="">সব ডাক্তার (পুরো চেম্বার)</option>
                      {data.doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                          {d.specialty ? ` — ${d.specialty}` : ""}
                        </option>
                      ))}
                    </select>
                    <SelectChevron />
                  </div>
                </div>
                <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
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
                    className="font-num w-20 rounded-full border-2 border-emerald-900/25 bg-white px-3 py-1.5 text-center text-sm font-bold shadow-[inset_0_2px_5px_rgba(4,47,46,0.10)] outline-none focus:border-gold-500 focus:ring-4 focus:ring-gold-500/20 dark:border-white/30 dark:bg-white/15"
                    aria-label="কাস্টম দেরি (মিনিট)"
                  />
                </div>
                <input
                  className={`${inputCls} mt-3`}
                  placeholder="বার্তা — যেমন: রাস্তায় জ্যাম, একটু দেরি হবে"
                  value={noticeMessage}
                  onChange={(e) => setNoticeMessage(e.target.value)}
                />
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  whileHover={{ scale: 1.01 }}
                  disabled={busy !== ""}
                  onClick={() =>
                    void run("notice", async () => {
                      const next = await sendJson("/api/notice", "POST", {
                        delayMinutes: delay,
                        message: noticeMessage,
                        doctorId: noticeScope || undefined,
                      });
                      // Published — the message box resets.
                      setNoticeMessage("");
                      showToast("ঘোষণা দেওয়া হয়েছে।");
                      return next;
                    })
                  }
                  className="shadow-glow-gold font-display mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 font-bold text-amber-950 ring-1 ring-white/40 disabled:opacity-40"
                >
                  <BellIcon className="h-5 w-5" />
                  {busy === "notice" ? "পাঠানো হচ্ছে…" : "ঘোষণা দিন"}
                </motion.button>

                {/* Active notices — one row per scope, each removable */}
                {(data.notice ||
                  data.doctors.some((d) => d.notice)) && (
                  <div className="mt-5 border-t border-dashed border-emerald-900/10 pt-4 dark:border-white/10">
                    <p className="font-display text-sm font-extrabold">
                      চালু ঘোষণা
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {data.notice && (
                        <ActiveNoticeRow
                          scopeLabel="সব ডাক্তার"
                          minutes={data.notice.delayMinutes}
                          message={data.notice.message}
                          busy={busy === "notice-clear-global"}
                          onDelete={() =>
                            void run("notice-clear-global", () =>
                              sendJson("/api/notice", "DELETE"),
                            )
                          }
                        />
                      )}
                      {data.doctors
                        .filter((d) => d.notice)
                        .map((d) => (
                          <ActiveNoticeRow
                            key={d.id}
                            scopeLabel={d.name}
                            minutes={d.notice!.delayMinutes}
                            message={d.notice!.message}
                            busy={busy === `notice-clear-${d.id}`}
                            onDelete={() =>
                              void run(`notice-clear-${d.id}`, () =>
                                sendJson(
                                  `/api/notice?doctorId=${encodeURIComponent(d.id)}`,
                                  "DELETE",
                                ),
                              )
                            }
                          />
                        ))}
                    </ul>
                  </div>
                )}
                {scopeNotice && (
                  <p className="bn-text mt-3 text-xs text-emerald-900/55 dark:text-emerald-100/55">
                    এই scope-এ এখন {bn(scopeNotice.delayMinutes)} মিনিটের
                    ঘোষণা চালু আছে — আবার ঘোষণা দিলে সেটাই বদলে যাবে।
                  </p>
                )}
              </section>
            )}

            {activeView === "doctors" && canManage && (
              <section className={`${cardCls} mt-4`}>
                <div className="flex items-center gap-3">
                  <IconBadge tone="emerald" size="sm">
                    <StethoscopeIcon className="h-5 w-5" />
                  </IconBadge>
                  <h2 className="font-display text-lg font-bold">ডাক্তারগণ</h2>
                </div>
                <p className="bn-text mt-2 text-sm text-emerald-900/60 dark:text-emerald-100/60">
                  প্রতিটা ডাক্তারের নিজের আলাদা সিরিয়াল চলবে। প্রোফাইল
                  বদলাতে ডাক্তারের পাশে "এডিট" চাপুন — ফর্ম শুধু তখনই খুলবে।
                </p>
                <div className="mt-3.5 space-y-3">
                  {data.doctors.map((d) => (
                    <DoctorEditForm
                      key={d.id}
                      doctor={d}
                      canDelete={data.doctors.length > 1}
                      onResult={async (next) => {
                        await mutate(next, { revalidate: false });
                      }}
                      onError={setActionError}
                      notify={showToast}
                    />
                  ))}
                </div>

                <div className="mt-5 border-t border-dashed border-emerald-900/10 pt-4 dark:border-white/10">
                  {!showAddDoctor ? (
                    <button
                      type="button"
                      onClick={() => setShowAddDoctor(true)}
                      className="shadow-glow-gold font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 font-bold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105 active:scale-[0.99]"
                    >
                      <UserPlusIcon className="h-5 w-5" />
                      নতুন ডাক্তার যোগ করুন
                    </button>
                  ) : (
                    <form
                      className="space-y-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void addDoctor();
                      }}
                    >
                      <p className="bn-text flex items-center gap-1.5 text-sm font-bold text-emerald-800 dark:text-emerald-200">
                        <UserPlusIcon className="h-[1.05rem] w-[1.05rem]" />
                        নতুন ডাক্তারের তথ্য
                      </p>
                      <div>
                        <label className={labelCls}>
                          <StethoscopeIcon />
                          ডাক্তারের নাম *
                        </label>
                        <input
                          className={inputCls}
                          placeholder="যেমন: ডা. করিম উদ্দিন"
                          value={newDocName}
                          onChange={(e) => setNewDocName(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className={labelCls}>
                          <GradCapIcon />
                          ডিগ্রি / যোগ্যতা
                        </label>
                        <input
                          className={inputCls}
                          placeholder="যেমন: MBBS, FCPS (মেডিসিন)"
                          value={newDocDegrees}
                          onChange={(e) => setNewDocDegrees(e.target.value)}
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
                          value={newDocSpecialty}
                          onChange={(e) => setNewDocSpecialty(e.target.value)}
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
                          value={newDocExperience}
                          onChange={(e) => setNewDocExperience(e.target.value)}
                        />
                      </div>
                      <DoctorPhotoField
                        value={newDocPhotoUrl}
                        onChange={setNewDocPhotoUrl}
                        onError={setActionError}
                      />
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
                          value={newDocAvg}
                          onChange={(e) => setNewDocAvg(e.target.value)}
                          required
                        />
                      </div>
                      <div className="flex gap-2">
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          type="submit"
                          disabled={busy !== ""}
                          className="shadow-glow-gold font-display inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-2.5 font-bold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105 disabled:opacity-40"
                        >
                          <UserPlusIcon className="h-5 w-5" />
                          {busy === "add-doctor" ? "যোগ করা হচ্ছে…" : "ডাক্তার যোগ করুন"}
                        </motion.button>
                        <button
                          type="button"
                          disabled={busy !== ""}
                          onClick={() => setShowAddDoctor(false)}
                          className="inline-flex items-center rounded-2xl border border-emerald-600/40 px-4 font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-40 dark:text-emerald-200"
                        >
                          বন্ধ করুন
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </section>
            )}

            {activeView === "settings" && canManage && (
              <>
                <section className={`${cardCls} mt-4`}>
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

                <section className={`${cardCls} mt-4`}>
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
                      দিনের হিসাব — {doctor.name}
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
                </section>

                <a
                  href="/poster"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-[1.75rem] border border-gold-500/50 bg-white/70 py-3.5 font-semibold text-amber-700 shadow-lift backdrop-blur-xl transition hover:bg-gold-400 hover:text-amber-950 dark:bg-white/[0.07] dark:text-gold-300 dark:hover:text-amber-950"
                >
                  <QrIcon className="h-5 w-5" />
                  QR পোস্টার — রিসেপশনের জন্য প্রিন্ট করুন
                </a>
              </>
            )}

            {/* Billing — its own section, NOT part of Settings. */}
            {activeView === "billing" && canManage && <BillingSection />}

            {activeView === "accounts" && canManage && me?.authConfigured && (
              <div className="mt-4">
                <AccountsPanel
                  doctors={data.doctors}
                  viewerRole={viewer?.role ?? ""}
                  notify={showToast}
                  onError={setActionError}
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Bottom bar (mobile) — thumb-friendly section nav.
          Hidden when the viewer has a single section (a Doctor
          account): one lone full-width button looked broken. ── */}
      {navItems.length > 1 && (
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/40 bg-white/85 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(4,47,46,0.15)] backdrop-blur-xl dark:border-white/10 dark:bg-emerald-950/85 lg:hidden"
        aria-label="ড্যাশবোর্ড মেনু"
      >
        <div className="mx-auto flex max-w-xl items-stretch justify-around px-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              aria-current={activeView === item.key ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-0.5 px-1 py-2 text-[0.62rem] font-bold transition active:scale-95 ${
                activeView === item.key
                  ? "text-emerald-600 dark:text-emerald-300"
                  : "text-emerald-900/50 dark:text-emerald-100/50"
              }`}
            >
              {activeView === item.key && (
                <motion.span
                  layoutId="bottom-bar-pill"
                  className="absolute inset-x-1.5 top-1 bottom-1 rounded-2xl bg-emerald-600/12 ring-1 ring-emerald-600/20 dark:bg-emerald-400/15"
                />
              )}
              <span className="relative [&>svg]:h-6 [&>svg]:w-6">{item.icon}</span>
              <span className="relative">{item.label}</span>
              {item.key === "queue" && doctor.counts.waiting > 0 && (
                <span className="font-num absolute right-[16%] top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral-500 px-1 text-[0.6rem] font-extrabold text-white">
                  {bn(doctor.counts.waiting)}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>
      )}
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

/**
 * Subscription status strip at the very top of the dashboard, so the
 * chamber's people always see how long is left without digging into
 * Settings: calm emerald while plenty of time remains, gold warning
 * at 7 days or fewer, and an honest "date not set" state when the
 * chamber has no subscription end date (e.g. the legacy chamber).
 * Expired chambers never render this — the renewal screen takes over.
 */
function SubscriptionBanner({
  plan,
  subEndsAt,
  daysLeft,
}: {
  plan: string;
  subEndsAt: string | null;
  daysLeft: number | null;
}) {
  if (daysLeft !== null && daysLeft < 0) return null; // expired — blocked earlier
  const planLabel =
    plan === "MULTI"
      ? "Multiple Doctor"
      : plan === "SINGLE"
        ? "Single Doctor"
        : "Free Trial (প্রথম মাস)";
  const endText = subEndsAt
    ? bn(
        new Date(subEndsAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
      )
    : null;

  let tone: "emerald" | "gold";
  let text: string;
  if (daysLeft === null) {
    tone = "emerald";
    text = `${planLabel} চলছে — সাবস্ক্রিপশনের মেয়াদের তারিখ সেট হয়নি`;
  } else if (daysLeft <= 7) {
    tone = "gold";
    text =
      daysLeft === 0
        ? `${planLabel} — আজই সাবস্ক্রিপশনের শেষ দিন! renew করতে Super Admin-এর সাথে যোগাযোগ করুন`
        : `${planLabel} — আর মাত্র ${bn(daysLeft)} দিন বাকি (শেষ: ${endText}) — renew করতে Super Admin-এর সাথে যোগাযোগ করুন`;
  } else {
    tone = "emerald";
    text = `${planLabel} — আর ${bn(daysLeft)} দিন বাকি (শেষ: ${endText})`;
  }

  return (
    <motion.p
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bn-text mt-3 flex items-center gap-2.5 rounded-3xl border px-4 py-2.5 text-sm font-semibold ${
        tone === "gold"
          ? "border-gold-500/30 bg-gold-400/20 text-amber-800 dark:border-gold-300/25 dark:bg-gold-400/10 dark:text-gold-200"
          : "border-emerald-600/20 bg-emerald-600/[0.07] text-emerald-800 dark:border-emerald-300/20 dark:bg-emerald-400/10 dark:text-emerald-100"
      }`}
      role="status"
    >
      {tone === "gold" ? (
        <AlertIcon className="h-5 w-5 shrink-0" />
      ) : (
        <CashIcon className="h-5 w-5 shrink-0" />
      )}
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

/** One live delay-notice row in the ঘোষণা view, with its own delete. */
function ActiveNoticeRow({
  scopeLabel,
  minutes,
  message,
  busy,
  onDelete,
}: {
  scopeLabel: string;
  minutes: number;
  message: string;
  busy: boolean;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-center gap-2.5 rounded-2xl bg-gold-400/15 px-3.5 py-2.5 ring-1 ring-gold-500/25 dark:bg-gold-400/10">
      <BellIcon className="h-5 w-5 shrink-0 text-amber-600 dark:text-gold-300" />
      <span className="bn-text min-w-0 flex-1 text-sm">
        <span className="font-bold">{scopeLabel}</span>
        <span className="font-num font-extrabold"> • {bn(minutes)} মিনিট</span>
        <span className="block truncate text-emerald-900/60 dark:text-emerald-100/60">
          {message}
        </span>
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={onDelete}
        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-coral-500/50 px-2.5 py-1.5 text-xs font-bold text-coral-600 transition hover:bg-coral-500 hover:text-white disabled:opacity-40 dark:text-coral-300"
      >
        <XIcon className="h-3.5 w-3.5" />
        মুছুন
      </button>
    </li>
  );
}

/**
 * One doctor's row in the ডাক্তারগণ view: a compact summary line with
 * an এডিট toggle — the full profile form opens only on demand, so the
 * list never sprawls. Saving closes the form again. Local state is
 * seeded from the doctor record; the parent keys it by doctor id.
 */
function DoctorEditForm({
  doctor,
  canDelete,
  onResult,
  onError,
  notify,
}: {
  doctor: DoctorDTO;
  canDelete: boolean;
  onResult: (next: QueueState) => Promise<void>;
  onError: (message: string) => void;
  notify: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(doctor.name);
  const [degrees, setDegrees] = useState(doctor.degrees ?? "");
  const [specialty, setSpecialty] = useState(doctor.specialty ?? "");
  const [experience, setExperience] = useState(doctor.experience ?? "");
  const [photoUrl, setPhotoUrl] = useState(doctor.photoUrl ?? "");
  const [avg, setAvg] = useState(String(doctor.avgMinutesPerPatient));
  const [busyLocal, setBusyLocal] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusyLocal(true);
    onError("");
    try {
      const next = await sendJson(`/api/doctors/${doctor.id}`, "PUT", {
        name,
        degrees,
        specialty,
        experience,
        photoUrl,
        avgMinutesPerPatient: Number(avg),
      });
      await onResult(next);
      setOpen(false);
      notify("ডাক্তারের প্রোফাইল সেভ হয়েছে।");
    } catch (err) {
      onError(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusyLocal(false);
    }
  }

  async function remove() {
    setBusyLocal(true);
    onError("");
    try {
      const res = await fetch(`/api/doctors/${doctor.id}`, {
        method: "DELETE",
      });
      const next = (await res.json()) as QueueState & { error?: string };
      if (!res.ok) throw new Error(next.error ?? "মোছা যায়নি।");
      await onResult(next);
      notify("ডাক্তারকে মুছে ফেলা হয়েছে।");
    } catch (err) {
      onError(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusyLocal(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <div className="rounded-3xl border border-emerald-900/10 bg-white/60 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex items-center gap-2">
        <p className="font-display flex min-w-0 flex-1 items-center gap-2 font-extrabold">
          <StethoscopeIcon className="h-5 w-5 shrink-0" />
          <span className="truncate">{doctor.name}</span>
        </p>
        <span className="font-num shrink-0 text-sm font-bold text-emerald-600 dark:text-emerald-300">
          {bn(doctor.counts.total)} রোগী আজ
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`font-display shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 transition active:scale-95 ${
            open
              ? "bg-emerald-600/10 text-emerald-800 ring-emerald-600/25 dark:text-emerald-100"
              : "shadow-glow bg-gradient-to-r from-emerald-500 to-teal-600 text-white ring-white/30"
          }`}
        >
          {open ? "বন্ধ করুন" : "এডিট"}
        </button>
      </div>
      {!open && doctor.specialty && (
        <p className="bn-text mt-1 truncate pl-7 text-sm text-emerald-900/55 dark:text-emerald-100/55">
          {doctor.specialty}
          {doctor.degrees ? ` • ${doctor.degrees}` : ""}
        </p>
      )}
      {open && (
        <form className="mt-3 space-y-2.5" onSubmit={(e) => void save(e)}>
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            aria-label="ডাক্তারের নাম"
          />
          <input
            className={inputCls}
            placeholder="ডিগ্রি — যেমন: MBBS, FCPS"
            value={degrees}
            onChange={(e) => setDegrees(e.target.value)}
            aria-label="ডিগ্রি / যোগ্যতা"
          />
          <input
            className={inputCls}
            placeholder="বিশেষজ্ঞতা — যেমন: মেডিসিন বিশেষজ্ঞ"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            aria-label="বিশেষজ্ঞতা"
          />
          <input
            className={inputCls}
            placeholder="অভিজ্ঞতা — যেমন: ১২ বছরের অভিজ্ঞতা"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            aria-label="অভিজ্ঞতা"
          />
          <DoctorPhotoField
            value={photoUrl}
            onChange={setPhotoUrl}
            onError={onError}
          />
          <div className="flex items-center gap-2">
            <label className="bn-text shrink-0 text-sm font-semibold">
              প্রতি রোগী (মিনিট)
            </label>
            <input
              className={`${inputCls} font-num w-24 text-center`}
              type="number"
              min={1}
              max={120}
              value={avg}
              onChange={(e) => setAvg(e.target.value)}
              required
              aria-label="প্রতি রোগী গড়ে কত মিনিট"
            />
          </div>
          <div className="flex gap-2">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={busyLocal}
              className="shadow-glow font-display inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
            >
              <SaveIcon className="h-5 w-5" />
              {busyLocal ? "সেভ হচ্ছে…" : "সেভ করুন"}
            </motion.button>
            {canDelete &&
              (confirmingDelete ? (
                <>
                  <button
                    type="button"
                    disabled={busyLocal}
                    onClick={() => void remove()}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-coral-500 px-3.5 font-semibold text-white transition hover:bg-coral-600 disabled:opacity-40"
                  >
                    <XIcon className="h-4 w-4" />
                    সত্যিই মুছুন
                  </button>
                  <button
                    type="button"
                    disabled={busyLocal}
                    onClick={() => setConfirmingDelete(false)}
                    className="inline-flex items-center rounded-2xl border border-emerald-600/40 px-3.5 font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-40 dark:text-emerald-200"
                  >
                    না
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={busyLocal}
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-coral-500/50 px-3.5 font-semibold text-coral-600 transition hover:bg-coral-500 hover:text-white disabled:opacity-40 dark:text-coral-400"
                >
                  <XIcon className="h-4 w-4" />
                  মুছুন
                </button>
              ))}
          </div>
        </form>
      )}
    </div>
  );
}

/* ── Subscription-expired screen (replaces the whole dashboard) ── */

function SubscriptionExpiredScreen({
  subEndsAt,
  onLogout,
  onPay,
}: {
  subEndsAt: string | null;
  onLogout: () => void;
  /** Owners get a working path into the billing section to pay. */
  onPay?: () => void;
}) {
  const endText = subEndsAt
    ? bn(
        new Date(subEndsAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
      )
    : null;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <IconBadge tone="coral" size="lg">
        <AlertIcon className="h-8 w-8" />
      </IconBadge>
      <h1 className="font-display mt-4 text-2xl font-extrabold">
        সাবস্ক্রিপশনের মেয়াদ শেষ
      </h1>
      <p className="bn-text mt-2 leading-relaxed text-emerald-900/70 dark:text-emerald-100/70">
        {endText
          ? `আপনার চেম্বারের সাবস্ক্রিপশন ${endText} তারিখে শেষ হয়ে গেছে।`
          : "আপনার চেম্বারের সাবস্ক্রিপশনের মেয়াদ শেষ হয়ে গেছে।"}{" "}
        তাই dashboard ও রোগীদের লাইভ সিরিয়াল আপাতত বন্ধ আছে।
      </p>
      <p className="bn-text mt-3 rounded-2xl border border-gold-500/30 bg-gold-400/15 px-4 py-3 font-semibold text-amber-800 dark:border-gold-300/25 dark:bg-gold-400/10 dark:text-gold-200">
        সেবা আবার চালু করতে renew করুন — নিচে থেকে নিজেই payment করে
        claim পাঠাতে পারবেন, অথবা Super Admin-এর সাথে যোগাযোগ করুন।
      </p>
      {onPay && (
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={onPay}
          className="shadow-glow font-display mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-3 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
        >
          <CashIcon className="h-5 w-5" />
          এখনই Payment করে Renew করুন
        </motion.button>
      )}
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={() => void onLogout()}
        className="mt-5 inline-flex items-center gap-2 rounded-2xl border border-emerald-600/30 bg-white/60 px-5 py-2.5 font-semibold text-emerald-700 backdrop-blur transition hover:bg-emerald-600 hover:text-white dark:bg-white/5 dark:text-emerald-200"
      >
        <LogoutIcon className="h-5 w-5" />
        লগআউট
      </motion.button>
    </div>
  );
}

/* ── Billing section (Owner / Super Admin) ───────────────────────
 * GasHisab-style manual payment:
 *  1. subscription status + days left,
 *  2. plan cards with the locked prices (src/lib/pricing.ts),
 *  3. pay to ONE number (bKash / Nagad / Rocket) + a 3-step guide,
 *  4. submit a payment claim (TrxID + sender number + payer name),
 *  5. my claims with status badges + the payment history.
 * The Super Admin approves claims in the Admin Panel; approval is
 * what actually extends the subscription. This section is also the
 * renewal path for an EXPIRED chamber — /api/subscription stays
 * reachable while everything else is blocked.
 */

interface SubscriptionClaimItem {
  id: string;
  package: string;
  plan: string;
  months: number;
  amount: number;
  method: string;
  trxId: string;
  senderNumber: string;
  payerName: string;
  status: string;
  createdAt: string;
  decidedAt: string | null;
}

interface SubscriptionResponse {
  chamberName?: string;
  plan: string;
  subEndsAt: string | null;
  daysLeft: number | null;
  totalPaid: number;
  payments: {
    id: string;
    amount: number;
    package: string;
    months: number;
    method: string;
    note: string | null;
    paidAt: string;
  }[];
  claims: SubscriptionClaimItem[];
}

const CLAIM_STATUS_BADGES: Record<
  string,
  { label: string; cls: string }
> = {
  PENDING: {
    label: "অপেক্ষমাণ",
    cls: "bg-gold-400/20 text-gold-700 ring-gold-500/30 dark:text-gold-300",
  },
  APPROVED: {
    label: "অনুমোদিত",
    cls: "bg-emerald-600/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-200",
  },
  REJECTED: {
    label: "বাতিল",
    cls: "bg-coral-500/10 text-coral-600 ring-coral-500/30 dark:text-coral-300",
  },
};

function fmtDay(iso: string): string {
  return bn(
    new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  );
}

/**
 * The claimable payment methods with their genuine brand logos
 * (src/lib/payment-logos.ts) — shown on white tiles in the payment
 * panel and as the claim form's method picker. Image sizing mirrors
 * GasHisab's billing page: wordmarks run wide, the Rocket mark is a
 * self-contained square.
 */
const PAYMENT_METHOD_LOGOS: {
  method: (typeof CLAIM_METHODS)[number];
  logo: string;
  imgClass: string;
}[] = [
  { method: "bKash", logo: BKASH_LOGO_URI, imgClass: "h-8 w-auto sm:h-9" },
  { method: "Nagad", logo: NAGAD_LOGO_URI, imgClass: "h-8 w-auto sm:h-9" },
  {
    method: "Rocket",
    logo: ROCKET_LOGO_URI,
    imgClass: "h-10 w-10 rounded-[10px] sm:h-11 sm:w-11",
  },
];

function BillingSection() {
  const { data: sub, mutate: mutateSub } = useSWR<SubscriptionResponse>(
    "/api/subscription",
    jsonFetcher,
  );

  // Claim form state.
  const [pickedPackage, setPickedPackage] = useState<string | null>(null);
  const [claimMethod, setClaimMethod] = useState<string>(CLAIM_METHODS[0]);
  const [trxId, setTrxId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [payerName, setPayerName] = useState("");
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState("");
  const [claimOk, setClaimOk] = useState("");
  const [numberCopied, setNumberCopied] = useState(false);

  if (!sub) {
    // Loading — a shimmer in the section's shape, never a blank gap.
    return (
      <section className={`${cardCls} mt-4`} aria-busy="true">
        <div className="flex items-center gap-3">
          <IconBadge tone="gold" size="sm">
            <CashIcon className="h-5 w-5" />
          </IconBadge>
          <h2 className="font-display text-lg font-bold">সাবস্ক্রিপশন ও বিলিং</h2>
        </div>
        <div className="shimmer relative mt-4 h-24 overflow-hidden rounded-2xl bg-emerald-600/15 dark:bg-white/[0.06]" />
        <div className="shimmer relative mt-3 h-40 overflow-hidden rounded-3xl bg-emerald-600/10 dark:bg-white/[0.05]" />
      </section>
    );
  }

  const planLabel =
    sub.plan === "MULTI"
      ? "Multiple Doctor"
      : sub.plan === "SINGLE"
        ? "Single Doctor"
        : "Free Trial (প্রথম মাস)";
  const expired = sub.daysLeft !== null && sub.daysLeft < 0;
  const endText = sub.subEndsAt ? fmtDay(sub.subEndsAt) : null;

  // Plan cards for the chamber's own tier. A Free Trial chamber has
  // not picked a tier yet, so it sees both.
  const tiers: ("SINGLE" | "MULTI")[] =
    sub.plan === "MULTI"
      ? ["MULTI"]
      : sub.plan === "SINGLE"
        ? ["SINGLE"]
        : ["SINGLE", "MULTI"];
  const visiblePackages = PACKAGES.filter((p) => tiers.includes(p.plan));
  const packageKey =
    pickedPackage && visiblePackages.some((p) => p.key === pickedPackage)
      ? pickedPackage
      : sub.plan === "MULTI"
        ? "MULTI_1M"
        : "SINGLE_1M";
  const selectedPkg = findPackage(packageKey);
  const hasPendingClaim = sub.claims.some((c) => c.status === "PENDING");

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(PAYMENT_NUMBER);
      setNumberCopied(true);
      setTimeout(() => setNumberCopied(false), 2000);
    } catch {
      setClaimError("কপি করা যায়নি — নম্বরটি দেখে হাতে লিখে নিন।");
    }
  }

  async function submitClaim(e: React.FormEvent) {
    e.preventDefault();
    setClaimBusy(true);
    setClaimError("");
    setClaimOk("");
    try {
      const res = await fetch("/api/subscription/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          package: packageKey,
          method: claimMethod,
          trxId,
          senderNumber,
          payerName,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "Claim পাঠানো যায়নি।",
        );
      }
      setTrxId("");
      setSenderNumber("");
      setPayerName("");
      setClaimOk(
        "Claim পাঠানো হয়েছে — Admin টাকা verify করে Approve করলেই আপনার সাবস্ক্রিপশনের মেয়াদ বেড়ে যাবে।",
      );
      await mutateSub();
    } catch (err) {
      setClaimError(
        err instanceof Error ? err.message : "Claim পাঠানো যায়নি।",
      );
    } finally {
      setClaimBusy(false);
    }
  }

  return (
    <section className={`${cardCls} mt-4`}>
      <div className="flex items-center gap-3">
        <IconBadge tone="gold" size="sm">
          <CashIcon className="h-5 w-5" />
        </IconBadge>
        <h2 className="font-display text-lg font-bold">সাবস্ক্রিপশন ও বিলিং</h2>
        <span
          className={`bn-text ml-auto shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${
            expired
              ? "bg-coral-500/10 text-coral-600 ring-coral-500/30 dark:text-coral-300"
              : "bg-emerald-600/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-200"
          }`}
        >
          {expired ? "মেয়াদ শেষ" : planLabel}
        </span>
      </div>

      {/* ── Status ── */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-emerald-600/[0.06] px-3.5 py-3 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10">
          <span className="bn-text block text-xs text-emerald-900/60 dark:text-emerald-100/60">
            মেয়াদ শেষ হবে
          </span>
          <span className="font-display mt-0.5 block text-base font-extrabold">
            {endText ?? "সেট হয়নি"}
          </span>
          {sub.daysLeft !== null && (
            <span className="bn-text block text-xs font-semibold text-emerald-900/60 dark:text-emerald-100/60">
              {expired
                ? `${bn(Math.abs(sub.daysLeft))} দিন আগে শেষ হয়েছে`
                : `আর ${bn(sub.daysLeft)} দিন বাকি`}
            </span>
          )}
        </div>
        <div className="rounded-2xl bg-emerald-600/[0.06] px-3.5 py-3 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10">
          <span className="bn-text block text-xs text-emerald-900/60 dark:text-emerald-100/60">
            মোট পরিশোধ
          </span>
          <span className="font-display font-num mt-0.5 block text-base font-extrabold">
            ৳{bn(sub.totalPaid)}
          </span>
          <span className="bn-text block text-xs font-semibold text-emerald-900/60 dark:text-emerald-100/60">
            {bn(sub.payments.length)}টি payment
          </span>
        </div>
      </div>
      {expired && (
        <p className="bn-text mt-3 flex items-start gap-2 rounded-2xl border border-coral-500/30 bg-coral-500/10 px-3.5 py-2.5 text-sm font-semibold text-coral-700 dark:text-coral-200">
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
          সাবস্ক্রিপশনের মেয়াদ শেষ হয়ে গেছে — নিচে থেকে payment করে
          claim পাঠালেই Admin Approve করার সাথে সাথে আবার চালু হয়ে
          যাবে।
        </p>
      )}

      {/* ── Plan cards ── */}
      {tiers.map((tier) => (
        <div key={tier} className="mt-5">
          <h3 className="font-display text-base font-bold">
            {tier === "MULTI" ? "Multiple Doctor" : "Single Doctor"}{" "}
            <span className="bn-text text-sm font-semibold text-emerald-900/55 dark:text-emerald-100/55">
              প্যাকেজ বেছে নিন
            </span>
          </h3>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
            {PACKAGES.filter((p) => p.plan === tier).map((p) => {
              const active = p.key === packageKey;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPickedPackage(p.key)}
                  aria-pressed={active}
                  className={`rounded-3xl px-4 py-3.5 text-left ring-2 transition ${
                    active
                      ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow ring-emerald-300/60"
                      : "bg-emerald-600/[0.06] ring-emerald-600/10 hover:ring-emerald-500/40 dark:bg-white/5 dark:ring-white/10"
                  }`}
                >
                  <span className="bn-text flex items-center justify-between text-sm font-bold">
                    {p.months === 1
                      ? "১ মাস"
                      : p.months === 6
                        ? "৬ মাস"
                        : "১ বছর"}
                    {p.months === 6 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-gold-400/25 text-gold-700 dark:text-gold-300"
                        }`}
                      >
                        ১০% ছাড়
                      </span>
                    )}
                    {p.months === 12 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-gold-400/25 text-gold-700 dark:text-gold-300"
                        }`}
                      >
                        ২০% ছাড়
                      </span>
                    )}
                  </span>
                  <span className="font-display font-num mt-1 block text-2xl font-extrabold">
                    ৳{bn(p.price)}
                  </span>
                  <span
                    className={`bn-text block text-xs font-semibold ${
                      active
                        ? "text-white/75"
                        : "text-emerald-900/55 dark:text-emerald-100/55"
                    }`}
                  >
                    {active ? "✓ বেছে নেওয়া হয়েছে" : "কিনতে চাইলে চাপ দিন"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* ── Pay to the one number ── */}
      <div className="relative mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-800 to-teal-950 px-4 py-4 text-white ring-1 ring-white/25">
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/80 to-transparent"
          aria-hidden
        />
        <p className="bn-text text-sm font-semibold text-emerald-100">
          এই নম্বরে টাকা পাঠান — bKash, Nagad, Rocket সব একই নম্বর
        </p>
        {/* The three genuine wallet logos on white tiles (GasHisab's
            billing presentation) — the artwork is made for light
            backgrounds, so the white tile keeps it true on this dark
            panel and in both themes. */}
        <div
          className="mt-3 grid grid-cols-3 gap-2.5"
          role="list"
          aria-label="Payment মাধ্যম"
        >
          {PAYMENT_METHOD_LOGOS.map((m) => (
            <div
              key={m.method}
              role="listitem"
              className="flex flex-col items-center gap-1.5"
            >
              <div className="flex h-14 w-full items-center justify-center rounded-2xl bg-white px-2 shadow-[0_1px_2px_rgba(4,47,46,0.15),0_10px_22px_-12px_rgba(0,0,0,0.5)] ring-1 ring-black/[0.06]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.logo}
                  alt={m.method}
                  className={m.imgClass}
                  loading="lazy"
                />
              </div>
              <span className="text-[11px] font-bold text-emerald-50/85">
                {m.method}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3.5 flex flex-wrap items-center gap-3">
          <span className="font-display font-num text-3xl font-extrabold tracking-wide drop-shadow-sm sm:text-4xl">
            {bn(PAYMENT_NUMBER)}
          </span>
          <button
            type="button"
            onClick={() => void copyNumber()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-sm font-bold ring-1 ring-white/30 backdrop-blur transition hover:bg-white/20"
          >
            {numberCopied ? (
              <CheckIcon className="h-4 w-4" />
            ) : (
              <CopyIcon className="h-4 w-4" />
            )}
            {numberCopied ? "কপি হয়েছে" : "নম্বর কপি করুন"}
          </button>
        </div>
        <ol className="bn-text mt-3.5 space-y-2 text-sm leading-relaxed text-emerald-50">
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-400 font-display text-sm font-extrabold text-amber-950">
              ১
            </span>
            উপরে থেকে প্যাকেজ বেছে, আপনার bKash / Nagad / Rocket app
            থেকে এই নম্বরে ঠিক {selectedPkg ? `৳${bn(selectedPkg.price)}` : "প্যাকেজের টাকা"} Send
            Money করুন।
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-400 font-display text-sm font-extrabold text-amber-950">
              ২
            </span>
            Payment হয়ে গেলে SMS-এ আসা Transaction ID (TrxID) টা
            নোট করে রাখুন।
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-400 font-display text-sm font-extrabold text-amber-950">
              ৩
            </span>
            নিচের ফর্মে TrxID, যে নম্বর থেকে পাঠিয়েছেন আর আপনার নাম
            দিয়ে claim পাঠান — Admin verify করে Approve করলেই মেয়াদ
            বেড়ে যাবে।
          </li>
        </ol>
      </div>

      {/* ── Claim form ── */}
      <form className="mt-5 space-y-3" onSubmit={(e) => void submitClaim(e)}>
        <h3 className="font-display flex items-center gap-2 text-base font-bold">
          <ClipboardIcon className="h-5 w-5" />
          Payment Claim পাঠান
        </h3>
        {hasPendingClaim && (
          <p className="bn-text flex items-start gap-2 rounded-2xl border border-gold-500/30 bg-gold-400/10 px-3.5 py-2.5 text-sm font-semibold text-gold-700 dark:text-gold-300">
            <HourglassIcon className="mt-0.5 h-5 w-5 shrink-0" />
            আপনার একটি claim এখন যাচাই চলছে — সেটার সিদ্ধান্ত হলে এখানে
            দেখতে পাবেন।
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>
              <ClipboardIcon />
              প্যাকেজ
            </label>
            <div className="relative">
              <select
                className={selectCls}
                value={packageKey}
                onChange={(e) => setPickedPackage(e.target.value)}
                required
              >
                {visiblePackages.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
              <SelectChevron />
            </div>
          </div>
          <div>
            <label className={labelCls}>
              <CashIcon />
              মাধ্যম
            </label>
            {/* Method picker — the genuine logos on white tiles
                (GasHisab-style); the picked tile is what the claim
                submits, same as the old <select> did. */}
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment মাধ্যম">
              {PAYMENT_METHOD_LOGOS.map((m) => {
                const active = claimMethod === m.method;
                return (
                  <button
                    key={m.method}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setClaimMethod(m.method)}
                    className={`flex flex-col items-center gap-1 rounded-2xl bg-white px-1.5 py-2 shadow-[inset_0_2px_5px_rgba(4,47,46,0.06)] ring-2 transition ${
                      active
                        ? "ring-emerald-500"
                        : "ring-emerald-900/15 hover:ring-emerald-500/50 dark:ring-white/25"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.logo}
                      alt={m.method}
                      className={
                        m.method === "Rocket"
                          ? "h-8 w-8 rounded-[8px]"
                          : "h-6 w-auto"
                      }
                      loading="lazy"
                    />
                    <span className="text-[11px] font-bold text-emerald-950">
                      {m.method}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div>
          <label className={labelCls}>
            <ClipboardIcon />
            Transaction ID (TrxID)
          </label>
          <input
            className={inputCls}
            value={trxId}
            onChange={(e) => setTrxId(e.target.value)}
            placeholder="যেমন: 9HX7K2ABCD"
            autoCapitalize="characters"
            required
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>
              <PhoneIcon />
              যে নম্বর থেকে পাঠিয়েছেন
            </label>
            <input
              className={`${inputCls} font-num`}
              value={senderNumber}
              onChange={(e) => setSenderNumber(e.target.value)}
              placeholder="01XXXXXXXXX"
              inputMode="tel"
              required
            />
          </div>
          <div>
            <label className={labelCls}>
              <UsersIcon />
              আপনার নাম (যিনি টাকা পাঠিয়েছেন)
            </label>
            <input
              className={inputCls}
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              placeholder="আপনার পুরো নাম"
              required
            />
          </div>
        </div>
        {claimError && (
          <p className="bn-text flex items-start gap-2 rounded-2xl border border-coral-500/30 bg-coral-500/10 px-3.5 py-2.5 text-sm font-semibold text-coral-700 dark:text-coral-200">
            <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
            {claimError}
          </p>
        )}
        {claimOk && (
          <p className="bn-text flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-200">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0" />
            {claimOk}
          </p>
        )}
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="submit"
          disabled={claimBusy}
          className="shadow-glow font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
        >
          <CashIcon className="h-5 w-5" />
          {claimBusy
            ? "পাঠানো হচ্ছে…"
            : `Claim পাঠান${selectedPkg ? ` — ৳${bn(selectedPkg.price)}` : ""}`}
        </motion.button>
      </form>

      {/* ── My claims ── */}
      {sub.claims.length > 0 && (
        <div className="mt-5 border-t border-dashed border-emerald-900/10 pt-4 dark:border-white/10">
          <h3 className="font-display text-base font-bold">
            আমার Payment Claim
          </h3>
          <ul className="mt-2.5 space-y-2">
            {sub.claims.map((c) => {
              const badge =
                CLAIM_STATUS_BADGES[c.status] ?? CLAIM_STATUS_BADGES.PENDING;
              return (
                <li
                  key={c.id}
                  className="flex items-center gap-3 rounded-2xl bg-emerald-600/[0.06] px-3.5 py-2.5 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10"
                >
                  <IconBadge tone="gold" size="sm">
                    <CashIcon className="h-5 w-5" />
                  </IconBadge>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {findPackage(c.package)?.label ?? c.package}
                    </span>
                    <span className="bn-text block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                      {c.method} • TrxID {c.trxId} • {fmtDay(c.createdAt)}
                    </span>
                  </span>
                  <span className="font-num shrink-0 font-extrabold text-emerald-700 dark:text-emerald-200">
                    ৳{bn(c.amount)}
                  </span>
                  <span
                    className={`bn-text shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ── Payment history ── */}
      {sub.payments.length > 0 ? (
        <div className="mt-5 border-t border-dashed border-emerald-900/10 pt-4 dark:border-white/10">
          <h3 className="font-display text-base font-bold">Payment History</h3>
          <ul className="mt-2.5 space-y-2">
            {sub.payments.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-2xl bg-emerald-600/[0.06] px-3.5 py-2.5 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10"
              >
                <IconBadge tone="emerald" size="sm">
                  <CashIcon className="h-5 w-5" />
                </IconBadge>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {findPackage(p.package)?.label ?? p.package}
                  </span>
                  <span className="bn-text block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                    {p.method}
                    {p.note ? ` • ${p.note}` : ""} • {fmtDay(p.paidAt)}
                  </span>
                </span>
                <span className="font-num shrink-0 font-extrabold text-emerald-700 dark:text-emerald-200">
                  ৳{bn(p.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="bn-text mt-4 text-sm text-emerald-900/60 dark:text-emerald-100/60">
          এখনো কোনো payment হয়নি — প্রথম মাস সম্পূর্ণ free।
        </p>
      )}
    </section>
  );
}
