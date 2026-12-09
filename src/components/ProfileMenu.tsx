"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { motion, AnimatePresence } from "framer-motion";
import { logoutEverywhere } from "@/lib/logout";

async function meFetcher(url: string): Promise<MeResponse> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("me fetch failed");
  return (await res.json()) as MeResponse;
}
import {
  AlertIcon,
  CheckIcon,
  HeartPulseIcon,
  LogoutIcon,
  QrIcon,
  ShieldIcon,
  StethoscopeIcon,
  UserPlusIcon,
  XIcon,
} from "./icons";

/**
 * Header account area for the landing page.
 *
 * Signed out (or auth not configured): the plain লগইন button, as
 * before. Signed in: the user's profile picture (or initials) with
 * a dropdown — name/email/role, Dashboard, the platform owner's
 * all-chambers page (his account only), the services (live serial
 * page, QR poster), a profile-picture upload, and logout. The
 * picture is uploaded from
 * a local file: the browser shrinks it to a small square data URL
 * and saves it on the account via /api/profile — no external file
 * storage involved.
 */

type MeUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
} | null;

type MeResponse = { authConfigured: boolean; user: MeUser };

const ROLE_LABEL: Record<string, string> = {
  // No "Admin / Super Admin" wording anywhere public (owner's rule,
  // 2026-12-09) — the platform owner's badge says what he is instead.
  SUPER_ADMIN: "প্ল্যাটফর্ম মালিক",
  OWNER: "Owner",
  STAFF: "Staff",
  DOCTOR: "Doctor",
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function Avatar({
  user,
  sizeCls,
  textCls,
}: {
  user: NonNullable<MeUser>;
  sizeCls: string;
  textCls: string;
}) {
  if (user.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.image}
        alt={user.name}
        className={`${sizeCls} shrink-0 rounded-full object-cover ring-2 ring-white/60`}
      />
    );
  }
  return (
    <span
      className={`${sizeCls} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 font-display font-extrabold text-white ring-2 ring-white/60 ${textCls}`}
      aria-hidden
    >
      {initials(user.name)}
    </span>
  );
}

/** Shrink a picked image file to a small square JPEG data URL. */
async function fileToAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const draw = (size: number, quality: number): string => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("ছবি তৈরি করা যায়নি।");
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - side) / 2;
    const sy = (bitmap.height - side) / 2;
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", quality);
  };
  let url = draw(256, 0.85);
  if (url.length > 350_000) url = draw(160, 0.75);
  if (url.length > 400_000) {
    throw new Error("ছবিটা বেশি বড় — আরেকটা ছবি চেষ্টা করুন।");
  }
  return url;
}

const menuItemCls =
  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-emerald-950 transition hover:bg-emerald-500/10 dark:text-emerald-50 dark:hover:bg-white/10";

