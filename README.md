# Chamber Serial Lite

একজন ডাক্তারের চেম্বারের জন্য **লাইভ সিরিয়াল / queue app** — বাংলাদেশের জন্য তৈরি।

সহকারী (assistant) dashboard থেকে রোগীর সিরিয়াল দেন আর একে একে ডাকেন; রোগীরা নিজের ফোনে public page খুলে লাইভ দেখতে পান — এখন কত নম্বর সিরিয়াল চলছে, তাঁর আগে আর কতজন, আনুমানিক কতক্ষণ অপেক্ষা করতে হবে। ডাক্তার দেরি করলে সহকারী এক ট্যাপে ঘোষণা দিতে পারেন, সাথে সাথে সবার আনুমানিক সময় বেড়ে যায়।

## যা যা আছে

**সহকারীর dashboard (`/dashboard`)** — স্টাফ লগইন দিয়ে সুরক্ষিত (নিচে দেখুন)
- চেম্বারের তথ্য: ডাক্তারের নাম, চেম্বারের নাম, প্রতি রোগী গড়ে কত মিনিট — সেভ হয়ে header-এ দেখায়
- ডাক্তারের প্রোফাইল: ছবির লিংক, ডিগ্রি (MBBS, FCPS…), বিশেষজ্ঞতা, অভিজ্ঞতা, ঠিকানা — রোগীরা homepage ও patient page-এ দেখেন
- রোগী যোগ করুন (নাম, চাইলে ফোন, **সমস্যা/আসার কারণ**, **বয়স**) → সিরিয়াল নম্বর নিজে থেকে (বাংলা সংখ্যায়); কারণের জন্য এক-ট্যাপ chip: জ্বর / Follow-up / Report দেখানো / নতুন সমস্যা
- অপেক্ষার তালিকায় প্রতিটি রোগীর সমস্যা ও বয়স এক নজরে দেখা যায় (শুধু dashboard-এ — public page-এ নয়)
- বড় **"পরের জনকে ডাকুন"** button; এখন ভিতরে কে আছেন + কখন ডাকা হয়েছে
- প্রতিটি রোগীর জন্য: হয়ে গেছে / আসেননি / পেছনে দিন (requeue)
- দেরির ঘোষণা: ১৫–৯০ মিনিটের chip অথবা নিজের মতো মিনিট + বার্তা — রোগীদের আনুমানিক সময় সাথে সাথে বদলে যায়
- বিরতি / দিন শেষ control; দিনের হিসাব (মোট, শেষ, আসেননি) এক ট্যাপে copy করা যায়
- **QR পোস্টার** (`/poster`): রিসেপশনের দেয়ালের জন্য print-friendly পোস্টার — বড় QR কোড patient page-এর দিকে
- প্রতিদিন Asia/Dhaka তারিখ অনুযায়ী কিউ নিজে থেকে নতুন হয়; পুরনো দিন history হিসেবে database-এ থাকে

**রোগীর public page (`/patient`)** — কোনো login লাগে না
- একদম উপরে ডাক্তারের প্রোফাইল কার্ড (ছবি, ডিগ্রি, বিশেষজ্ঞতা)
- বিশাল আকারে live "এখন চলছে" সিরিয়াল + এরপরের সিরিয়ালগুলো
- **নাম অথবা সিরিয়াল** দিয়ে নিজেকে খুঁজুন: নাম লিখলে মিলে যাওয়া রোগীদের তালিকা আসে — একই নামে কয়েকজন থাকলে ফোন নম্বরের শেষ ৪ ডিজিট (•••• ১২৩৪) দেখে নিজেরটি চিনে নিন; একজনের বেশি মিল না থাকলে সরাসরি নিজের position আর আনুমানিক অপেক্ষা দেখায় (device-এ সিরিয়ালটি মনে থাকে); নিজের ফলাফলে নিজের সমস্যাও দেখায় — public তালিকায় কারো সমস্যা দেখানো হয় না
- দেরির ঘোষণা banner
- প্রতি ৪ সেকেন্ডে auto-refresh — রিলোড করতে হয় না

**Homepage (`/`)** — চেম্বারের public মুখ
- Hero-তে চেম্বার ও ডাক্তারের পরিচয় + ডাক্তারের প্রোফাইল, live status strip (এখন চলছে + অপেক্ষায় কতজন), রোগীদের জন্য ৩ ধাপে "কিভাবে কাজ করে", ঠিকানা/অভিজ্ঞতা (সেট করা থাকলে), রোগী ও স্টাফ entry card

