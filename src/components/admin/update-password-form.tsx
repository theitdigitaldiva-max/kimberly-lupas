"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function UpdatePasswordForm() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const client = useRef<ReturnType<typeof createBrowserSupabaseClient> | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "invalid">("loading");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const supabase = createBrowserSupabaseClient();
    client.current = supabase;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || !session) return;
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        setPhase("ready");
        window.history.replaceState(null, "", window.location.pathname);
      }
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (data.session) {
        setPhase("ready");
        window.history.replaceState(null, "", window.location.pathname);
      } else {
        setPhase("invalid");
        setError(sessionError?.message || "This recovery link is invalid or has expired. Request a new recovery email from Supabase.");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [configured]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirm_password") ?? "");

    if (password.length < 12) {
      setError("Use at least 12 characters for your new password.");
      return;
    }
    if (password.length > 128) {
      setError("Use no more than 128 characters for your new password.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    if (!client.current) {
      setError("The secure session is not ready. Reload this page and try again.");
      return;
    }

    setPending(true);
    setError("");
    const { error: updateError } = await client.current.auth.updateUser({ password });

    if (updateError) {
      setError(updateError.message);
      setPending(false);
      return;
    }

    await client.current.auth.signOut();
    router.replace("/admin/login?reset=success");
  }

  if (!configured) {
    return (
      <div className="mt-8 space-y-5">
        <div role="alert" className="form-alert form-alert-error">Supabase is not configured. Add the project URL and public anon key before using password recovery.</div>
        <a href="/admin/login" className="btn-primary w-full">Return to administrator sign in</a>
      </div>
    );
  }

  if (phase === "loading") {
    return (
      <div className="mt-8 flex items-center gap-3 text-sm text-muted" role="status">
        <LoaderCircle className="size-4 animate-spin" /> Verifying your recovery link…
      </div>
    );
  }

  if (phase === "invalid") {
    return (
      <div className="mt-8 space-y-5">
        <div role="alert" className="form-alert form-alert-error">{error}</div>
        <a href="/admin/login" className="btn-primary w-full">Return to administrator sign in</a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      {error && <div role="alert" className="form-alert form-alert-error">{error}</div>}
      <div>
        <label htmlFor="recovery-password" className="label">New password</label>
        <div className="relative">
          <input
            id="recovery-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
            className="field !pr-12"
            placeholder="At least 12 characters"
            disabled={pending}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide new password" : "Show new password"}
            aria-pressed={showPassword}
            disabled={pending}
            className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center text-muted hover:text-gold disabled:opacity-50"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <div>
        <label htmlFor="recovery-password-confirmation" className="label">Confirm new password</label>
        <div className="relative">
          <input
            id="recovery-password-confirmation"
            name="confirm_password"
            type={showConfirmation ? "text" : "password"}
            required
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
            className="field !pr-12"
            placeholder="Type the password again"
            disabled={pending}
          />
          <button
            type="button"
            onClick={() => setShowConfirmation((visible) => !visible)}
            aria-label={showConfirmation ? "Hide password confirmation" : "Show password confirmation"}
            aria-pressed={showConfirmation}
            disabled={pending}
            className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center text-muted hover:text-gold disabled:opacity-50"
          >
            {showConfirmation ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}
        {pending ? "Updating password…" : "Update password"}
        {!pending && <ArrowRight className="size-4" />}
      </button>
    </form>
  );
}
