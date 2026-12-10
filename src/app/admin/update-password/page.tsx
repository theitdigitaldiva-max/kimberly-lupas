import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import UpdatePasswordForm from "@/components/admin/update-password-form";

export const metadata: Metadata = {
  title: "Update administrator password",
  robots: { index: false, follow: false },
};

export default function UpdatePasswordPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-ivory px-5 py-14">
      <div className="w-full max-w-md">
        <Link href="/admin/login" className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold">
          <ArrowLeft className="size-3.5" /> Back to sign in
        </Link>
        <div className="mt-12 border border-sand bg-white p-7 shadow-[0_18px_50px_rgba(10,10,10,0.08)] sm:p-9">
          <p className="eyebrow">Secure account recovery</p>
          <h1 className="display-title mt-5 text-[2.8rem] text-navy">Choose a new password.</h1>
          <p className="mt-3 text-sm leading-6 text-muted">Enter a new password for your administrator account. Use at least 12 characters.</p>
          <UpdatePasswordForm />
          <p className="mt-8 flex items-center gap-2 border-t border-sand pt-6 text-xs leading-6 text-muted">
            <ShieldCheck className="size-4 shrink-0 text-gold" /> Your password is sent securely to Supabase and is never stored on this page.
          </p>
        </div>
      </div>
    </main>
  );
}
