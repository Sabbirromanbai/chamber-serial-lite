"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { bn } from "@/lib/format";
import { fileToImageDataUrl } from "@/lib/image";
import { logoutEverywhere } from "@/lib/logout";
import { findPackage, PACKAGES, PAYMENT_METHODS } from "@/lib/pricing";
import {
  AlertIcon,
  BellIcon,
  BuildingIcon,
  CameraIcon,
  CashIcon,
  CheckIcon,
  ClipboardIcon,
  DoctorFigureIcon,
  IconBadge,
  ListIcon,
  LogoutIcon,
  SaveIcon,
  ShieldIcon,
  SlidersIcon,
  StethoscopeIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "./icons";

/**
 * The Super Admin panel (/admin) — organised like the chamber
 * Dashboard (reorganised 2026-12-09, Sabbir's order): a sidebar on
 * desktop and a bottom bar on mobile switch between sections, one
 * section on screen at a time, in this order:
 *
 *  1. Overview stats — chambers / doctors / accounts / revenue.
 *  2. Payment Claims — Owner-submitted claims to approve or reject.
 *  3. সব Chamber — every chamber with its doctors + subscription.
 *  4. সব Doctor — every doctor with their chamber; the Super Admin
 *     can edit or delete any chamber's doctors here (member edit,
 *     added 2026-12-09 on Sabbir's order).
 *  5. লেনদেন (Transactions) — the payment history.
 *  6. Payment Record — record a payment received by hand; the
 *     chamber's subscription extends at once.
 *  7. নতুন Chamber + Owner — the "access দেওয়া" step: create a
 *     chamber and its Owner account in one form. The Owner then signs
 *     in at /login and creates their own Staff / Doctor accounts.
 *  8. লগইন অ্যাকাউন্ট — every account across chambers; create
 *     Owner / Staff / Doctor accounts for any chamber, edit their
 *     name/role, or remove them.
 *
 * The server enforces SUPER_ADMIN on every call (/api/admin/chambers,
 * /api/accounts) — this component only renders the controls.
 */

interface MeUser {
  id: string;
  name: string;
  email: string;
  role: string;
  chamberId: string | null;
  doctorId: string | null;
}

interface MeResponse {
  authConfigured: boolean;
  legacyMode: boolean;
  user: MeUser | null;
}

/** One doctor of a chamber, with the full profile the Admin Panel's
 *  member edit form needs (same fields as the dashboard form). */
interface AdminDoctorItem {
  id: string;
  name: string;
  degrees: string | null;
  specialty: string | null;
  experience: string | null;
  photoUrl: string | null;
  avgMinutesPerPatient: number;
}

interface ChamberItem {
  id: string;
  name: string;
  isDefault: boolean;
  createdAt: string;
  plan: string;
  subEndsAt: string | null;
  totalPaid: number;
  doctors: AdminDoctorItem[];
  userCount: number;
  doctorCount: number;
}

interface PaymentItem {
  id: string;
  chamberId: string;
  chamberName: string;
  amount: number;
  package: string;
  months: number;
  method: string;
  note: string | null;
  paidAt: string;
}

interface PaymentsResponse {
  totalRevenue: number;
  payments: PaymentItem[];
}

interface ClaimItem {
  id: string;
  chamberId: string;
  chamberName: string;
  package: string;
  plan: string;
  months: number;
  amount: number;
  method: string;
  trxId: string;
  senderNumber: string;
  payerName: string;
  status: string;
  paymentId: string | null;
  createdAt: string;
  decidedAt: string | null;
}

interface ClaimsResponse {
  pendingCount: number;
  claims: ClaimItem[];
}

interface AccountItem {
  id: string;
  name: string;
  email: string;
  role: string;
  chamberId: string | null;
  doctorId: string | null;
  createdAt: string;
}

interface AccountsResponse {
  authConfigured: boolean;
  accounts: AccountItem[];
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  OWNER: "Owner (মালিক)",
  STAFF: "Staff (রিসেপশন)",
  DOCTOR: "Doctor (ডাক্তার)",
};

const cardCls =
  "relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-4 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07] sm:p-5";

const inputCls =
  "w-full rounded-2xl border-2 border-emerald-900/25 bg-white px-3.5 py-2.5 text-base text-emerald-950 shadow-[inset_0_2px_5px_rgba(4,47,46,0.10)] outline-none transition placeholder:text-emerald-900/35 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/25 dark:border-white/30 dark:bg-white/15 dark:text-white dark:placeholder:text-white/40";

const labelCls =
  "mb-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-950 dark:text-emerald-50 [&>svg]:h-[1.05rem] [&>svg]:w-[1.05rem]";

function fmtDate(iso: string): string {
  return bn(
    new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  );
}

/** Subscription badge for one chamber: trial / active / expired. */
function subStatus(c: ChamberItem): { text: string; cls: string } {
  const gold =
    "bg-gold-400/20 text-gold-700 ring-gold-500/30 dark:text-gold-300";
  const coral =
    "bg-coral-500/10 text-coral-600 ring-coral-500/30 dark:text-coral-300";
  const emerald =
    "bg-emerald-600/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-200";
  if (!c.subEndsAt) {
    return { text: "সাবস্ক্রিপশন সেট হয়নি", cls: coral };
  }
  const active = new Date(c.subEndsAt) > new Date();
  const date = fmtDate(c.subEndsAt);
  if (c.plan === "FREE") {
    return active
      ? { text: `Free Trial চলছে — শেষ ${date}`, cls: gold }
      : { text: `Free Trial শেষ হয়েছে — ${date}`, cls: coral };
  }
  const planLabel = c.plan === "MULTI" ? "Multiple Doctor" : "Single Doctor";
  return active
    ? { text: `${planLabel} • Active — শেষ ${date}`, cls: emerald }
    : { text: `${planLabel} • মেয়াদ শেষ — ${date}`, cls: coral };
}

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

/** The admin panel's sections — one open at a time (sidebar /
 *  bottom-bar navigation, mirroring the chamber Dashboard). */
type AdminView =
  | "overview"
  | "chambers"
  | "doctors"
  | "claims"
  | "transactions"
  | "record"
  | "new"
  | "accounts";

export default function AdminPanel() {
  const { data: me } = useSWR<MeResponse>("/api/me", jsonFetcher);
  const isAdmin = !me?.authConfigured || me?.user?.role === "SUPER_ADMIN";

  const { data: chambersData, mutate: mutateChambers } = useSWR<{
    chambers: ChamberItem[];
  }>(me && isAdmin ? "/api/admin/chambers" : null, jsonFetcher);
  const { data: accountsData, mutate: mutateAccounts } =
    useSWR<AccountsResponse>(
      me?.authConfigured && isAdmin ? "/api/accounts" : null,
      jsonFetcher,
    );
  const { data: paymentsData, mutate: mutatePayments } =
    useSWR<PaymentsResponse>(
      me && isAdmin ? "/api/admin/payments" : null,
      jsonFetcher,
    );
  const { data: claimsData, mutate: mutateClaims } = useSWR<ClaimsResponse>(
    me && isAdmin ? "/api/admin/claims" : null,
    jsonFetcher,
  );

  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(
    null,
  );
  const [view, setView] = useState<AdminView>("overview");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Signed out in Better Auth mode → the one login page.
  useEffect(() => {
    if (me?.authConfigured && !me.user) {
      window.location.href = "/login?next=/admin";
    }
  }, [me]);

  function notify(text: string) {
    setToast({ text, ok: true });
  }
  function fail(text: string) {
    setToast({ text, ok: false });
  }

  async function logout() {
    // Both sign-out paths, always — see Dashboard's logout.
    await logoutEverywhere();
    window.location.href = "/login";
  }

  const chambers = chambersData?.chambers ?? [];
  const accounts = accountsData?.accounts ?? [];
  const chamberName = (id: string | null): string => {
    if (!id) return "Platform (Super Admin)";
    return chambers.find((c) => c.id === id)?.name ?? "Chamber";
  };

  // Sections the admin may open — "নতুন চেম্বার" and "লগইন
  // অ্যাকাউন্ট" only exist once login accounts are switched on
  // (same condition their sections already render under).
  const navItems: { key: AdminView; label: string; icon: React.ReactNode }[] = [
    { key: "overview", label: "এক নজরে", icon: <ClipboardIcon className="h-6 w-6" /> },
    { key: "chambers", label: "সব চেম্বার", icon: <BuildingIcon className="h-6 w-6" /> },
    { key: "doctors", label: "সব ডাক্তার", icon: <StethoscopeIcon className="h-6 w-6" /> },
    { key: "claims", label: "Payment Claims", icon: <BellIcon className="h-6 w-6" /> },
    { key: "transactions", label: "লেনদেন", icon: <ListIcon className="h-6 w-6" /> },
    { key: "record", label: "পেমেন্ট রেকর্ড", icon: <CashIcon className="h-6 w-6" /> },
    ...(me?.authConfigured
      ? [
          { key: "new" as AdminView, label: "নতুন চেম্বার", icon: <UserPlusIcon className="h-6 w-6" /> },
          { key: "accounts" as AdminView, label: "লগইন অ্যাকাউন্ট", icon: <UsersIcon className="h-6 w-6" /> },
        ]
      : []),
  ];
  const activeView = navItems.some((n) => n.key === view) ? view : "overview";
  const pendingClaims = claimsData?.pendingCount ?? 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-14">
      {/* ── Header ─────────────────────────────────────────── */}
      <motion.header
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 17 }}
        className="shadow-panel relative mt-3 overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-emerald-600 via-emerald-800 to-teal-950 px-5 pb-6 pt-5 text-white ring-1 ring-white/25"
      >
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div
          className="animate-drift pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-gold-400/30 blur-2xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/80 to-transparent"
          aria-hidden
        />
        <div className="relative">
          {(me?.authConfigured || me?.legacyMode) && (
            <button
              onClick={() => void logout()}
              className="absolute right-0 top-0 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-coral-500/80"
            >
              <LogoutIcon className="h-4 w-4" />
              লগআউট
            </button>
          )}
          <div className="flex items-center gap-3">
            <span className="shadow-glow-gold flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 ring-1 ring-white/40">
              <ShieldIcon className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <h1 className="font-display truncate text-3xl font-extrabold leading-tight drop-shadow-sm">
                Admin Panel
              </h1>
              <p className="bn-text truncate text-sm text-emerald-100">
                {me?.user
                  ? `${me.user.name} • Super Admin`
                  : "সব Chamber আর অ্যাকাউন্ট এখান থেকে manage করুন"}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
            >
              <StethoscopeIcon className="h-4 w-4" />
              Chamber Dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
            >
              <ClipboardIcon className="h-4 w-4" />
              হোমপেজ
            </Link>
          </div>
        </div>
      </motion.header>

      {/* ── States ─────────────────────────────────────────── */}
      {!me ? (
        <div className="shimmer relative mt-5 h-40 overflow-hidden rounded-[1.75rem] bg-emerald-600/15 dark:bg-white/[0.06]" />
      ) : me.user && me.user.role !== "SUPER_ADMIN" ? (
        <section className={`${cardCls} mt-5 text-center`}>
          <IconBadge tone="coral" size="lg">
            <AlertIcon className="h-8 w-8" />
          </IconBadge>
          <h2 className="font-display mt-3 text-2xl font-extrabold">
            এই পেজ শুধু Super Admin-এর জন্য
          </h2>
          <p className="bn-text mx-auto mt-2 max-w-md text-emerald-900/65 dark:text-emerald-100/65">
            আপনি {ROLE_LABELS[me.user.role] ?? me.user.role} হিসেবে লগইন
            করেছেন। আপনার কাজের জায়গা হলো Chamber Dashboard।
          </p>
          <Link
            href="/dashboard"
            className="shadow-glow font-display mt-4 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
          >
            <StethoscopeIcon className="h-5 w-5" />
            Dashboard-এ যান
          </Link>
        </section>
      ) : (
        <>
          {!me.authConfigured && (
            <p
              className="bn-text mt-5 flex items-start gap-2 rounded-3xl border border-gold-500/30 bg-gold-400/10 px-4 py-3 text-sm font-semibold text-gold-700 dark:text-gold-300"
              role="status"
            >
              <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
              লগইন সিস্টেম এখনো চালু হয়নি — অ্যাকাউন্ট তৈরি করতে আগে
              সার্ভারে BETTER_AUTH_SECRET সেট করতে হবে। ততক্ষণ Chamber
              তালিকা শুধু দেখা যাচ্ছে।
            </p>
          )}

          {/* ── Section layout: sidebar (PC) + bottom bar (mobile),
              one section at a time — the Dashboard's pattern. ── */}
          <div className="lg:flex lg:items-start lg:gap-5">
            <aside className="sticky top-4 mt-5 hidden w-60 shrink-0 lg:block">
              <div className={cardCls}>
                <p className="font-display px-1 text-sm font-extrabold uppercase tracking-wide text-emerald-900/50 dark:text-emerald-100/50">
                  মেনু
                </p>
                <nav className="mt-2.5 space-y-1.5" aria-label="Admin মেনু">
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
                      {item.key === "claims" && pendingClaims > 0 && (
                        <span
                          className={`font-num ml-auto rounded-full px-2 py-0.5 text-xs font-extrabold ${
                            activeView === "claims"
                              ? "bg-white/20 text-white"
                              : "bg-coral-500/15 text-coral-600 dark:text-coral-300"
                          }`}
                        >
                          {bn(pendingClaims)}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
                <div className="mt-4 space-y-1.5 border-t border-dashed border-emerald-900/10 pt-3 dark:border-white/10">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-600/10 dark:text-emerald-100"
                  >
                    <StethoscopeIcon className="h-5 w-5" />
                    Chamber Dashboard
                  </Link>
                  <Link
                    href="/"
                    className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-600/10 dark:text-emerald-100"
                  >
                    <ClipboardIcon className="h-5 w-5" />
                    হোমপেজ
                  </Link>
                </div>
              </div>
            </aside>

            <div className="min-w-0 flex-1 pb-24 lg:pb-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeView}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                >
          {activeView === "overview" && (
            <>
          {/* ── Overview stats ───────────────────────────── */}
          <div className="mt-5 flex items-center gap-3 px-1">
            <IconBadge tone="emerald" size="sm">
              <ClipboardIcon className="h-5 w-5" />
            </IconBadge>
            <h2 className="font-display text-lg font-bold">এক নজরে</h2>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              {
                icon: <BuildingIcon className="h-6 w-6" />,
                label: "মোট Chamber",
                value: bn(chambers.length),
              },
              {
                icon: <StethoscopeIcon className="h-6 w-6" />,
                label: "মোট Doctor",
                value: bn(
                  chambers.reduce((sum, c) => sum + c.doctorCount, 0),
                ),
              },
              {
                icon: <UsersIcon className="h-6 w-6" />,
                label: "মোট অ্যাকাউন্ট",
                value: bn(chambers.reduce((sum, c) => sum + c.userCount, 0)),
              },
              {
                icon: <CashIcon className="h-6 w-6" />,
                label: "মোট আয়",
                value: `৳${bn(paymentsData?.totalRevenue ?? 0)}`,
              },
            ].map((s) => (
              <div
                key={s.label}
                className="flex items-center gap-2.5 rounded-3xl border border-white/50 bg-white/80 px-3.5 py-3 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]"
              >
                <IconBadge tone="emerald" size="sm">
                  {s.icon}
                </IconBadge>
                <span className="min-w-0 leading-tight">
                  <span className="font-num block truncate text-lg font-extrabold">
                    {s.value}
                  </span>
                  <span className="bn-text block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                    {s.label}
                  </span>
                </span>
              </div>
            ))}
          </div>

            </>
          )}

          {/* ── All chambers ─────────────────────────────── */}
          {activeView === "chambers" && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className={`${cardCls} mt-4`}
          >
            <div className="flex items-center gap-3">
              <IconBadge tone="emerald" size="sm">
                <BuildingIcon className="h-5 w-5" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold">সব Chamber</h2>
              <span className="font-num ml-auto rounded-full bg-emerald-600/10 px-2.5 py-1 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-600/15 dark:text-emerald-200">
                {bn(chambers.length)}টি
              </span>
            </div>
            {chambers.length === 0 ? (
              <p className="bn-text mt-3 text-sm text-emerald-900/60 dark:text-emerald-100/60">
                লোড হচ্ছে…
              </p>
            ) : (
              <ul className="mt-3.5 space-y-2">
                {chambers.map((c) => {
                  const sub = subStatus(c);
                  return (
                    <li
                      key={c.id}
                      className="rounded-2xl bg-emerald-600/[0.06] px-3.5 py-3 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10"
                    >
                      {/* Stacked rows (mobile fix, 2026-12-09): the old
                          single flex row put a shrink-0 plan badge next
                          to the name/stats column — on a ~360px screen
                          the badge claimed its full max-content width,
                          crushed the stats text into a character-wide
                          column and overlapped it. Now: name row, badge
                          on its own row, stats in a 3-column grid,
                          doctor chips below. */}
                      <div className="flex items-center gap-3">
                        <IconBadge tone="gold" size="sm">
                          <BuildingIcon className="h-5 w-5" />
                        </IconBadge>
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="truncate font-semibold">
                            {c.name}
                          </span>
                          {c.isDefault && (
                            <span className="shrink-0 rounded-full bg-gold-400/25 px-2 py-0.5 text-xs font-bold text-gold-700 ring-1 ring-gold-500/30 dark:text-gold-300">
                              প্রথম Chamber
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="mt-2.5">
                        <span
                          className={`bn-text inline-block rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${sub.cls}`}
                        >
                          {sub.text}
                        </span>
                      </div>
                      <dl className="mt-3 grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-white/60 px-2 py-2 text-center ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10">
                          <dt className="bn-text text-[0.68rem] font-semibold leading-tight text-emerald-900/55 dark:text-emerald-100/55">
                            Doctor
                          </dt>
                          <dd className="font-num mt-0.5 text-sm font-extrabold">
                            {bn(c.doctorCount)} জন
                          </dd>
                        </div>
                        <div className="rounded-xl bg-white/60 px-2 py-2 text-center ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10">
                          <dt className="bn-text text-[0.68rem] font-semibold leading-tight text-emerald-900/55 dark:text-emerald-100/55">
                            লগইন অ্যাকাউন্ট
                          </dt>
                          <dd className="font-num mt-0.5 text-sm font-extrabold">
                            {bn(c.userCount)}টি
                          </dd>
                        </div>
                        <div className="rounded-xl bg-white/60 px-2 py-2 text-center ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10">
                          <dt className="bn-text text-[0.68rem] font-semibold leading-tight text-emerald-900/55 dark:text-emerald-100/55">
                            মোট পরিশোধ
                          </dt>
                          <dd className="font-num mt-0.5 text-sm font-extrabold">
                            ৳{bn(c.totalPaid)}
                          </dd>
                        </div>
                      </dl>
                      {c.doctors.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 pl-1">
                          {c.doctors.map((d) => (
                            <span
                              key={d.id}
                              className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-600/15 dark:bg-white/10 dark:text-emerald-50"
                            >
                              <StethoscopeIcon className="h-3.5 w-3.5" />
                              {d.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.section>

          )}

          {/* ── All doctors, with their chamber ──────────── */}
          {activeView === "doctors" && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className={`${cardCls} mt-4`}
          >
            <div className="flex items-center gap-3">
              <IconBadge tone="emerald" size="sm">
                <StethoscopeIcon className="h-5 w-5" />
              </IconBadge>
              <h2 className="font-display text-lg font-bold">সব Doctor</h2>
              <span className="font-num ml-auto rounded-full bg-emerald-600/10 px-2.5 py-1 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-600/15 dark:text-emerald-200">
                {bn(chambers.reduce((sum, c) => sum + c.doctorCount, 0))} জন
              </span>
            </div>
            {chambers.every((c) => c.doctors.length === 0) ? (
              <p className="bn-text mt-3 text-sm text-emerald-900/60 dark:text-emerald-100/60">
                এখনো কোনো Doctor যোগ হয়নি।
              </p>
            ) : (
              <ul className="mt-3.5 space-y-2">
                {chambers.flatMap((c) =>
                  c.doctors.map((d) => (
                    <AdminDoctorRow
                      key={d.id}
                      doctor={d}
                      chamberName={c.name}
                      notify={notify}
                      fail={fail}
                      onChanged={() => void mutateChambers()}
                    />
                  )),
                )}
              </ul>
            )}
          </motion.section>

          )}

          {/* ── Payment claims (Owner পাঠানো) ────────────── */}
          {activeView === "claims" && (
          <PaymentClaimsSection
            claims={claimsData?.claims ?? []}
            notify={notify}
            fail={fail}
            onChanged={() => {
              void mutateClaims();
              void mutatePayments();
              void mutateChambers();
            }}
          />

          )}

          {/* ── Transactions (history) ───────────────────── */}
          {activeView === "transactions" && (
          <TransactionsSection payments={paymentsData?.payments ?? []} />

          )}

          {/* ── Record a payment by hand ─────────────────── */}
          {activeView === "record" && (
          <RecordPaymentSection
            chambers={chambers}
            notify={notify}
            fail={fail}
            onChanged={() => {
              void mutatePayments();
              void mutateChambers();
            }}
          />

          )}

          {/* ── New chamber + owner (access দেওয়া) ──────── */}
          {me.authConfigured && activeView === "new" && (
            <CreateChamberForm
              notify={notify}
              fail={fail}
              onCreated={() => {
                void mutateChambers();
                void mutateAccounts();
              }}
            />
          )}

          {/* ── Accounts ─────────────────────────────────── */}
          {me.authConfigured && activeView === "accounts" && (
            <AccountsSection
              accounts={accounts}
              chambers={chambers}
              chamberName={chamberName}
              selfId={me.user?.id ?? null}
              notify={notify}
              fail={fail}
              onChanged={() => {
                void mutateAccounts();
                void mutateChambers();
              }}
            />
          )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>


          {/* ── Bottom bar (mobile) — scrollable section nav ── */}
          <nav
            className="fixed inset-x-0 bottom-0 z-40 overflow-x-auto border-t border-white/40 bg-white/85 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(4,47,46,0.15)] backdrop-blur-xl dark:border-white/10 dark:bg-emerald-950/85 lg:hidden"
            aria-label="Admin মেনু"
          >
            <div className="flex min-w-max items-stretch px-1.5 py-1.5">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setView(item.key)}
                  aria-current={activeView === item.key ? "page" : undefined}
                  className={`relative flex min-w-[4.6rem] flex-col items-center gap-1 rounded-2xl px-2.5 py-2 text-[0.68rem] font-bold transition active:scale-95 ${
                    activeView === item.key
                      ? "text-emerald-700 dark:text-emerald-200"
                      : "text-emerald-900/55 dark:text-emerald-100/55"
                  }`}
                >
                  {activeView === item.key && (
                    <motion.span
                      layoutId="admin-bottom-bar-pill"
                      className="absolute inset-x-1 top-1 bottom-1 rounded-2xl bg-emerald-600/10 ring-1 ring-emerald-600/20 dark:bg-emerald-400/15"
                    />
                  )}
                  <span className="relative">{item.icon}</span>
                  <span className="bn-text relative whitespace-nowrap leading-none">
                    {item.label}
                  </span>
                  {item.key === "claims" && pendingClaims > 0 && (
                    <span className="font-num absolute right-1.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral-500 px-1 text-[0.6rem] font-extrabold text-white">
                      {bn(pendingClaims)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </nav>

        </>
      )}

      {/* ── Toast ──────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-5">
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              className={`pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-2xl px-4 py-3 text-white shadow-panel ring-1 ring-white/30 ${
                toast.ok
                  ? "bg-gradient-to-r from-emerald-500 to-teal-600"
                  : "bg-gradient-to-r from-coral-500 to-coral-600"
              }`}
              role="status"
            >
              {toast.ok ? (
                <CheckIcon className="h-5 w-5 shrink-0" />
              ) : (
                <AlertIcon className="h-5 w-5 shrink-0" />
              )}
              <span className="bn-text min-w-0 font-semibold">
                {toast.text}
              </span>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── One doctor in সব Doctor: profile, edit + delete ─────────────
 * Member edit for the Super Admin (Sabbir's order, 2026-12-09):
 * the same profile fields and the same /api/doctors/[id] endpoints
 * the chamber dashboard uses — the server re-checks the role and
 * the chamber scope on every call. */

function AdminDoctorPhotoField({
  value,
  onChange,
  fail,
}: {
  value: string;
  onChange: (next: string) => void;
  fail: (message: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const isUpload = value.startsWith("data:");

  async function pick(file: File | undefined) {
    if (!file) return;
    setPicking(true);
    try {
      onChange(await fileToImageDataUrl(file, 320));
    } catch (err) {
      fail(err instanceof Error ? err.message : "ছবি আপলোড করা যায়নি।");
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
            className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-emerald-500/40"
          />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 ring-2 ring-emerald-500/30">
            <DoctorFigureIcon className="h-8 w-8" />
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
            {picking
              ? "ছবি তৈরি হচ্ছে…"
              : value
                ? "ছবি বদলান"
                : "ছবি আপলোড করুন"}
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

function AdminDoctorRow({
  doctor,
  chamberName,
  notify,
  fail,
  onChanged,
}: {
  doctor: AdminDoctorItem;
  chamberName: string;
  notify: (message: string) => void;
  fail: (message: string) => void;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(doctor.name);
  const [degrees, setDegrees] = useState(doctor.degrees ?? "");
  const [specialty, setSpecialty] = useState(doctor.specialty ?? "");
  const [experience, setExperience] = useState(doctor.experience ?? "");
  const [photoUrl, setPhotoUrl] = useState(doctor.photoUrl ?? "");
  const [avg, setAvg] = useState(String(doctor.avgMinutesPerPatient));
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/doctors/${doctor.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          degrees,
          specialty,
          experience,
          photoUrl,
          avgMinutesPerPatient: Number(avg),
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ?? "সেভ করা যায়নি।",
        );
      }
      setOpen(false);
      onChanged();
      notify("ডাক্তারের প্রোফাইল সেভ হয়েছে।");
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await fetch(`/api/doctors/${doctor.id}`, {
        method: "DELETE",
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ?? "মোছা যায়নি।",
        );
      }
      onChanged();
      notify("ডাক্তারকে মুছে ফেলা হয়েছে।");
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <li className="rounded-2xl bg-emerald-600/[0.06] px-3.5 py-3 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10">
      <div className="flex items-center gap-3">
        {doctor.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={doctor.photoUrl}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-gold-500/30"
          />
        ) : (
          <IconBadge tone="gold" size="sm">
            <StethoscopeIcon className="h-5 w-5" />
          </IconBadge>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{doctor.name}</span>
          {doctor.specialty && (
            <span className="bn-text block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
              {doctor.specialty}
              {doctor.degrees ? ` • ${doctor.degrees}` : ""}
            </span>
          )}
        </span>
        <span className="inline-flex max-w-[38%] shrink-0 items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-600/15 dark:bg-white/10 dark:text-emerald-100">
          <BuildingIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{chamberName}</span>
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
          <AdminDoctorPhotoField
            value={photoUrl}
            onChange={setPhotoUrl}
            fail={fail}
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
              disabled={busy}
              className="shadow-glow font-display inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
            >
              <SaveIcon className="h-5 w-5" />
              {busy ? "সেভ হচ্ছে…" : "সেভ করুন"}
            </motion.button>
            {confirmingDelete ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void remove()}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-coral-500 px-3.5 font-semibold text-white transition hover:bg-coral-600 disabled:opacity-40"
                >
                  <XIcon className="h-4 w-4" />
                  সত্যিই মুছুন
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmingDelete(false)}
                  className="inline-flex items-center rounded-2xl border border-emerald-600/40 px-3.5 font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-40 dark:text-emerald-200"
                >
                  না
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-coral-500/50 px-3.5 font-semibold text-coral-600 transition hover:bg-coral-500 hover:text-white disabled:opacity-40 dark:text-coral-400"
              >
                <XIcon className="h-4 w-4" />
                মুছুন
              </button>
            )}
          </div>
          <p className="bn-text text-xs text-emerald-900/55 dark:text-emerald-100/55">
            Chamber-এর একমাত্র Doctor হলে, বা আজ তার রোগী থাকলে মোছা
            যাবে না — server নিজে আটকে দেবে।
          </p>
        </form>
      )}
    </li>
  );
}

/* ── Create chamber + its Owner account ──────────────────────── */

function CreateChamberForm({
  notify,
  fail,
  onCreated,
}: {
  notify: (message: string) => void;
  fail: (message: string) => void;
  onCreated: () => void;
}) {
  const [chamberName, setChamberName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/chambers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chamberName,
          ownerName,
          ownerEmail,
          ownerPassword,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "Chamber তৈরি করা যায়নি।",
        );
      }
      setChamberName("");
      setOwnerName("");
      setOwnerEmail("");
      setOwnerPassword("");
      onCreated();
      notify(
        "Chamber আর Owner অ্যাকাউন্ট তৈরি হয়েছে — Owner এখন চেম্বার লগইন দিয়ে ঢুকতে পারবেন।",
      );
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06 }}
      className={`${cardCls} mt-4`}
    >
      <div className="flex items-center gap-3">
        <IconBadge tone="gold" size="sm">
          <UserPlusIcon className="h-5 w-5" />
        </IconBadge>
        <h2 className="font-display text-lg font-bold">
          নতুন Chamber-কে Access দিন
        </h2>
      </div>
      <p className="bn-text mt-2 text-sm text-emerald-900/60 dark:text-emerald-100/60">
        Chamber আর তার Owner (মালিক)-এর লগইন একসাথে তৈরি হবে। Owner
        নিজে <span className="font-semibold">চেম্বার লগইন</span> দিয়ে
        ঢুকে তার Staff আর Doctor-দের অ্যাকাউন্ট বানাবেন।
      </p>
      <form className="mt-4 space-y-3" onSubmit={(e) => void create(e)}>
        <div>
          <label className={labelCls}>
            <BuildingIcon />
            Chamber / Clinic-এর নাম
          </label>
          <input
            className={inputCls}
            value={chamberName}
            onChange={(e) => setChamberName(e.target.value)}
            placeholder="যেমন: City Diagnostic Chamber"
            required
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>
              <UserPlusIcon />
              Owner-এর নাম
            </label>
            <input
              className={inputCls}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelCls}>
              <SlidersIcon />
              Owner-এর ইমেইল (লগইনের জন্য)
            </label>
            <input
              className={inputCls}
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>
            <LogoutIcon />
            Owner-এর পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
          </label>
          <input
            className={inputCls}
            type="password"
            value={ownerPassword}
            onChange={(e) => setOwnerPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="submit"
          disabled={busy}
          className="shadow-glow-gold font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-2.5 font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105 disabled:opacity-40"
        >
          <UserPlusIcon className="h-5 w-5" />
          {busy ? "তৈরি হচ্ছে…" : "Chamber + Owner তৈরি করুন"}
        </motion.button>
      </form>
    </motion.section>
  );
}

/* ── All login accounts, across chambers ─────────────────────── */

function AccountsSection({
  accounts,
  chambers,
  chamberName,
  selfId,
  notify,
  fail,
  onChanged,
}: {
  accounts: AccountItem[];
  chambers: ChamberItem[];
  chamberName: (id: string | null) => string;
  selfId: string | null;
  notify: (message: string) => void;
  fail: (message: string) => void;
  onChanged: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("OWNER");
  const [chamberId, setChamberId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  // Member edit (2026-12-09): name + role of an existing account.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("STAFF");
  const [editChamberId, setEditChamberId] = useState("");
  const [editDoctorId, setEditDoctorId] = useState("");

  const effectiveChamberId =
    chamberId || chambers[0]?.id || "main";
  const doctorOptions =
    chambers.find((c) => c.id === effectiveChamberId)?.doctors ?? [];

  /** True when this Owner is the chamber's ONLY Owner account —
   *  the delete confirm must warn about it (Sabbir's rule). */
  function isLastOwner(a: AccountItem): boolean {
    return (
      a.role === "OWNER" &&
      accounts.filter(
        (x) => x.role === "OWNER" && x.chamberId === a.chamberId,
      ).length <= 1
    );
  }

  function startEdit(a: AccountItem) {
    setEditingId(a.id);
    setEditName(a.name);
    setEditRole(a.role);
    setEditChamberId(a.chamberId ?? "");
    setEditDoctorId(a.doctorId ?? "");
    setConfirmingId(null);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          name: editName,
          role: editRole,
          chamberId:
            editRole === "SUPER_ADMIN"
              ? undefined
              : editChamberId || undefined,
          doctorId: editRole === "DOCTOR" ? editDoctorId : undefined,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ?? "সেভ করা যায়নি।",
        );
      }
      setEditingId(null);
      onChanged();
      notify("অ্যাকাউন্ট আপডেট হয়েছে।");
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          chamberId: role === "SUPER_ADMIN" ? undefined : effectiveChamberId,
          doctorId: role === "DOCTOR" ? doctorId : undefined,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "অ্যাকাউন্ট তৈরি করা যায়নি।",
        );
      }
      setName("");
      setEmail("");
      setPassword("");
      setRole("OWNER");
      setDoctorId("");
      onChanged();
      notify("নতুন অ্যাকাউন্ট তৈরি হয়েছে।");
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/accounts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ?? "মোছা যায়নি।",
        );
      }
      onChanged();
      notify("অ্যাকাউন্ট মুছে ফেলা হয়েছে।");
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
      setConfirmingId(null);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.12 }}
      className={`${cardCls} mt-4`}
    >
      <div className="flex items-center gap-3">
        <IconBadge tone="emerald" size="sm">
          <UsersIcon className="h-5 w-5" />
        </IconBadge>
        <h2 className="font-display text-lg font-bold">লগইন অ্যাকাউন্ট</h2>
        <span className="font-num ml-auto rounded-full bg-emerald-600/10 px-2.5 py-1 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-600/15 dark:text-emerald-200">
          {bn(accounts.length)}টি
        </span>
      </div>

      {accounts.length > 0 && (
        <ul className="mt-3.5 space-y-2">
          {accounts.map((a) => {
            const editingThis = editingId === a.id;
            const editChamberEffective =
              editChamberId || a.chamberId || chambers[0]?.id || "main";
            const editDoctorOptions =
              chambers.find((c) => c.id === editChamberEffective)
                ?.doctors ?? [];
            return (
            <li
              key={a.id}
              className="rounded-2xl bg-emerald-600/[0.06] px-3.5 py-2.5 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10"
            >
              <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {a.name}
                  {a.id === selfId && (
                    <span className="ml-2 rounded-full bg-gold-400/25 px-2 py-0.5 text-xs font-bold text-gold-700 ring-1 ring-gold-500/30 dark:text-gold-300">
                      আপনি
                    </span>
                  )}
                </span>
                <span className="block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                  {a.email} • {chamberName(a.chamberId)}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-emerald-600/10 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/15 dark:text-emerald-200">
                {ROLE_LABELS[a.role] ?? a.role}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  editingThis ? setEditingId(null) : startEdit(a)
                }
                aria-expanded={editingThis}
                className="font-display shrink-0 rounded-full bg-emerald-600/10 px-3 py-1.5 text-xs font-bold text-emerald-800 ring-1 ring-emerald-600/25 transition active:scale-95 disabled:opacity-40 dark:text-emerald-100"
              >
                {editingThis ? "বন্ধ করুন" : "এডিট"}
              </button>
              {a.id !== selfId &&
                (confirmingId === a.id ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void remove(a.id)}
                      className="shrink-0 rounded-xl bg-coral-500 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-40"
                    >
                      সত্যিই মুছুন
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmingId(null)}
                      className="shrink-0 rounded-xl border border-emerald-600/40 px-2.5 py-1.5 text-xs font-bold text-emerald-700 disabled:opacity-40 dark:text-emerald-200"
                    >
                      না
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    title="অ্যাকাউন্ট মুছুন"
                    aria-label={`${a.name}-এর অ্যাকাউন্ট মুছুন`}
                    disabled={busy}
                    onClick={() => setConfirmingId(a.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-coral-500/10 ring-1 ring-coral-500/25 transition hover:bg-coral-500 hover:text-white disabled:opacity-40"
                  >
                    <XIcon className="h-4 w-4" />
                  </button>
                ))}
              </div>
              {confirmingId === a.id && isLastOwner(a) && (
                <p className="bn-text mt-2 flex items-start gap-1.5 rounded-xl bg-coral-500/10 px-3 py-2 text-xs font-semibold text-coral-700 ring-1 ring-coral-500/25 dark:text-coral-300">
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  সতর্কতা: ইনি এই Chamber-এর একমাত্র Owner। এই
                  অ্যাকাউন্ট মুছলে Chamber-টির কোনো Owner থাকবে না —
                  Owner ছাড়া Chamber চালানো যাবে না।
                </p>
              )}
              {editingThis && (
                <form
                  className="mt-3 space-y-2.5 border-t border-emerald-600/10 pt-3 dark:border-white/10"
                  onSubmit={(e) => void saveEdit(e)}
                >
                  <div>
                    <label className={labelCls}>
                      <UserPlusIcon />
                      নাম
                    </label>
                    <input
                      className={inputCls}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>
                        <UsersIcon />
                        ভূমিকা (Role)
                      </label>
                      <select
                        className={inputCls}
                        value={editRole}
                        disabled={a.id === selfId}
                        onChange={(e) => {
                          setEditRole(e.target.value);
                          setEditDoctorId("");
                        }}
                      >
                        <option value="OWNER">Owner (মালিক)</option>
                        <option value="STAFF">Staff (রিসেপশন)</option>
                        <option value="DOCTOR">Doctor (ডাক্তার)</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                      </select>
                      {a.id === selfId && (
                        <p className="bn-text mt-1 text-xs text-emerald-900/55 dark:text-emerald-100/55">
                          নিজের ভূমিকা নিজে বদলানো যায় না।
                        </p>
                      )}
                    </div>
                    {editRole !== "SUPER_ADMIN" && (
                      <div>
                        <label className={labelCls}>
                          <BuildingIcon />
                          কোন Chamber-এর?
                        </label>
                        <select
                          className={inputCls}
                          value={editChamberEffective}
                          onChange={(e) => {
                            setEditChamberId(e.target.value);
                            setEditDoctorId("");
                          }}
                        >
                          {chambers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                  {editRole === "DOCTOR" && (
                    <div>
                      <label className={labelCls}>
                        <StethoscopeIcon />
                        কোন ডাক্তারের অ্যাকাউন্ট?
                      </label>
                      <select
                        className={inputCls}
                        value={editDoctorId}
                        onChange={(e) => setEditDoctorId(e.target.value)}
                        required
                      >
                        <option value="">— ডাক্তার বেছে নিন —</option>
                        {editDoctorOptions.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      disabled={busy}
                      className="shadow-glow font-display inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
                    >
                      <SaveIcon className="h-5 w-5" />
                      {busy ? "সেভ হচ্ছে…" : "সেভ করুন"}
                    </motion.button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center rounded-2xl border border-emerald-600/40 px-3.5 font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-40 dark:text-emerald-200"
                    >
                      বাতিল
                    </button>
                  </div>
                </form>
              )}
            </li>
            );
          })}
        </ul>
      )}

      <form className="mt-4 space-y-3" onSubmit={(e) => void create(e)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>
              <UserPlusIcon />
              নাম
            </label>
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelCls}>
              <SlidersIcon />
              ইমেইল (লগইনের জন্য)
            </label>
            <input
              className={inputCls}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>
            <LogoutIcon />
            পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
          </label>
          <input
            className={inputCls}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>
              <UsersIcon />
              ভূমিকা (Role)
            </label>
            <select
              className={inputCls}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="OWNER">Owner (মালিক)</option>
              <option value="STAFF">Staff (রিসেপশন)</option>
              <option value="DOCTOR">Doctor (ডাক্তার)</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
          {role !== "SUPER_ADMIN" && (
            <div>
              <label className={labelCls}>
                <BuildingIcon />
                কোন Chamber-এর?
              </label>
              <select
                className={inputCls}
                value={effectiveChamberId}
                onChange={(e) => {
                  setChamberId(e.target.value);
                  setDoctorId("");
                }}
              >
                {chambers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        {role === "DOCTOR" && (
          <div>
            <label className={labelCls}>
              <StethoscopeIcon />
              কোন ডাক্তারের অ্যাকাউন্ট?
            </label>
            <select
              className={inputCls}
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              <option value="">— ডাক্তার বেছে নিন —</option>
              {doctorOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="submit"
          disabled={busy}
          className="shadow-glow font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
        >
          <UserPlusIcon className="h-5 w-5" />
          {busy ? "তৈরি হচ্ছে…" : "অ্যাকাউন্ট তৈরি করুন"}
        </motion.button>
      </form>
    </motion.section>
  );
}

/* ── Transactions: record a payment + recent history ─────────── */

/* ── Record a payment received by hand ─────────────────────── */

function RecordPaymentSection({
  chambers,
  notify,
  fail,
  onChanged,
}: {
  chambers: ChamberItem[];
  notify: (message: string) => void;
  fail: (message: string) => void;
  onChanged: () => void;
}) {
  const [chamberId, setChamberId] = useState("");
  const [packageKey, setPackageKey] = useState(PACKAGES[0].key);
  const [amount, setAmount] = useState(String(PACKAGES[0].price));
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const effectiveChamberId = chamberId || chambers[0]?.id || "";

  function pickPackage(key: string) {
    setPackageKey(key);
    const pkg = findPackage(key);
    if (pkg) setAmount(String(pkg.price));
  }

  async function record(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveChamberId) {
      fail("আগে একটা Chamber তৈরি করুন।");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chamberId: effectiveChamberId,
          package: packageKey,
          amount: Number(amount),
          method,
          note,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "Payment record করা যায়নি।",
        );
      }
      setNote("");
      onChanged();
      notify("Payment record হয়েছে — Chamber-এর মেয়াদ বাড়িয়ে দেওয়া হয়েছে।");
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className={`${cardCls} mt-4`}
    >
      <div className="flex items-center gap-3">
        <IconBadge tone="gold" size="sm">
          <CashIcon className="h-5 w-5" />
        </IconBadge>
        <h2 className="font-display text-lg font-bold">Payment Record</h2>
      </div>
      <p className="bn-text mt-2 text-sm text-emerald-900/60 dark:text-emerald-100/60">
        Chamber হাতে টাকা দিলে এখানে record করুন — সাথে সাথে ওই
        Chamber-এর সাবস্ক্রিপশনের মেয়াদ প্যাকেজ অনুযায়ী বেড়ে যাবে।
      </p>
      <form className="mt-4 space-y-3" onSubmit={(e) => void record(e)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>
              <BuildingIcon />
              Chamber
            </label>
            <select
              className={inputCls}
              value={effectiveChamberId}
              onChange={(e) => setChamberId(e.target.value)}
              required
            >
              {chambers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>
              <ClipboardIcon />
              প্যাকেজ
            </label>
            <select
              className={inputCls}
              value={packageKey}
              onChange={(e) => pickPackage(e.target.value)}
              required
            >
              {PACKAGES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>
              <CashIcon />
              টাকার পরিমাণ (৳)
            </label>
            <input
              className={`${inputCls} font-num`}
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelCls}>
              <SlidersIcon />
              মাধ্যম
            </label>
            <select
              className={inputCls}
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              required
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>
            <ClipboardIcon />
            নোট (ঐচ্ছিক)
          </label>
          <input
            className={inputCls}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="যেমন: bKash TrxID বা কোনো মন্তব্য"
          />
        </div>
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="submit"
          disabled={busy}
          className="shadow-glow font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
        >
          <CashIcon className="h-5 w-5" />
          {busy ? "Record হচ্ছে…" : "Payment Record করুন"}
        </motion.button>
      </form>
    </motion.section>
  );
}

/* ── Transactions: the payment history ─────────────────────── */

function TransactionsSection({ payments }: { payments: PaymentItem[] }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className={`${cardCls} mt-4`}
    >
      <div className="flex items-center gap-3">
        <IconBadge tone="gold" size="sm">
          <ClipboardIcon className="h-5 w-5" />
        </IconBadge>
        <h2 className="font-display text-lg font-bold">লেনদেন (Transactions)</h2>
        <span className="font-num ml-auto rounded-full bg-emerald-600/10 px-2.5 py-1 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-600/15 dark:text-emerald-200">
          {bn(payments.length)}টি
        </span>
      </div>
      {payments.length === 0 ? (
        <p className="bn-text mt-3 text-sm text-emerald-900/60 dark:text-emerald-100/60">
          এখনো কোনো payment record হয়নি।
        </p>
      ) : (
        <ul className="mt-3.5 max-h-96 space-y-2 overflow-y-auto pr-1">
          {payments.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-3 rounded-2xl bg-emerald-600/[0.06] px-3.5 py-2.5 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10"
            >
              <IconBadge tone="emerald" size="sm">
                <CashIcon className="h-5 w-5" />
              </IconBadge>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {p.chamberName}
                </span>
                <span className="bn-text block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                  {findPackage(p.package)?.label ?? p.package} • {p.method}
                  {p.note ? ` • ${p.note}` : ""} • {fmtDate(p.paidAt)}
                </span>
              </span>
              <span className="font-num shrink-0 text-base font-extrabold text-emerald-700 dark:text-emerald-200">
                ৳{bn(p.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}

/* ── Payment claims: Owner-submitted, Admin decides ──────────── */

const CLAIM_BADGES: Record<string, { label: string; cls: string }> = {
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

function PaymentClaimsSection({
  claims,
  notify,
  fail,
  onChanged,
}: {
  claims: ClaimItem[];
  notify: (message: string) => void;
  fail: (message: string) => void;
  onChanged: () => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const pending = claims.filter((c) => c.status === "PENDING");
  const decided = claims.filter((c) => c.status !== "PENDING");

  async function decide(claim: ClaimItem, action: "APPROVE" | "REJECT") {
    setBusyId(claim.id);
    try {
      const res = await fetch("/api/admin/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claimId: claim.id, action }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "সিদ্ধান্ত দেওয়া যায়নি।",
        );
      }
      onChanged();
      notify(
        action === "APPROVE"
          ? `${claim.chamberName}-এর claim Approve হয়েছে — Payment record হয়ে মেয়াদ বেড়ে গেছে।`
          : `${claim.chamberName}-এর claim Reject করা হয়েছে।`,
      );
    } catch (err) {
      fail(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.03 }}
      className={`${cardCls} mt-4`}
    >
      <div className="flex items-center gap-3">
        <IconBadge tone="gold" size="sm">
          <ClipboardIcon className="h-5 w-5" />
        </IconBadge>
        <h2 className="font-display text-lg font-bold">
          Payment Claim (Owner পাঠিয়েছে)
        </h2>
        <span className="font-num ml-auto rounded-full bg-gold-400/20 px-2.5 py-1 text-sm font-extrabold text-gold-700 ring-1 ring-gold-500/25 dark:text-gold-300">
          {bn(pending.length)}টি pending
        </span>
      </div>
      <p className="bn-text mt-2 text-sm text-emerald-900/60 dark:text-emerald-100/60">
        Owner-রা bKash / Nagad / Rocket-এ টাকা পাঠিয়ে claim পাঠায়।
        টাকা সত্যিই এসেছে কিনা নিজের নম্বরে verify করে তারপর Approve
        করুন — Approve করলেই Payment record হয়ে ওই Chamber-এর মেয়াদ
        বেড়ে যাবে। টাকা না এলে Reject করুন।
      </p>

      {pending.length === 0 && decided.length === 0 && (
        <p className="bn-text mt-3 text-sm text-emerald-900/60 dark:text-emerald-100/60">
          এখনো কোনো claim আসেনি।
        </p>
      )}

      {pending.length > 0 && (
        <ul className="mt-3.5 space-y-2">
          {pending.map((c) => (
            <li
              key={c.id}
              className="rounded-2xl border border-gold-500/25 bg-gold-400/[0.07] px-3.5 py-3 dark:bg-gold-400/[0.05]"
            >
              <div className="flex items-start gap-3">
                <IconBadge tone="gold" size="sm">
                  <CashIcon className="h-5 w-5" />
                </IconBadge>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {c.chamberName}
                  </span>
                  <span className="bn-text block text-xs leading-relaxed text-emerald-900/65 dark:text-emerald-100/65">
                    {findPackage(c.package)?.label ?? c.package} •{" "}
                    {c.method}
                    <br />
                    TrxID: <span className="font-num font-bold">{c.trxId}</span>
                    {" • "}পাঠিয়েছে: {c.payerName} ({c.senderNumber})
                    <br />
                    {fmtDate(c.createdAt)}
                  </span>
                </span>
                <span className="font-num shrink-0 text-base font-extrabold text-emerald-700 dark:text-emerald-200">
                  ৳{bn(c.amount)}
                </span>
              </div>
              <div className="mt-2.5 flex gap-2">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={busyId === c.id}
                  onClick={() => void decide(c, "APPROVE")}
                  className="shadow-glow font-display inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2 text-sm font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
                >
                  <CheckIcon className="h-4 w-4" />
                  {busyId === c.id ? "হচ্ছে…" : "Approve — মেয়াদ বাড়ান"}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={busyId === c.id}
                  onClick={() => void decide(c, "REJECT")}
                  className="font-display inline-flex items-center justify-center gap-1.5 rounded-xl border border-coral-500/40 px-4 py-2 text-sm font-bold text-coral-600 transition hover:bg-coral-500 hover:text-white disabled:opacity-40 dark:text-coral-300"
                >
                  <XIcon className="h-4 w-4" />
                  Reject
                </motion.button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {decided.length > 0 && (
        <ul className="mt-4 max-h-96 space-y-2 overflow-y-auto border-t border-dashed border-emerald-900/10 pr-1 pt-3.5 dark:border-white/10">
          {decided.map((c) => {
            const badge = CLAIM_BADGES[c.status] ?? CLAIM_BADGES.PENDING;
            return (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-2xl bg-emerald-600/[0.06] px-3.5 py-2.5 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10"
              >
                <IconBadge tone="emerald" size="sm">
                  <CashIcon className="h-5 w-5" />
                </IconBadge>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {c.chamberName}
                  </span>
                  <span className="bn-text block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                    {findPackage(c.package)?.label ?? c.package} •{" "}
                    {c.method} • TrxID {c.trxId} •{" "}
                    {c.decidedAt ? fmtDate(c.decidedAt) : fmtDate(c.createdAt)}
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
      )}
    </motion.section>
  );
}
