import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import LoginForm from "@/components/admin/login-form";
import Logo from "@/components/logo";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSiteSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Administrator sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const settings = await getSiteSettings();
  const configured = isSupabaseConfigured();

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative isolate hidden overflow-hidden lg:block">
        <Image src="/images/living-room.jpg" alt="Elegant interior in a contemporary home" fill priority sizes="55vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-navy/65" />
        <div className="flex h-full flex-col justify-between p-12 text-white xl:p-16">
          <Logo brandName={settings.brand_name} light />
          <div>
            <p className="eyebrow !text-gold-light">{settings.brand_name} administration</p>
            <h1 className="display-title mt-6 max-w-xl text-[3.8rem] xl:text-[5rem]">Your collection, beautifully managed.</h1>
            <p className="mt-6 max-w-md text-sm leading-7 text-white/70">Publish properties, care for every inquiry, and keep your website current from one secure workspace.</p>
          </div>
          <p className="flex items-center gap-2 text-xs text-white/60"><ShieldCheck className="size-4 text-gold-light" /> Secure, role-based administrator access</p>
        </div>
      </section>
      <section className="flex items-center justify-center bg-ivory px-5 py-14 sm:px-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden"><Logo brandName={settings.brand_name} /></div>
          <Link href="/" className="mt-10 inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold lg:mt-0">
            <ArrowLeft className="size-3.5" /> Back to website
          </Link>
          <div className="mt-12">
            <p className="eyebrow">Private portal</p>
            <h2 className="display-title mt-5 text-[3rem] text-navy">Welcome back.</h2>
            <p className="mt-3 text-sm leading-6 text-muted">Sign in with your approved administrator account.</p>
          </div>
          {params.error === "unauthorized" && <div role="alert" className="form-alert form-alert-error mt-6">This account does not have administrator access.</div>}
          {params.error === "setup" && <div role="alert" className="form-alert form-alert-error mt-6">Supabase is not configured yet. Add the project URL and public anon key, then try again.</div>}
          {params.reset === "success" && <div role="status" className="form-alert form-alert-success mt-6">Your password was updated successfully. Sign in with your new password.</div>}
          <LoginForm configured={configured} />
          <p className="mt-8 border-t border-sand pt-6 text-xs leading-6 text-muted">Access is limited to approved administrators. There is no public account registration.</p>
        </div>
      </section>
    </main>
  );
}
