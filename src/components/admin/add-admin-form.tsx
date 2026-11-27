"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Eye, EyeOff, LoaderCircle, UserPlus } from "lucide-react";
import { createAdmin, type AdminFormState } from "@/app/admin/actions/admins";

const initialState: AdminFormState = { status: "idle", message: "" };

export default function AddAdminForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(createAdmin, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const error = (field: string) => state.fieldErrors?.[field];

  return (
    <form action={formAction} className="surface-card p-6 md:p-8">
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center bg-ivory text-gold"><UserPlus className="size-5" /></span>
        <div>
          <h2 className="font-serif text-2xl text-navy">Add an administrator</h2>
          <p className="mt-1 text-xs leading-6 text-muted">They can manage properties, inquiries, images, and website content.</p>
        </div>
      </div>

      {state.message && (
        <div role={state.status === "error" ? "alert" : "status"} className={`form-alert mt-6 flex items-start gap-2 ${state.status === "error" ? "form-alert-error" : "form-alert-success"}`}>
          {state.status === "success" && <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
          {state.message}
        </div>
      )}

      <div className="mt-7 space-y-5">
        <div>
          <label htmlFor="new-admin-email" className="label">Email address</label>
          <input id="new-admin-email" name="email" type="email" required maxLength={254} autoComplete="off" defaultValue="" className="field" placeholder="admin@example.com" aria-invalid={Boolean(error("email"))} disabled={!configured} />
          {error("email") && <p className="field-error">{error("email")}</p>}
        </div>
        <div>
          <label htmlFor="new-admin-password" className="label">Temporary password</label>
          <div className="relative">
            <input id="new-admin-password" name="password" type={showPassword ? "text" : "password"} required minLength={12} maxLength={128} autoComplete="new-password" className="field !pr-12" placeholder="At least 12 characters" aria-invalid={Boolean(error("password"))} disabled={!configured} />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              aria-pressed={showPassword}
              disabled={!configured}
              className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center text-muted hover:text-gold disabled:opacity-50"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {error("password") && <p className="field-error">{error("password")}</p>}
        </div>
        <div>
          <label htmlFor="confirm-admin-password" className="label">Confirm password</label>
          <input id="confirm-admin-password" name="confirm_password" type={showPassword ? "text" : "password"} required minLength={12} maxLength={128} autoComplete="new-password" className="field" placeholder="Type the password again" aria-invalid={Boolean(error("confirm_password"))} disabled={!configured} />
          {error("confirm_password") && <p className="field-error">{error("confirm_password")}</p>}
        </div>
      </div>

      <button type="submit" disabled={pending || !configured} className="btn-primary mt-7 w-full">
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
        {pending ? "Creating account…" : "Create administrator"}
      </button>
      <p className="mt-4 text-xs leading-6 text-muted">Share the login details securely. New accounts are confirmed automatically so they can sign in immediately.</p>
    </form>
  );
}
