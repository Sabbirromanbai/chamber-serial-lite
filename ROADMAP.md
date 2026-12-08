# Chamber Serial Lite — Roadmap

## Phase 1 — MVP (হয়ে গেছে ✅)

- একক চেম্বার, assistant dashboard + public patient page
- লাইভ কিউ (SWR polling ~৪ সেকেন্ড), সিরিয়াল দেওয়া, পরের জনকে ডাকা, done / no-show / requeue
- রোগীর নাম/সিরিয়াল lookup (একই নামে ফোনের শেষ ৪ ডিজিট দিয়ে চেনা), রোগীর সমস্যা (reason) + বয়স
- ডাক্তারের প্রোফাইল (ছবি, ডিগ্রি, বিশেষজ্ঞতা) — homepage + patient page-এ
- Complete homepage: live status strip, "কিভাবে কাজ করে", চেম্বারের তথ্য
- দেরির ঘোষণা + আনুমানিক অপেক্ষার হিসাব
- প্রতিদিন Asia/Dhaka তারিখে auto-reset, পুরনো দিন history
- Production database: Neon PostgreSQL (Prisma, `db push` দিয়ে schema sync)
- Hosting: **Render** Web Service (plain Node server), **free plan দিয়ে শুরু** — Build: `npm install && npx prisma db push && npm run build`, Start: `npm run start`। Free service ~১৫ মিনিট idle-এ ঘুমিয়ে পড়ে (~১ মিনিটে জাগে) — launch-এ চলবে; keep-alive ping দিয়ে chamber-hours-এ জাগিয়ে রাখা যায়। প্রথম paying customer এলে Starter ($7, always-on) বা Railway-তে যাওয়া শুধু config/plan বদল, rebuild নয়

### স্টাফ লগইন (handover-এর জন্য যোগ হয়েছে ✅)
- Env-based একক staff login (`STAFF_USERNAME` / `STAFF_PASSWORD`), httpOnly signed session cookie (৭ দিন), middleware দিয়ে `/dashboard`, `/poster` ও সব mutating API সুরক্ষিত; patient page ও read-only API সবসময় public
- **Fail-safe:** password env সেট না থাকলে gate বন্ধ — সেট করলেই চালু
- **SaaS phase-এ এই login বদলে যাবে:** Better Auth + multi-chamber account (নিচে Phase 2) এই single-chamber login-কে replace করবে

### QR পোস্টার (হয়ে গেছে ✅)
- `/poster` — print-friendly A4 পোস্টার: চেম্বার/ডাক্তারের নাম, বড় QR (current origin থেকে `/patient` URL — যেকোনো domain-এ ঠিক থাকে), ৩ ধাপের নির্দেশনা, প্রিন্ট button + print CSS

## Phase 2 — আসল product

### 1. Login + multi-chamber (Better Auth)
- **Better Auth** দিয়ে doctor/assistant account — প্রতিটি চেম্বারের নিজের dashboard
- প্রতিটি চেম্বারের আলাদা public link / slug, যেমন `/c/<chamber-slug>`
- Role: owner (doctor) বনাম assistant — শুধু assistant-রা সিরিয়াল চালাবেন, owner রিপোর্ট দেখবেন
- Schema-তে `Chamber` model যোগ করে Settings/Day-কে chamber-এর অধীনে নেওয়া

### 2. Supabase PostgreSQL + Realtime
- Prisma provider `sqlite` → `postgresql`, Supabase-এর `DATABASE_URL` (schema ইতিমধ্যেই Postgres-ready — কোনো SQLite-only trick নেই)
- `npx prisma migrate deploy` দিয়ে production migration
- Polling-এর বদলে **Supabase Realtime**: সিরিয়াল বদলালেই patient page-এ সাথে সাথে update (কোনো অপেক্ষা নয়)
- পুরনো polling fallback হিসেবে রাখা যেতে পারে

### 3. SMS gateway (রোগীর alert)
- বাংলাদেশি SMS gateway (যেমন SSL Wireless / Greenweb / BulkSMSBD) integrate করা
- রোগীর পালা আসার ২–৩ সিরিয়াল আগে auto SMS: "আপনার সিরিয়াল আসছে, প্রস্তুত থাকুন"
- দেরির ঘোষণা SMS broadcast (শুধু অপেক্ষমাণ রোগীদের)
- প্রতি চেম্বারের SMS balance / pack system

### 4. Subscription billing — SSLCommerz
- প্রতি চেম্বার মাসে **৳৪৯৯–৯৯৯** subscription, **SSLCommerz** দিয়ে bKash/card payment
- Free trial (যেমন ১৪ দিন), মেয়াদ শেষ হলে dashboard-এ graceful lock + renew prompt
- Payment history + invoice page

### 5. PWA
- Installable app — assistant-এর সস্তা Android phone-এও home screen থেকে এক ট্যাপে খুলবে
- Offline-এ শেষ দেখা কিউ দেখানো; network ফিরলে auto sync
- ~~Chamber-এর QR code poster~~ — হয়ে গেছে ✅ (Phase 1, `/poster`)

## পরে ভাবা যায়

- একই ডাক্তারের একাধিক চেম্বার / সময়সূচি (সকাল-বিকেল shift)
- Appointment booking (আগে থেকে সিরিয়াল নেওয়া)
- WhatsApp notification (SMS-এর পাশাপাশি)
- Doctor-এর জন্য weekly report — কত রোগী, গড় অপেক্ষা, no-show হার
