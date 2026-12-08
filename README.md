# Chamber Serial Lite

একজন ডাক্তারের চেম্বারের জন্য **লাইভ সিরিয়াল / queue app** — বাংলাদেশের জন্য তৈরি।

সহকারী (assistant) dashboard থেকে রোগীর সিরিয়াল দেন আর একে একে ডাকেন; রোগীরা নিজের ফোনে public page খুলে লাইভ দেখতে পান — এখন কত নম্বর সিরিয়াল চলছে, তাঁর আগে আর কতজন, আনুমানিক কতক্ষণ অপেক্ষা করতে হবে। ডাক্তার দেরি করলে সহকারী এক ট্যাপে ঘোষণা দিতে পারেন, সাথে সাথে সবার আনুমানিক সময় বেড়ে যায়।

## যা যা আছে

**সহকারীর dashboard (`/dashboard`)**
- চেম্বারের তথ্য: ডাক্তারের নাম, চেম্বারের নাম, প্রতি রোগী গড়ে কত মিনিট — সেভ হয়ে header-এ দেখায়
- রোগী যোগ করুন (নাম, চাইলে ফোন) → সিরিয়াল নম্বর নিজে থেকে (বাংলা সংখ্যায়)
- বড় **"পরের জনকে ডাকুন"** button; এখন ভিতরে কে আছেন + কখন ডাকা হয়েছে
- প্রতিটি রোগীর জন্য: হয়ে গেছে / আসেননি / পেছনে দিন (requeue)
- দেরির ঘোষণা: ১৫–৯০ মিনিটের chip অথবা নিজের মতো মিনিট + বার্তা — রোগীদের আনুমানিক সময় সাথে সাথে বদলে যায়
- বিরতি / দিন শেষ control; দিনের হিসাব (মোট, শেষ, আসেননি) এক ট্যাপে copy করা যায়
- প্রতিদিন Asia/Dhaka তারিখ অনুযায়ী কিউ নিজে থেকে নতুন হয়; পুরনো দিন history হিসেবে database-এ থাকে

**রোগীর public page (`/patient`)** — কোনো login লাগে না
- বিশাল আকারে live "এখন চলছে" সিরিয়াল + এরপরের সিরিয়ালগুলো
- নিজের সিরিয়াল লিখলেই নিজের position আর আনুমানিক অপেক্ষা (device-এ নম্বরটি মনে থাকে)
- দেরির ঘোষণা banner
- প্রতি ৪ সেকেন্ডে auto-refresh — রিলোড করতে হয় না

## Stack

- **Next.js 15** (App Router) + **TypeScript** (strict) + **Tailwind CSS**
- **Prisma ORM** + **PostgreSQL** (production: Neon/Supabase free tier); local dev-এ local PostgreSQL অথবা SQLite-ও চলবে (নিচে দেখুন)
- **SWR** দিয়ে short polling (~৪ সেকেন্ড) — সহজ, নির্ভরযোগ্য live update
- **Framer Motion** — সিরিয়াল বদলালে pop animation, list-এ stagger, button press effect
- Font (research করে বাছাই): **Baloo Da 2** — heading + সব নম্বর (মোটা, পরিষ্কার বাংলা সংখ্যা); **Hind Siliguri** — body text
- রং: emerald + gold + coral; light/dark দুই mode-ই সাপোর্ট করে; mobile-first

## Local-এ চালান

Committed schema-তে datasource provider **PostgreSQL** (production-এর জন্য)। Local-এ দুইভাবে চালানো যায়:

**Option A — local PostgreSQL (production-এর সবচেয়ে কাছাকাছি)**

```bash
npm install
cp .env.example .env     # .env-এ নিজের local Postgres-এর DATABASE_URL বসান
npx prisma db push       # database-এ table তৈরি + client generate
npm run dev
```

**Option B — SQLite (zero setup, আগের মতো)**

`prisma/schema.prisma`-তে provider সাময়িকভাবে `"sqlite"` করুন আর `.env`-এ রাখুন
`DATABASE_URL="file:./dev.db"`, তারপর:

```bash
npm install
npx prisma db push
npm run dev
```

(Deploy করার আগে provider আবার `"postgresql"` করে দিতে ভুলবেন না।)

তারপর browser-এ খুলুন:

| Page | URL |
|---|---|
| Home | http://localhost:3000 |
| সহকারীর dashboard | http://localhost:3000/dashboard |
| রোগীর live page | http://localhost:3000/patient |

Production build যাচাই:

```bash
npm run build
npm run start
```

কোনো seed লাগে না — প্রথমবার চালালেই settings আর আজকের দিন নিজে থেকে তৈরি হয়ে যায়। dashboard-এর "চেম্বারের তথ্য" থেকে নাম বদলে নিন।

## Deployment (Vercel + Neon/Supabase PostgreSQL)

Production stack: **Vercel** (app) + free **PostgreSQL** (Neon বা Supabase)। Schema provider already `"postgresql"`।

**ধাপ ১ — Database তৈরি (একবার)**
1. [neon.tech](https://neon.tech)-এ (বা supabase.com-এ) free account খুলে একটা নতুন PostgreSQL database/project বানান।
2. সেখান থেকে **connection string** কপি করুন — দেখতে এমন: `postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require`

**ধাপ ২ — Table তৈরি (একবার, নিজের PC থেকে)**

Repo-র folder-এ `.env` ফাইলে আসল `DATABASE_URL` বসিয়ে চালান:

```bash
npx prisma db push
```

এই একটা command-ই fresh database-এ সব table (Settings, Day, Patient, Notice) বানিয়ে দেবে। (এই project-এ migration history ব্যবহার হয় না — `db push`-ই যথেষ্ট।)

**ধাপ ৩ — Vercel-এ deploy**
1. [vercel.com](https://vercel.com)-এ GitHub দিয়ে sign in করুন → **Add New → Project** → এই repo (`chamber-serial-lite`) Import করুন।
2. Framework Preset: **Next.js** (নিজে থেকে ধরে নেবে)। Build Command ডিফল্টই থাকবে — `npm run build` (ভেতরে `prisma generate` চলবে)।
3. **Environment Variables**-এ যোগ করুন:
   - `DATABASE_URL` = ধাপ ১-এর connection string
4. **Deploy** চাপুন। Build শেষ হলেই live URL পাবেন (`https://chamber-serial-lite-....vercel.app`)।

কোনো seed লাগে না — প্রথমবার চালালেই settings আর আজকের দিন নিজে থেকে তৈরি হয়ে যায়। Database URL বদলালে Vercel-এ env var আপডেট করে redeploy করলেই হবে। পরের ধাপগুলোর জন্য দেখুন [ROADMAP.md](ROADMAP.md)।

## Project structure

```
prisma/schema.prisma        Settings, Day, Patient, Notice models
src/lib/queue.ts            Queue state + estimate হিসাবের মূল logic
src/lib/format.ts           বাংলা সংখ্যা + Dhaka তারিখ/সময়
src/app/api/…               REST routes (state, settings, patients, call-next, notice, day)
src/components/Dashboard.tsx  সহকারীর dashboard
src/components/PatientView.tsx রোগীর live page
src/components/QueueBits.tsx  Shared animated UI pieces
```
