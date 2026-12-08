"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import type { QueueState } from "@/lib/queue";
import { fetcher } from "@/lib/client";
import { bn } from "@/lib/format";
import { LiveDot } from "@/components/QueueBits";
import {
  ClipboardIcon,
  IconBadge,
  QrIcon,
  SearchIcon,
  SparkleIcon,
  StethoscopeIcon,
} from "@/components/icons";

/**
 * Printable QR poster for the reception desk. The QR encodes THIS
 * deployment's /patient URL (derived from the current origin, so it is
 * correct on any domain). Print it, stick it on the reception wall —
 * patients scan and watch their live serial.
 */
export default function PosterPage() {
  const { data } = useSWR<QueueState>("/api/state", fetcher);
  const [patientUrl, setPatientUrl] = useState("");
  const [qrSrc, setQrSrc] = useState("");

  useEffect(() => {
    const url = `${window.location.origin}/patient`;
    setPatientUrl(url);
    QRCode.toDataURL(url, {
      width: 760,
      margin: 1,
      color: { dark: "#065f46", light: "#ffffff" },
    })
      .then(setQrSrc)
      .catch(() => setQrSrc(""));
  }, []);

  const steps = [
    {
      icon: <QrIcon className="h-7 w-7" />,
      tone: "emerald" as const,
      text: "ফোনের ক্যামেরা দিয়ে QR কোডটি স্ক্যান করুন",
    },
    {
      icon: <SearchIcon className="h-7 w-7" />,
      tone: "gold" as const,
      text: "নিজের নাম অথবা সিরিয়াল নম্বর লিখুন",
    },
    {
      icon: <ClipboardIcon className="h-7 w-7" />,
      tone: "coral" as const,
      text: "লাইভ দেখুন — এখন কত চলছে, আপনার আগে কতজন",
    },
  ];

  return (
    <main className="mx-auto w-full max-w-2xl px-3 pb-14 pt-5 sm:px-4">
      {/* Toolbar — never printed */}
      <div className="no-print mb-4 flex items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="bn-text inline-flex items-center gap-1.5 rounded-2xl border border-emerald-600/30 bg-white/60 px-4 py-2 text-sm font-semibold text-emerald-700 backdrop-blur transition hover:bg-emerald-600 hover:text-white dark:bg-white/5 dark:text-emerald-200"
        >
          ← ড্যাশবোর্ড
        </Link>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => window.print()}
          className="shadow-glow-gold font-display inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 px-5 py-2.5 font-bold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105"
        >
          <QrIcon className="h-5 w-5" />
          পোস্টার প্রিন্ট করুন
        </motion.button>
      </div>

      {/* ── The poster itself (A4-friendly, white card) ── */}
      <motion.section
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 17 }}
        className="poster-sheet relative overflow-hidden rounded-[2rem] bg-white px-6 py-8 text-center text-emerald-950 shadow-panel ring-1 ring-emerald-900/10 sm:px-10"
      >
        <div
          className="pointer-events-none absolute inset-x-12 top-0 h-1 rounded-full bg-gradient-to-r from-emerald-500 via-gold-400 to-coral-500"
          aria-hidden
        />
        <div className="flex flex-col items-center">
          <span className="shadow-glow flex h-16 w-16 items-center justify-center rounded-[1.2rem] bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 ring-1 ring-white/40">
            <span className="icon-float inline-flex">
              <StethoscopeIcon className="h-8 w-8" />
            </span>
          </span>
          <h1 className="font-display mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">
            {data?.settings.chamberName ?? "আমার চেম্বার"}
          </h1>
          <p className="bn-text mt-1 text-lg font-semibold text-emerald-800">
            {data?.settings.doctorName ?? ""}
            {data?.settings.doctorSpecialty && (
              <span className="text-coral-600">
                {" "}
                • {data.settings.doctorSpecialty}
              </span>
            )}
          </p>
          <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-600/10 px-3.5 py-1.5 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-600/15">
            <LiveDot /> লাইভ সিরিয়াল
          </span>
        </div>

        <h2 className="font-display mx-auto mt-7 max-w-md text-[1.7rem] font-extrabold leading-snug sm:text-4xl">
          আপনার লাইভ সিরিয়াল দেখতে{" "}
          <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            QR কোডটি স্ক্যান করুন
          </span>
        </h2>

        <div className="relative mx-auto mt-6 w-fit">
          <div
            className="halo-breathe pointer-events-none absolute inset-0 -m-4 rounded-[2.5rem] bg-gold-300/40 blur-xl"
            aria-hidden
          />
          <div className="relative rounded-[2rem] bg-white p-4 shadow-lift ring-4 ring-gold-400/80">
            {qrSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrSrc}
                alt="রোগীদের লাইভ সিরিয়াল পেজের QR কোড"
                className="h-64 w-64 sm:h-80 sm:w-80"
              />
            ) : (
              <div className="flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80">
                <QrIcon className="h-16 w-16 opacity-40" />
              </div>
            )}
          </div>
        </div>

        <ol className="mx-auto mt-7 grid max-w-lg gap-2.5 text-left">
          {steps.map((step, i) => (
            <motion.li
              key={step.text}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.12 }}
              className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-600/10"
            >
              <span className="font-num flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-base font-extrabold text-white">
                {bn(i + 1)}
              </span>
              <IconBadge tone={step.tone} size="sm">
                {step.icon}
              </IconBadge>
              <span className="bn-text font-semibold leading-snug">
                {step.text}
              </span>
            </motion.li>
          ))}
        </ol>

        <p className="mt-7 flex items-center justify-center gap-1.5 text-sm font-medium text-emerald-900/60">
          <SparkleIcon className="h-4 w-4 shrink-0" />
          কোনো অ্যাপ বা লগইন লাগবে না — স্ক্যান করলেই লাইভ সিরিয়াল
        </p>
        {patientUrl && (
          <p className="mt-1 break-all text-xs font-semibold tracking-wide text-emerald-900/45">
            {patientUrl.replace(/^https?:\/\//, "")}
          </p>
        )}
      </motion.section>
    </main>
  );
}
