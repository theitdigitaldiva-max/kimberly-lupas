import type { Metadata } from "next";
import SettingsForm from "@/components/admin/settings-form";
import { getSiteSettings } from "@/lib/data";
import { resolveBrokerageLogoSrc } from "@/lib/branding";

export const metadata: Metadata = { title: "Website content", robots: { index: false, follow: false } };

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-4xl">
      <div>
        <p className="eyebrow">Website content</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Make it yours.</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">Update the business name, page introductions, and contact details. Saved changes appear across the public website.</p>
      </div>
      <div className="mt-9"><SettingsForm settings={settings} brokerageLogoUrl={resolveBrokerageLogoSrc(settings.brokerage_logo_path)} /></div>
    </div>
  );
}
