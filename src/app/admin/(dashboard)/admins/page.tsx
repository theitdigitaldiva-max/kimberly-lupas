import type { Metadata } from "next";
import { LockKeyhole, ShieldCheck, UserCog, Users } from "lucide-react";
import AddAdminForm from "@/components/admin/add-admin-form";
import DeleteAdminButton from "@/components/admin/delete-admin-button";
import { getAdminUsers } from "@/lib/data";
import { requireSuperAdmin } from "@/lib/supabase/auth";
import { isAdminManagementConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add Admins", robots: { index: false, follow: false } };

export default async function AdminUsersPage() {
  const { user } = await requireSuperAdmin();
  const [admins, configured] = await Promise.all([getAdminUsers(), isAdminManagementConfigured()]);

  return (
    <div>
      <div>
        <p className="eyebrow">Access control</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Add admins.</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">Create additional administrator accounts and remove access when needed. Your super-admin account is protected and cannot be deleted or demoted.</p>
      </div>

      {!configured && (
        <div role="alert" className="form-alert form-alert-error mt-8 flex items-start gap-3">
          <LockKeyhole className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">Add Admins is not configured yet.</p>
            <p className="mt-1 text-xs leading-6">Add the server-only <code>SUPABASE_SECRET_KEY</code> to the website environment and restart. Never use the public anon key here, and never paste the secret key into chat.</p>
          </div>
        </div>
      )}

      <div className="mt-10 grid items-start gap-8 xl:grid-cols-[0.85fr_1.15fr]">
        <AddAdminForm configured={configured} />

        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-sand px-6 py-5">
            <div className="flex items-center gap-3">
              <Users className="size-5 text-gold" />
              <h2 className="font-serif text-2xl text-navy">Website administrators</h2>
            </div>
            <span className="status-pill bg-ivory text-navy">{admins.length}</span>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Administrator</th><th>Role</th><th>Added</th><th>Actions</th></tr></thead>
              <tbody>
                {admins.map((admin) => {
                  const isCurrentUser = admin.user_id === user.id;
                  const isSuperAdmin = admin.role === "super_admin";
                  return (
                    <tr key={admin.user_id}>
                      <td>
                        <p className="font-semibold text-navy">{admin.email}</p>
                        {isCurrentUser && <p className="mt-1 text-xs text-gold">Your account</p>}
                      </td>
                      <td>
                        <span className={`status-pill ${isSuperAdmin ? "bg-gold text-white" : "bg-ivory text-navy"}`}>
                          {isSuperAdmin ? "Super admin" : "Administrator"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-xs text-muted">
                        {new Date(admin.created_at).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })}
                      </td>
                      <td>
                        {isSuperAdmin ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5 text-gold" /> Protected</span>
                        ) : (
                          <DeleteAdminButton userId={admin.user_id} email={admin.email} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-sand bg-ivory px-6 py-4">
            <p className="flex items-start gap-2 text-xs leading-6 text-muted"><UserCog className="mt-0.5 size-4 shrink-0 text-gold" /> Only the super admin can create or remove administrator accounts.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