**লগইন ও ভূমিকা (`/login`) — Better Auth**
- Dashboard ও সব বদলানোর API শুধু লগইন করা ব্যবহারকারীর জন্য; patient page, homepage আর read-only state API সবসময় public
- **৪টি role:** `SUPER_ADMIN` (platform-এর মালিক — সব চেম্বার), `OWNER` (নিজের চেম্বার: ডাক্তার, staff account, settings, report), `STAFF` (শুধু রোজকার সিরিয়ালের কাজ), `DOCTOR` (শুধু নিজের queue দেখা — কোনো বদল নয়)। প্রতিটি অনুমতি server-side প্রতিটি API call-এ যাচাই হয়, শুধু button লুকানো নয়
- **চালু করার ধাপ (একবারই):** Cloudflare → Workers → `chamber-serial-lite` → Settings → Variables and Secrets → Add → নাম `BETTER_AUTH_SECRET`, type **Secret**, value-তে লম্বা random লেখা (যেমন password manager দিয়ে বানানো ৩২+ অক্ষর) → Deploy। তারপর সাইটে `/setup` খুলে নাম/ইমেইল/নিজের password দিয়ে প্রথম **Super Admin** account তৈরি করুন। এরপর dashboard-এর **"লগইন অ্যাকাউন্ট"** section থেকে Owner/Staff/Doctor account তৈরি হবে — public sign-up বন্ধ
- **Fail-safe mode ladder:** `BETTER_AUTH_SECRET` না থাকলে পুরনো shared staff login (`STAFF_USERNAME` / `STAFF_PASSWORD`) চলবে; সেটাও না থাকলে dashboard খোলা থাকে — কোনো deploy-ই মালিককে lock-out করতে পারবে না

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

## Deployment (Cloudflare Workers + Neon PostgreSQL)

Production stack: **Cloudflare Workers** (app — OpenNext adapter দিয়ে Next.js Worker হিসেবে চলে) + **Neon** PostgreSQL (database)। Workers **কখনো ঘুমিয়ে পড়ে না** — free plan-এই always-on, কোনো keep-alive লাগে না।

**ধাপ ১ — Database (Neon, একবার)**
1. [neon.tech](https://neon.tech)-এ free account খুলে একটা নতুন PostgreSQL project বানান।
2. সেখান থেকে **connection string** কপি করুন — দেখতে এমন: `postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require`
3. Table তৈরি/আপডেট করুন (নিজের PC থেকে — repo folder-এ `.env` ফাইলে আসল `DATABASE_URL` বসিয়ে): `npx prisma db push`
   (Runtime-এ app Neon-এর serverless driver দিয়ে query করে — Workers-এ Prisma-র Rust engine চলতে পারে না বলে। `db push`/migration সবসময় Node থেকে চলে, আগের মতোই।)

**ধাপ ২ — Cloudflare-এ deploy**
1. একবার login করুন (যেই Cloudflare account-এ GasHisab আছে): `npx wrangler login`
2. Secrets সেট করুন (একবারই — অথবা Cloudflare dashboard → Workers & Pages → `chamber-serial-lite` → Settings → Variables and Secrets):
   ```bash
   npx wrangler secret put DATABASE_URL
   npx wrangler secret put BETTER_AUTH_SECRET   # লগইন account চালু করতে (লম্বা random string)
   # Legacy (শুধু BETTER_AUTH_SECRET না থাকলে): STAFF_PASSWORD সেট করলে পুরনো shared staff-login gate চালু হয়
   ```
3. Deploy: `npm run deploy` (= `opennextjs-cloudflare build` + `wrangler deploy`)
   Live URL হবে: `https://chamber-serial-lite.<আপনার-account>.workers.dev`

কোনো seed লাগে না — প্রথমবার চালালেই settings আর আজকের দিন নিজে থেকে তৈরি হয়ে যায়।

> ℹ️ **Workers free plan-এর সীমা:** দিনে 100,000 request free; প্রতি request-এ **10 ms CPU time**। এই app-এর page-গুলো হালকা (static shell + ছোট API), তাই একটা chamber-এর স্বাভাবিক ব্যবহারে যথেষ্ট। পরে চাপ বাড়লে **Workers Paid ($5/মাস)**-এ CPU সীমা অনেক বেড়ে যায় — শুধু plan বদল, কোনো rebuild লাগবে না।

Local-এ Workers runtime-এই test করতে: `npm run preview` (OpenNext build + wrangler dev)। শুধু UI দেখতে আগের মতো `npm run dev`-ও চলে।

পরের ধাপগুলোর জন্য দেখুন [ROADMAP.md](ROADMAP.md)।

## Project structure

```
wrangler.jsonc              Cloudflare Workers config (nodejs_compat, ASSETS)
open-next.config.ts         OpenNext Cloudflare adapter config
prisma/schema.prisma        Settings, Day, Patient (name/phone/reason/age), Notice, Doctor, Chamber + Better Auth models (User/Session/Account/Verification)
src/lib/queue.ts            Queue state + estimate হিসাবের মূল logic
src/lib/search.ts           রোগীর নাম/সিরিয়াল lookup + ফোন mask
src/lib/auth.ts             Better Auth config (email+password, sign-up বন্ধ, role fields)
src/lib/session.ts          Server-side session + RBAC guards + account তৈরি
src/lib/legacy-auth.ts      পুরনো shared staff login (BETTER_AUTH_SECRET না থাকলে)
src/lib/auth-config.ts      কোন auth mode চলছে (import-free, middleware-safe)
src/lib/format.ts           বাংলা সংখ্যা + Dhaka তারিখ/সময়
src/middleware.ts           Dashboard + mutating API-র login gate
src/app/api/…               REST routes (state, settings, patients, call-next, notice, day, auth, accounts, setup, me)
src/app/login/page.tsx      লগইন পেজ
src/app/setup/page.tsx      প্রথম Super Admin account তৈরির পেজ (একবারই)
src/app/poster/page.tsx     Print-friendly QR পোস্টার (রিসেপশনের জন্য)
src/components/Dashboard.tsx  সহকারীর dashboard
src/components/PatientView.tsx রোগীর live page
src/components/QueueBits.tsx  Shared animated UI pieces
```
