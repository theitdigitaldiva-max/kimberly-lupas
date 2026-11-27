import AdminShell from "@/components/admin/admin-shell";
import { getSiteSettings } from "@/lib/data";
import { requireAdmin } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const [{ user, role }, settings] = await Promise.all([requireAdmin(), getSiteSettings()]);

  return <AdminShell userEmail={user.email ?? "Administrator"} role={role} brandName={settings.brand_name}>{children}</AdminShell>;
}
