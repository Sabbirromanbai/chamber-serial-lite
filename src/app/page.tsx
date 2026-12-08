import LandingPage from "@/components/LandingPage";

/**
 * Root `/` is the marketing landing page (owner's locked entry flow:
 * landing → login → dashboard/admin). The chamber's own live queue
 * lives at /patient (QR, no login) and the staff dashboard at
 * /dashboard — this page only introduces the product and routes each
 * visitor to the right door.
 */
export default function HomePage() {
  return <LandingPage />;
}
