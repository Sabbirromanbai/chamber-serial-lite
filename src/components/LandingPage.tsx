"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { motion } from "framer-motion";
import type { QueueState } from "@/lib/queue";
import { fetcher } from "@/lib/client";
import { bn } from "@/lib/format";
import { LiveDot } from "@/components/QueueBits";
import {
  AnimatedIcon,
  BoltIcon,
  CheckIcon,
  ClipboardIcon,
  CopyIcon,
  DoctorFigureIcon,
  HeartPulseIcon,
  IconBadge,
  LogoutIcon,
  QrIcon,
  SearchIcon,
  ShieldIcon,
  SparkleIcon,
  StethoscopeIcon,
  UserPlusIcon,
  UsersIcon,
} from "@/components/icons";

/**
 * The marketing landing page — the FIRST thing a visitor sees at `/`.
 *
 * Copy is the owner-approved landing copy (product intro, features,
 * how it works, locked pricing, FAQ, demo request). The only live part
 * is the "এখন লাইভ" strip, which reads the real queue state from
 * /api/state and links into the patient page. Chamber users enter via
 * the লগইন button (/login); the Super Admin has a separate entry in
 * the footer (/admin/login). Patients never log in.
 */

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};
const item = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 120, damping: 17 },
  },
};

const cardCls =
  "relative overflow-hidden rounded-[1.75rem] border border-white/50 bg-white/80 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.07]";

const inputCls =
  "w-full rounded-2xl border border-emerald-900/10 bg-white px-3.5 py-3 text-base shadow-inner outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-white/10";

