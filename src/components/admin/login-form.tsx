"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { login, type LoginState } from "@/app/admin/login/actions";

const initialState: LoginState = { error: "" };

export default function LoginForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="mt-8 space-y-5">
      {state.error && <div role="alert" className="form-alert form-alert-error">{state.error}</div>}
      <div>
        <label htmlFor="admin-email" className="label">Email address</label>
        <input id="admin-email" name="email" type="email" required autoComplete="email" className="field" placeholder="Administrator email" disabled={!configured} />
      </div>
      <div>
        <label htmlFor="admin-password" className="label">Password</label>
        <div className="relative">
          <input id="admin-password" name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" className="field !pr-12" placeholder="Your password" disabled={!configured} />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            disabled={!configured}
            className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center text-muted hover:text-gold disabled:opacity-50"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <button type="submit" disabled={pending || !configured} className="btn-primary w-full">
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}
        {pending ? "Signing in…" : "Sign in to dashboard"}
        {!pending && <ArrowRight className="size-4" />}
      </button>
      {!configured && (
        <p className="text-center text-xs leading-6 text-muted">Supabase environment variables must be configured before administrator sign-in is available.</p>
      )}
    </form>
  );
}
