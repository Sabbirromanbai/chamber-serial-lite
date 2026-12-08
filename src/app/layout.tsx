import type { Metadata } from "next";
import { Baloo_Da_2, Hind_Siliguri } from "next/font/google";
import "./globals.css";

// Baloo Da 2 — headings and ALL numbers. Its Bengali digits are chunky
// and stay clearly readable even at small sizes (researched choice).
const displayFont = Baloo_Da_2({
  subsets: ["bengali", "latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

// Hind Siliguri — body text. Clean, harmonises Bengali + Latin.
const bodyFont = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Chamber Serial Lite — লাইভ সিরিয়াল",
  description:
    "ডাক্তারের চেম্বারের লাইভ সিরিয়াল — রোগী ঘরে বসেই দেখুন এখন কত নম্বর চলছে।",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <body className="font-body bg-emerald-50 text-emerald-950 antialiased dark:bg-[#04120d] dark:text-emerald-50">
        <div className="page-backdrop" aria-hidden />
        {children}
      </body>
    </html>
  );
}