export default function LandingPage() {
  const { data } = useSWR<QueueState>("/api/state", fetcher, {
    refreshInterval: 5000,
  });

  return (
    <div className="relative">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-emerald-900/5 bg-[#eefaf3]/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#04120d]/85">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-2.5 sm:gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <span className="shadow-glow flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 ring-1 ring-white/40">
              <StethoscopeIcon className="h-6 w-6" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="font-display block truncate text-lg font-extrabold">
                Chamber Serial Lite
              </span>
              <span className="block text-[0.65rem] font-bold uppercase tracking-[0.18em] text-emerald-700/70 dark:text-emerald-300/70">
                Serial Management
              </span>
            </span>
          </Link>

          <nav className="ml-4 hidden items-center gap-4 text-sm font-semibold text-emerald-900/70 dark:text-emerald-100/70 lg:flex">
            <a href="#live" className="transition hover:text-emerald-700 dark:hover:text-emerald-200">
              Live Demo
            </a>
            <a href="#features" className="transition hover:text-emerald-700 dark:hover:text-emerald-200">
              Features
            </a>
            <a href="#how" className="transition hover:text-emerald-700 dark:hover:text-emerald-200">
              কীভাবে কাজ করে
            </a>
            <a href="#pricing" className="transition hover:text-emerald-700 dark:hover:text-emerald-200">
              Price
            </a>
            <a href="#faq" className="transition hover:text-emerald-700 dark:hover:text-emerald-200">
              জিজ্ঞাসা
            </a>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="font-display inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-white/70 px-3.5 py-2 text-sm font-bold text-emerald-800 shadow-card transition hover:bg-white dark:bg-white/10 dark:text-emerald-100 sm:px-4"
            >
              <LogoutIcon className="h-4 w-4" />
              লগইন
            </Link>
            <a
              href="#demo"
              className="shadow-glow-gold font-display hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 px-4 py-2 text-sm font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105 sm:inline-flex"
            >
              <SparkleIcon className="h-4 w-4" />
              Free Demo নিন
            </a>
          </div>
        </div>
      </header>

      <motion.main
        variants={container}
        initial="hidden"
        animate="show"
        className="mx-auto w-full max-w-6xl px-4 pb-14"
      >
        {/* ── Hero ─────────────────────────────────────────── */}
        <motion.section variants={item} className="pt-10 text-center sm:pt-14">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-sm font-semibold text-emerald-800 shadow-card ring-1 ring-white/60 backdrop-blur dark:bg-white/10 dark:text-emerald-100 dark:ring-white/15">
            <SparkleIcon className="h-4 w-4" />
            বাংলাদেশের Doctor Chamber-এর জন্য তৈরি
          </span>
          <h1 className="font-display mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-[1.15] sm:text-5xl">
            Chamber-এর Serial এখন{" "}
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-gold-500 bg-clip-text text-transparent">
              Live
            </span>{" "}
            — খাতা-কলমের ঝামেলা শেষ
          </h1>
          <p className="bn-text mx-auto mt-4 max-w-2xl text-lg text-emerald-900/70 dark:text-emerald-100/70">
            রোগী chamber-এ এসে QR code scan করলেই নিজের live serial দেখতে
            পায় — কোনো app install নয়, কোনো login নয়। আর staff dashboard
            থেকে এক click-এ পরের রোগীকে call করুন।
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="#demo"
              className="shadow-glow-gold font-display inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 px-5 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105"
            >
              <SparkleIcon className="h-5 w-5" />
              Free Demo শুরু করুন
            </a>
            <Link
              href="/patient"
              className="shadow-glow font-display inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-3 text-lg font-extrabold text-white ring-1 ring-white/30 transition hover:brightness-110"
            >
              <HeartPulseIcon className="h-5 w-5" />
              লাইভ সিরিয়াল দেখুন
            </Link>
            <Link
              href="/login"
              className="font-display inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-lg font-bold text-emerald-800 underline-offset-4 transition hover:underline dark:text-emerald-200"
            >
              <LogoutIcon className="h-5 w-5" />
              চেম্বার লগইন
            </Link>
          </div>
          <ul className="bn-text mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-sm font-semibold text-emerald-900/65 dark:text-emerald-100/65">
            <li className="inline-flex items-center gap-1.5">
              <CheckIcon className="h-4 w-4" /> Setup মাত্র ৫ মিনিটে
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckIcon className="h-4 w-4" /> Multi-doctor support
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckIcon className="h-4 w-4" /> সম্পূর্ণ Bangla interface
            </li>
          </ul>
        </motion.section>

        {/* ── Live strip (real queue state) ────────────────── */}
        <motion.section variants={item} id="live" className="mt-10 scroll-mt-24">
          <section className="shadow-panel relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-emerald-500 via-emerald-700 to-teal-950 p-5 text-white ring-1 ring-white/25 sm:p-6">
            <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
            <div
              className="animate-drift pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-gold-400/30 blur-2xl"
              aria-hidden
            />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display flex items-center gap-2 text-xl font-extrabold">
                  <LiveDot />
                  এখন লাইভ — আসল Chamber-এর অবস্থা
                </h2>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-emerald-100 ring-1 ring-white/20">
                  Live Demo
                </span>
              </div>
              {data ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {data.doctors.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur"
                    >
                      <p className="bn-text truncate font-bold">{d.name}</p>
                      <div className="mt-1 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-emerald-100">
                            এখন চলছে
                          </p>
                          <p className="font-num scoreboard-num text-5xl font-extrabold leading-none">
                            {d.nowServing ? bn(d.nowServing.serial) : "—"}
                          </p>
                          <p className="bn-text mt-1 truncate text-sm text-emerald-100">
                            {d.nowServing
                              ? `${d.nowServing.name} এখন ভিতরে আছেন`
                              : data.ended
                                ? "আজকের চেম্বার শেষ"
                                : "এখনো কাউকে ডাকা হয়নি"}
                          </p>
                        </div>
                        <div className="shrink-0 text-center">
                          <p className="font-num text-3xl font-extrabold leading-none">
                            {bn(d.waiting.length)}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-emerald-100">
                            জন অপেক্ষায়
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="shimmer relative mt-4 h-28 overflow-hidden rounded-2xl bg-white/10" />
              )}
              <Link href="/patient" className="group mt-4 block">
                <span className="shadow-glow-gold font-display flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition group-hover:brightness-105">
                  <QrIcon className="h-6 w-6" />
                  রোগী হিসেবে নিজের Serial দেখুন
                  <span className="font-num transition group-hover:translate-x-1">→</span>
                </span>
              </Link>
              <p className="bn-text mt-3 text-center text-sm text-emerald-100/85">
                QR scan করার পর রোগী ঠিক এই অবস্থাটাই নিজের phone-এ live
                দেখতে পায় — উপরের button-এ গিয়ে try করে দেখুন।
              </p>
            </div>
          </section>
        </motion.section>

        {/* ── Stats ────────────────────────────────────────── */}
        <motion.section variants={item} className="mt-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard value="৫ মিনিট" label="মাত্র সময়ে পুরো setup complete" />
            <StatCard value="০ টাকা" label="রোগীর জন্য — কোনো app বা account লাগে না" />
            <StatCard value="১০০%" label="Live update — serial বদলালেই সবার screen-এ" />
            <StatCard value="১ Click" label="পরের রোগীকে call করা — dashboard থেকে" />
          </div>
        </motion.section>

        {/* ── Features ─────────────────────────────────────── */}
        <motion.section variants={item} id="features" className="mt-14 scroll-mt-24">
          <p className="text-center text-sm font-bold uppercase tracking-[0.18em] text-gold-600 dark:text-gold-400">
            যা যা পাচ্ছেন
          </p>
          <h2 className="font-display mt-2 text-center text-3xl font-extrabold sm:text-4xl">
            Chamber চালানোর জন্য যা দরকার, সব এক জায়গায়
          </h2>
          <p className="bn-text mx-auto mt-3 max-w-2xl text-center text-emerald-900/65 dark:text-emerald-100/65">
            খাতায় serial লেখা, মুখে ডেকে খোঁজা, “আমার আর কতক্ষণ?” — এই
            ঝামেলাগুলোর প্রতিটার জন্যই একটা করে solution।
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<QrIcon className="h-6 w-6" />}
              tone="emerald"
              title="QR Scan — App ছাড়াই Serial"
              text="Chamber-এর poster-এর QR scan করলেই রোগী নিজের serial দেখতে পায়। কোনো app install নয়, কোনো login বা account নয় — শুধু phone-এর camera। বয়স্ক রোগীর জন্যও সহজ।"
            />
            <FeatureCard
              icon={<SearchIcon className="h-6 w-6" />}
              tone="gold"
              title="নাম দিয়ে Search"
              text="Serial নম্বর মনে না থাকলেও চলবে — রোগী নিজের নাম লিখলেই serial পেয়ে যায়। একই নামে একাধিক রোগী থাকলে phone-এর শেষ ৪ ডিজিট দেখে সহজে আলাদা করা যায়।"
            />
            <FeatureCard
              icon={<UsersIcon className="h-6 w-6" />}
              tone="coral"
              title="Multi-Doctor Queue"
              text="Chamber-এ একাধিক doctor থাকলে প্রত্যেকের আলাদা profile, আলাদা serial queue। একজনের রোগী আরেকজনের list-এ কখনো মিশবে না।"
            />
            <FeatureCard
              icon={<BoltIcon className="h-6 w-6" />}
              tone="emerald"
              title="Live Serial Update"
              text="Staff “পরের রোগী” call করলেই সাথে সাথে সব রোগীর screen-এ serial update হয়ে যায়। রোগী বাইরে অপেক্ষা করলেও নিজের পালা ঠিকমতো বুঝতে পারে।"
            />
            <FeatureCard
              icon={<ClipboardIcon className="h-6 w-6" />}
              tone="gold"
              title="রোগীর তথ্য Record"
              text="প্রতিটি serial-এর সাথে রোগীর বয়স আর কী সমস্যা নিয়ে এসেছেন — তা record থাকে। Doctor আগেই জেনে যান পরের রোগীর case কী।"
            />
            <FeatureCard
              icon={<CopyIcon className="h-6 w-6" />}
              tone="coral"
              title="Printable QR Poster"
              text="Dashboard থেকেই সুন্দর QR poster print করে chamber-এর দেয়ালে টাঙিয়ে দিন। রোগী নিজে থেকেই scan করে serial দেখে নেবে — reception-এ ভিড় কমবে।"
            />
            <FeatureCard
              icon={<DoctorFigureIcon className="h-6 w-6" />}
              tone="emerald"
              title="Doctor Profile Card"
              text="রোগীর page-এর একদম উপরে doctor-এর ছবি, নাম, degree (MBBS, FCPS…) আর specialty — professional look, রোগীর আস্থা বাড়ে।"
            />
            <FeatureCard
              icon={<ShieldIcon className="h-6 w-6" />}
              tone="gold"
              title="Secure Staff Dashboard"
              text="Queue শুধু আপনার staff-ই control করতে পারবে — password-protected login দিয়ে। Waiting list দেখা, serial যোগ করা, next patient call করা, doctor যোগ/edit/delete করা — সব এক dashboard থেকে।"
            />
          </div>
        </motion.section>

        {/* ── How it works ─────────────────────────────────── */}
        <motion.section variants={item} id="how" className="mt-14 scroll-mt-24">
          <p className="text-center text-sm font-bold uppercase tracking-[0.18em] text-gold-600 dark:text-gold-400">
            মাত্র ৩ Step
          </p>
          <h2 className="font-display mt-2 text-center text-3xl font-extrabold sm:text-4xl">
            কীভাবে কাজ করে?
          </h2>
          <p className="bn-text mx-auto mt-3 max-w-2xl text-center text-emerald-900/65 dark:text-emerald-100/65">
            রোগীর জন্যও সহজ, chamber staff-এর জন্যও সহজ — কোনো training
            লাগে না।
          </p>
          <div className="mt-7 grid gap-3 md:grid-cols-2">
            <div className={`${cardCls} p-5`}>
              <h3 className="font-display flex items-center gap-2.5 text-xl font-extrabold">
                <IconBadge tone="emerald" size="sm" float>
                  <QrIcon className="h-5 w-5" />
                </IconBadge>
                রোগীর জন্য
              </h3>
              <div className="mt-4 grid gap-2.5">
                <StepRow
                  n={1}
                  title="QR Code Scan করুন"
                  text="Chamber-এর দেয়ালে টাঙানো poster বা reception-এর QR code phone-এর camera দিয়ে scan করুন।"
                />
                <StepRow
                  n={2}
                  title="Doctor বেছে নিন, নাম Search করুন"
                  text="একাধিক doctor থাকলে আগে নিজের doctor বাছাই করুন, তারপর নিজের নাম লিখে search করুন।"
                />
                <StepRow
                  n={3}
                  title="Live Serial দেখুন"
                  text="আপনার serial কত, এখন কত চলছে, আপনার আগে আর কতজন — সব live দেখা যাবে। নিশ্চিন্তে অপেক্ষা করুন।"
                />
              </div>
            </div>
            <div className={`${cardCls} p-5`}>
              <h3 className="font-display flex items-center gap-2.5 text-xl font-extrabold">
                <IconBadge tone="gold" size="sm" float>
                  <ClipboardIcon className="h-5 w-5" />
                </IconBadge>
                Chamber Staff-এর জন্য
              </h3>
              <div className="mt-4 grid gap-2.5">
                <StepRow
                  n={1}
                  title="Dashboard-এ Login করুন"
                  text="Reception-এর computer বা phone থেকেই staff dashboard খুলুন — password দিয়ে secure।"
                />
                <StepRow
                  n={2}
                  title="রোগী এলে Serial দিন"
                  text="নাম, phone, বয়স আর সমস্যা লিখলেই auto serial নম্বর তৈরি — খাতা খোঁজার দিন শেষ।"
                />
                <StepRow
                  n={3}
                  title="এক Click-এ Next Call করুন"
                  text="“পরের রোগী” button চাপলেই queue এগিয়ে যায়, সব রোগীর screen-এ সাথে সাথে update।"
                />
              </div>
            </div>
          </div>
        </motion.section>

        {/* ── Multi-doctor band ────────────────────────────── */}
        <motion.section variants={item} className="mt-6">
          <div className={`${cardCls} p-5 sm:p-6`}>
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
              এক Chamber, অনেক Doctor? কোনো সমস্যা নেই।
            </h2>
            <p className="bn-text mt-2 max-w-2xl text-emerald-900/65 dark:text-emerald-100/65">
              প্রতিটি doctor-এর জন্য সম্পূর্ণ আলাদা serial queue — রোগী
              প্রথমেই নিজের doctor বেছে নেয়, তাই ভুল queue-তে যাওয়ার
              সুযোগই নেই।
            </p>
            <ul className="bn-text mt-4 grid gap-2.5 font-semibold sm:grid-cols-2">
              {[
                "প্রতিটি doctor-এর আলাদা profile — ছবি, degree, specialty, সময়",
                "আলাদা serial নম্বর — প্রতিটি queue ১ থেকে শুরু",
                "Dashboard থেকে যেকোনো সময় নতুন doctor যোগ, edit বা delete",
                "Homepage-এ সব doctor-এর live অবস্থা একসাথে দেখা যায়",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300">
                    <CheckIcon className="h-5 w-5" />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.section>

        {/* ── Pricing (LOCKED) ─────────────────────────────── */}
        <motion.section variants={item} id="pricing" className="mt-14 scroll-mt-24">
          <p className="text-center text-sm font-bold uppercase tracking-[0.18em] text-gold-600 dark:text-gold-400">
            Simple Pricing
          </p>
          <h2 className="font-display mt-2 text-center text-3xl font-extrabold sm:text-4xl">
            Chamber-এর সাইজ অনুযায়ী Plan
          </h2>
          <p className="bn-text mx-auto mt-3 max-w-2xl text-center text-emerald-900/65 dark:text-emerald-100/65">
            সব plan-এই পাবেন live serial, QR poster আর Bangla dashboard।
            কোনো hidden charge নেই।
          </p>

          <div className="shadow-glow-gold mx-auto mt-6 flex max-w-2xl items-start gap-3 rounded-[1.75rem] bg-gradient-to-r from-gold-300 to-gold-400 p-4 text-amber-950 ring-1 ring-white/50 sm:items-center">
            <span className="shrink-0">
              <AnimatedIcon>
                <SparkleIcon className="h-7 w-7" />
              </AnimatedIcon>
            </span>
            <p className="bn-text font-semibold">
              <span className="font-display text-lg font-extrabold">
                প্রথম মাস ১০০% FREE — সব Plan-এ!
              </span>
              <br />
              কোনো card বা advance payment ছাড়াই পুরো এক মাস ব্যবহার করুন।
              সন্তুষ্ট হলেই পরের মাস থেকে subscription।
            </p>
          </div>

          <div className="mx-auto mt-6 grid max-w-4xl gap-4 md:grid-cols-2">
            {/* Lite */}
            <div className={`${cardCls} flex flex-col p-6`}>
              <h3 className="font-display text-2xl font-extrabold">Lite</h3>
              <p className="bn-text mt-1 text-sm text-emerald-900/60 dark:text-emerald-100/60">
                একজন doctor-এর chamber-এর জন্য
              </p>
              <p className="mt-4">
                <span className="font-num text-5xl font-extrabold">৳৪৯৯</span>
                <span className="bn-text ml-1.5 font-semibold text-emerald-900/60 dark:text-emerald-100/60">
                  /মাস থেকে
                </span>
              </p>
              <div className="mt-4 space-y-2">
                <PriceRow label="১ মাস" value="৳৪৯৯" />
                <PriceRow label="৬ মাস" value="৳২,৬৯৫" chip="১০% ছাড়" />
                <PriceRow label="১ বছর" value="৳৪,৭৯০" chip="২০% ছাড়" />
              </div>
              <ul className="bn-text mt-5 flex-1 space-y-2 font-semibold">
                {[
                  "১ জন doctor",
                  "Unlimited রোগী ও serial",
                  "Live serial + নাম দিয়ে search",
                  "Printable QR poster",
                  "Staff dashboard ও login",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300">
                      <CheckIcon className="h-5 w-5" />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <a
                href="#demo"
                className="shadow-glow font-display mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-lg font-extrabold text-white ring-1 ring-white/30 transition hover:brightness-110"
              >
                Lite দিয়ে শুরু করুন
              </a>
            </div>

            {/* Pro */}
            <div className="shadow-panel relative flex flex-col overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-emerald-500 via-emerald-700 to-teal-950 p-6 text-white ring-1 ring-white/25">
              <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
              <span className="shadow-glow-gold absolute right-4 top-4 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 px-3 py-1 text-xs font-extrabold text-amber-950 ring-1 ring-white/40">
                সবচেয়ে জনপ্রিয়
              </span>
              <div className="relative flex flex-1 flex-col">
                <h3 className="font-display text-2xl font-extrabold">Pro</h3>
                <p className="bn-text mt-1 text-sm text-emerald-100/85">
                  Multi-doctor chamber-এর জন্য সেরা
                </p>
                <p className="mt-4">
                  <span className="font-num text-5xl font-extrabold">৳৯৯৯</span>
                  <span className="bn-text ml-1.5 font-semibold text-emerald-100/85">
                    /মাস থেকে
                  </span>
                </p>
                <div className="mt-4 space-y-2">
                  <PriceRow label="১ মাস" value="৳৯৯৯" dark />
                  <PriceRow label="৬ মাস" value="৳৫,৩৯৫" chip="১০% ছাড়" dark />
                  <PriceRow label="১ বছর" value="৳৯,৫৯০" chip="২০% ছাড়" dark />
                </div>
                <ul className="bn-text mt-5 flex-1 space-y-2 font-semibold">
                  {[
                    "একাধিক doctor — সবার আলাদা queue",
                    "প্রতিটি doctor-এর আলাদা queue ও profile",
                    "রোগীর বয়স ও সমস্যার record",
                    "Doctor profile card (ছবি, degree, specialty)",
                    "Priority support",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-0.5 shrink-0 text-gold-300">
                        <CheckIcon className="h-5 w-5" />
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href="#demo"
                  className="shadow-glow-gold font-display mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105"
                >
                  Pro দিয়ে শুরু করুন
                </a>
              </div>
            </div>
          </div>

          <p className="bn-text mx-auto mt-5 max-w-2xl text-center text-sm text-emerald-900/60 dark:text-emerald-100/60">
            Single-doctor chamber হলে মাসে মাত্র ৳৪৯৯, multi-doctor chamber
            হলে মাসে ৳৯৯৯ — ৬ মাসের plan-এ ১০% ছাড়, ১ বছরের plan-এ ২০%
            ছাড়। আর শুরুর প্রথম মাস সম্পূর্ণ ফ্রি।
          </p>
        </motion.section>

        {/* ── FAQ ──────────────────────────────────────────── */}
        <motion.section variants={item} id="faq" className="mx-auto mt-14 max-w-3xl scroll-mt-24">
          <p className="text-center text-sm font-bold uppercase tracking-[0.18em] text-gold-600 dark:text-gold-400">
            সাধারণ জিজ্ঞাসা
          </p>
          <h2 className="font-display mt-2 text-center text-3xl font-extrabold sm:text-4xl">
            Doctor-রা যা জানতে চান
          </h2>
          <div className="mt-7 grid gap-3">
            <FaqItem
              q="রোগীর কি কোনো app install করতে হবে?"
              a="না। রোগী শুধু phone-এর camera দিয়ে chamber-এর QR code scan করলেই browser-এ serial page খুলে যায়। কোনো app, login বা account — কিছুই লাগে না। যেকোনো smartphone-এই চলবে।"
            />
            <FaqItem
              q="Chamber-এ কি internet লাগবে?"
              a="হ্যাঁ, live update-এর জন্য staff-এর device-এ internet (Wi-Fi বা mobile data) থাকলেই যথেষ্ট। রোগীরা নিজেদের phone-এর data দিয়েই serial দেখতে পারে। আলাদা কোনো hardware বা computer কেনার দরকার নেই।"
            />
            <FaqItem
              q="আমাদের chamber-এ ৩ জন doctor বসেন — চলবে?"
              a="অবশ্যই। Pro plan থেকে প্রতিটি doctor-এর জন্য আলাদা profile ও আলাদা serial queue থাকে। রোগী প্রথমে নিজের doctor বেছে নেয়, তারপর ওই doctor-এর live serial দেখে। Dashboard থেকে যেকোনো সময় doctor যোগ, edit বা delete করা যায়।"
            />
            <FaqItem
              q="Setup করতে কতক্ষণ লাগবে?"
              a="সাধারণত ৫–১০ মিনিট। Doctor-এর profile (নাম, degree, ছবি) সেট করে QR poster print করে দেয়ালে লাগালেই chamber ready। Free demo-তে আমরা পুরো setup-টা দেখিয়ে দিই।"
            />
            <FaqItem
              q="একই নামের দুজন রোগী থাকলে কী হবে?"
              a="কোনো সমস্যা নেই। Search result-এ প্রতিটি নামের পাশে রোগীর phone নম্বরের শেষ ৪ ডিজিট দেখা যায়, তাই একই নামের একাধিক রোগী থাকলেও প্রত্যেকে নিজের serial সহজে চিনতে পারে।"
            />
            <FaqItem
              q="Payment কীভাবে করবো?"
              a="প্রথম মাস সম্পূর্ণ free — কোনো payment-ই লাগবে না। এরপর single-doctor chamber হলে মাসে ৳৪৯৯, multi-doctor chamber হলে মাসে ৳৯৯৯ — bKash-সহ সহজ মাধ্যমে subscription নিতে পারবেন। ৬ মাসের subscription-এ ১০% ছাড়, ১ বছরের subscription-এ ২০% ছাড়ও আছে। যেকোনো সময় plan বদলানো বা বাতিল করা যায়।"
            />
          </div>
        </motion.section>

        {/* ── Demo request ─────────────────────────────────── */}
        <motion.section variants={item} id="demo" className="mx-auto mt-14 max-w-3xl scroll-mt-24">
          <div className={`${cardCls} p-5 sm:p-7`}>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-600 dark:text-gold-400">
              Free Demo
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold">
              আপনার Chamber-এ Live Demo দেখতে চান?
            </h2>
            <p className="bn-text mt-3 text-emerald-900/65 dark:text-emerald-100/65">
              Form-টা পূরণ করুন — আপনার জন্য একটা demo request message
              তৈরি হয়ে যাবে। আমরা আপনার chamber অনুযায়ী পুরো system-টা
              live দেখিয়ে দেবো: কীভাবে serial দেবেন, কীভাবে রোগী QR scan
              করে serial দেখবে, সব হাতে-কলমে।
            </p>
            <DemoForm />
          </div>
        </motion.section>

        {/* ── Footer ───────────────────────────────────────── */}
        <motion.footer
          variants={item}
          className="mt-14 border-t border-emerald-900/10 pt-6 text-center dark:border-white/10"
        >
          <p className="font-display text-lg font-extrabold">
            Chamber Serial Lite
          </p>
          <p className="bn-text mx-auto mt-1 max-w-md text-sm text-emerald-900/55 dark:text-emerald-100/55">
            ডাক্তারের chamber-এর জন্য live serial management — খাতা ছাড়া,
            ঝামেলা ছাড়া।
          </p>
          <nav className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold">
            <Link href="/patient" className="text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300">
              রোগীর লাইভ সিরিয়াল
            </Link>
            <Link href="/login" className="text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300">
              চেম্বার লগইন
            </Link>
            <Link href="/admin/login" className="inline-flex items-center gap-1.5 text-gold-700 underline-offset-4 hover:underline dark:text-gold-300">
              <ShieldIcon className="h-4 w-4" />
              Admin লগইন
            </Link>
          </nav>
          <p className="font-num mt-4 text-xs font-medium text-emerald-900/45 dark:text-emerald-100/45">
            © {bn(2026)} Chamber Serial Lite • Made in Bangladesh
          </p>
        </motion.footer>
      </motion.main>
    </div>
  );
}

/* ── Small building blocks ─────────────────────────────────────── */

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className={`${cardCls} p-4 text-center`}>
      <p className="font-num bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-3xl font-extrabold text-transparent dark:from-emerald-300 dark:to-teal-200">
        {value}
      </p>
      <p className="bn-text mt-1 text-sm font-medium text-emerald-900/65 dark:text-emerald-100/65">
        {label}
      </p>
    </div>
  );
}

function FeatureCard({
  icon,
  tone,
  title,
  text,
}: {
  icon: React.ReactNode;
  tone: "gold" | "coral" | "emerald";
  title: string;
  text: string;
}) {
  return (
    <div className={`${cardCls} p-5`}>
      <IconBadge tone={tone} size="md" float>
        {icon}
      </IconBadge>
      <h3 className="font-display mt-3 text-lg font-extrabold leading-snug">
        {title}
      </h3>
      <p className="bn-text mt-1.5 text-sm text-emerald-900/65 dark:text-emerald-100/65">
        {text}
      </p>
    </div>
  );
}

function StepRow({
  n,
  title,
  text,
}: {
  n: number;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-3xl bg-emerald-600/[0.05] px-4 py-3.5 ring-1 ring-emerald-600/10 dark:bg-white/[0.04] dark:ring-white/10">
      <span className="font-num shadow-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-base font-extrabold text-white ring-1 ring-white/40">
        {bn(n)}
      </span>
      <span className="min-w-0">
        <span className="font-display block font-extrabold leading-snug">
          {title}
        </span>
        <span className="bn-text block text-sm leading-snug text-emerald-900/65 dark:text-emerald-100/65">
          {text}
        </span>
      </span>
    </div>
  );
}

function PriceRow({
  label,
  value,
  chip,
  dark = false,
}: {
  label: string;
  value: string;
  chip?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={
        dark
          ? "flex items-center justify-between gap-2 rounded-2xl bg-white/10 px-4 py-2.5 ring-1 ring-white/20"
          : "flex items-center justify-between gap-2 rounded-2xl bg-emerald-600/[0.06] px-4 py-2.5 ring-1 ring-emerald-600/10 dark:bg-white/[0.05] dark:ring-white/10"
      }
    >
      <span className="font-display font-bold">{label}</span>
      <span className="flex items-center gap-2">
        {chip && (
          <span className="rounded-full bg-coral-500 px-2 py-0.5 text-xs font-extrabold text-white">
            {chip}
          </span>
        )}
        <span className="font-num text-xl font-extrabold">{value}</span>
      </span>
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${cardCls} px-5 py-4`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="font-display flex w-full items-center justify-between gap-3 text-left text-lg font-extrabold"
      >
        <span className="min-w-0">{q}</span>
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          className="font-num shrink-0 text-2xl leading-none text-emerald-600 dark:text-emerald-300"
          aria-hidden
        >
          +
        </motion.span>
      </button>
      {open && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="bn-text mt-2 text-emerald-900/70 dark:text-emerald-100/70"
        >
          {a}
        </motion.p>
      )}
    </div>
  );
}

/**
 * Demo request: no backend inbox exists yet, so — exactly like the
 * approved landing page — the form composes a ready-to-send message
 * the visitor copies and sends to the owner himself.
 */
function DemoForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [chamber, setChamber] = useState("");
  const [doctors, setDoctors] = useState("১ জন");
  const [plan, setPlan] = useState("প্রথম মাস ফ্রি দিয়ে শুরু");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  function build(e: React.FormEvent) {
    e.preventDefault();
    const lines = [
      "আসসালামু আলাইকুম! আমি Chamber Serial Lite-এর Free Demo নিতে চাই।",
      `নাম: ${name}`,
      `মোবাইল: ${phone}`,
    ];
    if (chamber.trim()) lines.push(`Chamber / Clinic: ${chamber}`);
    lines.push(`Doctor সংখ্যা: ${doctors}`);
    lines.push(`আগ্রহী Plan: ${plan}`);
    if (note.trim()) lines.push(`বার্তা: ${note}`);
    setMessage(lines.join("\n"));
    setCopied(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const labelCls =
    "mb-1 flex items-center gap-1.5 text-sm font-semibold [&>svg]:h-[1.05rem] [&>svg]:w-[1.05rem]";

  return (
    <form onSubmit={build} className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="demo-name" className={labelCls}>
            <UserPlusIcon />
            আপনার নাম *
          </label>
          <input
            id="demo-name"
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="যেমন: ডা. আরিফুল ইসলাম"
            required
          />
        </div>
        <div>
          <label htmlFor="demo-phone" className={labelCls}>
            <HeartPulseIcon />
            মোবাইল নম্বর *
          </label>
          <input
            id="demo-phone"
            type="tel"
            className={inputCls}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            required
          />
        </div>
      </div>
      <div>
        <label htmlFor="demo-chamber" className={labelCls}>
          <ClipboardIcon />
          Chamber / Clinic-এর নাম
        </label>
        <input
          id="demo-chamber"
          className={inputCls}
          value={chamber}
          onChange={(e) => setChamber(e.target.value)}
          placeholder="যেমন: City Diagnostic Chamber, Chattogram"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="demo-doctors" className={labelCls}>
            <UsersIcon />
            কতজন Doctor বসেন?
          </label>
          <select
            id="demo-doctors"
            className={inputCls}
            value={doctors}
            onChange={(e) => setDoctors(e.target.value)}
          >
            <option>১ জন</option>
            <option>২–৩ জন</option>
            <option>৪ জন বা তার বেশি</option>
          </select>
        </div>
        <div>
          <label htmlFor="demo-plan" className={labelCls}>
            <SparkleIcon />
            আগ্রহী Plan
          </label>
          <select
            id="demo-plan"
            className={inputCls}
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          >
            <option>প্রথম মাস ফ্রি দিয়ে শুরু</option>
            <option>Lite — ৳৪৯৯/মাস (Single Doctor)</option>
            <option>Pro — ৳৯৯৯/মাস (Multi-Doctor)</option>
            <option>এখনো ঠিক করিনি</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="demo-note" className={labelCls}>
          <ClipboardIcon />
          কিছু বলতে চান? (optional)
        </label>
        <textarea
          id="demo-note"
          className={inputCls}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="যেমন: সন্ধ্যায় demo দেখতে চাই…"
          rows={2}
        />
      </div>
      <motion.button
        whileTap={{ scale: 0.98 }}
        type="submit"
        className="shadow-glow-gold font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 py-3 text-lg font-extrabold text-amber-950 ring-1 ring-white/40 transition hover:brightness-105"
      >
        <SparkleIcon className="h-5 w-5" />
        Demo Request তৈরি করুন
      </motion.button>

      {message && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-emerald-600/20 bg-emerald-600/[0.06] p-4 dark:border-emerald-300/20 dark:bg-white/[0.04]"
        >
          <p className="bn-text flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
            <CheckIcon className="h-5 w-5 shrink-0" />
            আপনার request তৈরি! এই message-টা copy করে আমাদের পাঠিয়ে
            দিন:
          </p>
          <textarea
            className={`${inputCls} mt-3`}
            value={message}
            readOnly
            rows={6}
            onFocus={(e) => e.target.select()}
          />
          <button
            type="button"
            onClick={() => void copy()}
            className="shadow-glow font-display mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 font-bold text-white ring-1 ring-white/30 transition hover:brightness-110"
          >
            <CopyIcon className="h-5 w-5" />
            {copied ? "Copy হয়েছে!" : "Message Copy করুন"}
          </button>
        </motion.div>
      )}
    </form>
  );
}
