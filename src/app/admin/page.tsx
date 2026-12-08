import AdminPanel from "@/components/AdminPanel";

/**
 * /admin — the Super Admin panel. The middleware sends signed-out
 * visitors (Better Auth mode) to the separate /admin/login door; the
 * panel itself double-checks the role via /api/me, and every API it
 * calls enforces SUPER_ADMIN on the server.
 */
export default function AdminPage() {
  return (
    <main>
      <AdminPanel />
    </main>
  );
}
