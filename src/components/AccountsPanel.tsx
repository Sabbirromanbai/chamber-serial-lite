"use client";

import { useState } from "react";
import useSWR from "swr";
import { motion } from "framer-motion";
import type { DoctorDTO } from "@/lib/queue";
import {
  IconBadge,
  LogoutIcon,
  SlidersIcon,
  StethoscopeIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "./icons";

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

const inputCls =
  "w-full rounded-2xl border-2 border-emerald-900/25 bg-white px-3.5 py-2.5 text-base text-emerald-950 shadow-[inset_0_2px_5px_rgba(4,47,46,0.10)] outline-none transition placeholder:text-emerald-900/35 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/25 dark:border-white/30 dark:bg-white/15 dark:text-white dark:placeholder:text-white/40";

const labelCls =
  "mb-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-950 dark:text-emerald-50 [&>svg]:h-[1.05rem] [&>svg]:w-[1.05rem]";

async function accountsFetcher(url: string): Promise<AccountsResponse> {
  const res = await fetch(url);
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error ?? "লোড করা যায়নি।",
    );
  }
  return data as AccountsResponse;
}

/**
 * Login-account management for OWNER / SUPER_ADMIN: create STAFF and
 * DOCTOR accounts (SUPER_ADMIN may also create OWNER / SUPER_ADMIN),
 * see the chamber's accounts, and remove them. The server enforces
 * the same rules on /api/accounts — this panel is only the UI.
 */
export default function AccountsPanel({
  doctors,
  viewerRole,
  notify,
  onError,
}: {
  doctors: DoctorDTO[];
  viewerRole: string;
  notify: (message: string) => void;
  onError: (message: string) => void;
}) {
  const { data, mutate } = useSWR<AccountsResponse>(
    "/api/accounts",
    accountsFetcher,
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("STAFF");
  const [doctorId, setDoctorId] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const roleOptions =
    viewerRole === "SUPER_ADMIN"
      ? ["STAFF", "DOCTOR", "OWNER", "SUPER_ADMIN"]
      : ["STAFF", "DOCTOR"];

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    onError("");
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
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
      await mutate();
      setName("");
      setEmail("");
      setPassword("");
      setRole("STAFF");
      setDoctorId("");
      notify("নতুন অ্যাকাউন্ট তৈরি হয়েছে।");
    } catch (err) {
      onError(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    onError("");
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
      await mutate();
      notify("অ্যাকাউন্ট মুছে ফেলা হয়েছে।");
    } catch (err) {
      onError(err instanceof Error ? err.message : "কাজটি করা যায়নি।");
    } finally {
      setBusy(false);
      setConfirmingId(null);
    }
  }

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 p-4 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07] sm:p-5">
      <div className="flex items-center gap-3">
        <IconBadge tone="emerald" size="sm">
          <UsersIcon className="h-5 w-5" />
        </IconBadge>
        <h2 className="font-display text-lg font-bold">লগইন অ্যাকাউন্ট</h2>
      </div>
      <p className="bn-text mt-2 text-sm text-emerald-900/60 dark:text-emerald-100/60">
        Staff আর Doctor-দের জন্য আলাদা লগইন তৈরি করুন। Staff শুধু
        সিরিয়ালের কাজ পারবে, Doctor শুধু নিজের কিউ দেখবে।
      </p>

      {data && data.accounts.length > 0 && (
        <ul className="mt-3.5 space-y-2">
          {data.accounts.map((a) => (
            <li
              key={a.id}
              className="flex items-center gap-2 rounded-2xl bg-emerald-600/[0.06] px-3.5 py-2.5 ring-1 ring-emerald-600/10 dark:bg-white/5 dark:ring-white/10"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{a.name}</span>
                <span className="block truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                  {a.email}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-emerald-600/10 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/15 dark:text-emerald-200">
                {ROLE_LABELS[a.role] ?? a.role}
              </span>
              {confirmingId === a.id ? (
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
              )}
            </li>
          ))}
        </ul>
      )}

      <form className="mt-4 space-y-3" onSubmit={(e) => void create(e)}>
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
            {roleOptions.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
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
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <motion.button
          whileTap={{ scale: 0.97 }}
          whileHover={{ scale: 1.01 }}
          type="submit"
          disabled={busy}
          className="shadow-glow font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
        >
          <UserPlusIcon className="h-5 w-5" />
          {busy ? "তৈরি হচ্ছে…" : "অ্যাকাউন্ট তৈরি করুন"}
        </motion.button>
      </form>
    </section>
  );
}