export default function ProfileMenu() {
  const { data: me, mutate } = useSWR<MeResponse>("/api/me", meFetcher);
  const [open, setOpen] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const user = me?.user ?? null;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  // Still loading: keep the header layout stable, show nothing yet.
  if (!me) return <span className="h-10 w-10" aria-hidden />;

  if (!user) {
    return (
      <Link
        href="/login"
        className="font-display inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-white/70 px-3.5 py-2 text-sm font-bold text-emerald-800 shadow-card transition hover:bg-white dark:bg-white/10 dark:text-emerald-100 sm:px-4"
      >
        <LogoutIcon className="h-4 w-4" />
        লগইন
      </Link>
    );
  }

  async function doLogout() {
    setOpen(false);
    await logoutEverywhere();
    window.location.href = "/";
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    setSaved(false);
    if (!file.type.startsWith("image/")) {
      setUploadError("শুধু ছবির ফাইল বাছুন।");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError("ছবিটা 8 MB-এর বেশি বড়।");
      return;
    }
    try {
      setPreview(await fileToAvatarDataUrl(file));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "ছবি পড়া যায়নি।",
      );
    }
  }

  async function saveImage(image: string | null) {
    setSaving(true);
    setUploadError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "সেভ করা যায়নি — আবার চেষ্টা করুন।",
        );
      }
      await mutate();
      setPreview(null);
      setSaved(true);
      if (image === null) setShowUpload(false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "সেভ করা যায়নি।",
      );
    } finally {
      setSaving(false);
    }
  }

  const previewUser = { ...user, image: preview ?? user.image };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2 transition hover:bg-white/60 dark:hover:bg-white/10"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar user={user} sizeCls="h-10 w-10" textCls="text-sm" />
        <span className="hidden max-w-[9rem] truncate text-sm font-bold text-emerald-950 dark:text-emerald-50 md:block">
          {user.name}
        </span>
        <span
          className={`text-xs text-emerald-800/70 transition dark:text-emerald-100/70 ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          ▾
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-3xl border border-white/50 bg-white/90 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-[#0a1f16]/95"
            role="menu"
          >
            <div className="flex items-center gap-3 border-b border-emerald-900/5 px-4 py-3.5 dark:border-white/10">
              <Avatar user={user} sizeCls="h-11 w-11" textCls="text-base" />
              <div className="min-w-0">
                <p className="truncate font-display font-extrabold text-emerald-950 dark:text-emerald-50">
                  {user.name}
                </p>
                <p className="truncate text-xs text-emerald-900/60 dark:text-emerald-100/60">
                  {user.email}
                </p>
                <span className="mt-1 inline-block rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-200">
                  {ROLE_LABEL[user.role] ?? user.role}
                </span>
              </div>
            </div>

            <div className="p-2">
              {user.role === "SUPER_ADMIN" && (
                <Link
                  href="/admin"
                  className={menuItemCls}
                  onClick={() => setOpen(false)}
                >
                  <ShieldIcon className="h-5 w-5" />
                  সব চেম্বার পরিচালনা
                </Link>
              )}
              <Link
                href="/dashboard"
                className={menuItemCls}
                onClick={() => setOpen(false)}
              >
                <StethoscopeIcon className="h-5 w-5" />
                ড্যাশবোর্ড
              </Link>
              <Link
                href="/patient"
                className={menuItemCls}
                onClick={() => setOpen(false)}
              >
                <HeartPulseIcon className="h-5 w-5" />
                লাইভ সিরিয়াল (রোগীর পেজ)
              </Link>
              {user.role !== "DOCTOR" && (
                <Link
                  href="/poster"
                  className={menuItemCls}
                  onClick={() => setOpen(false)}
                >
                  <QrIcon className="h-5 w-5" />
                  QR পোস্টার
                </Link>
              )}
              <button
                type="button"
                className={menuItemCls}
                onClick={() => {
                  setOpen(false);
                  setPreview(null);
                  setUploadError("");
                  setSaved(false);
                  setShowUpload(true);
                }}
              >
                <UserPlusIcon className="h-5 w-5" />
                প্রোফাইল ছবি বদলান
              </button>
              <button
                type="button"
                className={`${menuItemCls} text-coral-700 dark:text-coral-300`}
                onClick={() => void doLogout()}
              >
                <LogoutIcon className="h-5 w-5" />
                লগআউট
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-emerald-950/50 px-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              className="w-full max-w-sm rounded-[1.75rem] border border-white/50 bg-white/95 p-5 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-[#0a1f16]/95"
            >
              <div className="flex items-start justify-between">
                <h2 className="font-display text-xl font-extrabold">
                  প্রোফাইল ছবি
                </h2>
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="rounded-full p-1.5 transition hover:bg-emerald-500/10"
                  aria-label="বন্ধ করুন"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 flex flex-col items-center">
                <Avatar
                  user={previewUser}
                  sizeCls="h-24 w-24"
                  textCls="text-3xl"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void onPickFile(e)}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="font-display mt-4 inline-flex items-center gap-2 rounded-2xl border border-emerald-600/40 bg-white/70 px-4 py-2.5 font-bold text-emerald-800 transition hover:bg-white dark:bg-white/10 dark:text-emerald-100"
                >
                  <UserPlusIcon className="h-5 w-5" />
                  ফাইল থেকে ছবি বাছুন
                </button>
                <p className="bn-text mt-2 text-center text-xs text-emerald-900/55 dark:text-emerald-100/55">
                  ছবি auto ছোট হয়ে account-এ সেভ হবে।
                </p>
              </div>

              {uploadError && (
                <p
                  className="bn-text mt-3 flex items-center gap-2 rounded-2xl border border-coral-500/25 bg-coral-500/10 px-3.5 py-2.5 text-sm font-semibold text-coral-700 dark:text-coral-300"
                  role="alert"
                >
                  <AlertIcon className="h-5 w-5 shrink-0" />
                  {uploadError}
                </p>
              )}
              {saved && !preview && (
                <p className="bn-text mt-3 flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                  <CheckIcon className="h-5 w-5 shrink-0" />
                  ছবি সেভ হয়েছে।
                </p>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  disabled={!preview || saving}
                  onClick={() => void saveImage(preview)}
                  className="shadow-glow font-display inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110 disabled:opacity-40"
                >
                  <CheckIcon className="h-5 w-5" />
                  {saving ? "সেভ হচ্ছে…" : "সেভ করুন"}
                </button>
                {user.image && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveImage(null)}
                    className="font-display inline-flex items-center justify-center rounded-2xl border border-coral-500/40 px-4 py-3 font-bold text-coral-700 transition hover:bg-coral-500/10 disabled:opacity-40 dark:text-coral-300"
                  >
                    ছবি সরান
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
