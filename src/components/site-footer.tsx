import Link from "next/link";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import Logo from "@/components/logo";
import CopyrightYear from "@/components/copyright-year";
import type { SiteSettings } from "@/lib/types";

export default function SiteFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="bg-navy text-white">
      <div className="container-wide grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.35fr_0.7fr_0.9fr] lg:py-20">
        <div>
          <Logo brandName={settings.brand_name} light />
          <p className="mt-6 max-w-sm text-sm leading-7 text-white/65">{settings.brand_tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {settings.facebook_url && (
              <a
                href={settings.facebook_url}
                target="_blank"
                rel="noreferrer"
                className="border border-white/20 px-4 py-2 text-[0.65rem] font-bold tracking-[0.12em] text-white/70 uppercase hover:border-gold-light hover:text-gold-light"
              >
                Facebook
              </a>
            )}
            {settings.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="border border-white/20 px-4 py-2 text-[0.65rem] font-bold tracking-[0.12em] text-white/70 uppercase hover:border-gold-light hover:text-gold-light"
              >
                Instagram
              </a>
            )}
          </div>
        </div>
        <div>
          <p className="text-[0.65rem] font-bold tracking-[0.18em] text-gold-light uppercase">Explore</p>
          <nav aria-label="Footer navigation" className="mt-5 flex flex-col items-start gap-3">
            {[
              ["/properties", "All properties"],
              ["/about", "Our approach"],
              ["/contact", "Contact us"],
              ["/admin/login", "Admin portal"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="text-sm text-white/70 hover:text-white">
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div>
          <p className="text-[0.65rem] font-bold tracking-[0.18em] text-gold-light uppercase">Get in touch</p>
          <div className="mt-5 space-y-4 text-sm text-white/70">
            {settings.contact_email && (
              <a href={`mailto:${settings.contact_email}`} className="flex items-center gap-3 hover:text-white">
                <Mail className="size-4 shrink-0 text-gold-light" />
                {settings.contact_email}
              </a>
            )}
            {settings.contact_phone && (
              <a href={`tel:${settings.contact_phone}`} className="flex items-center gap-3 hover:text-white">
                <Phone className="size-4 shrink-0 text-gold-light" />
                {settings.contact_phone}
              </a>
            )}
            {settings.office_address && <p>{settings.office_address}</p>}
            {settings.office_hours && <p>{settings.office_hours}</p>}
            <Link href="/contact" className="inline-flex items-center gap-2 pt-1 text-gold-light hover:text-white">
              Start a conversation <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-wide flex flex-col gap-2 py-5 text-[0.68rem] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© <CopyrightYear /> {settings.brand_name}. All rights reserved.</p>
          <p>Real estate guidance without the pressure.</p>
        </div>
      </div>
    </footer>
  );
}
