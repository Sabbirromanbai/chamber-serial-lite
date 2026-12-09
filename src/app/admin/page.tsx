import AdminPanel from "@/components/AdminPanel";

/**
 * /admin — the Super Admin panel. The middleware sends signed-out
 * visitors (Better Auth mode) to the one login page (/login); after
 * sign-in a Super Admin account is routed here by role. The panel
 * itself double-checks the role via /api/me, and every API it calls
 * enforces SUPER_ADMIN on the server.
 */
export default function AdminPage() {
  return (
    <main>
      <AdminPanel />
    </main>
  );
}
