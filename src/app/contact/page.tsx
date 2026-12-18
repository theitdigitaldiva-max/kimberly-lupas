import type { Metadata } from "next";
import Image from "next/image";
import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import InquiryForm from "@/components/inquiry-form";
import SiteShell from "@/components/site-shell";
import { getSiteSettings } from "@/lib/data";
import { brandOgImages } from "@/lib/seo";

// Admin saves revalidate the whole layout, and this bounds staleness if one is missed.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = "Contact";
  const description = `Contact ${settings.brand_name} to ask about a property, arrange a viewing, or discuss your property goals.`;
  return {
    title,
    description,
    alternates: { canonical: "/contact" },
    openGraph: { title, description, url: "/contact", images: brandOgImages },
    twitter: { card: "summary_large_image", title, description, images: brandOgImages },
  };
}

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const details = [
    { icon: Mail, label: "Email", value: settings.contact_email, href: settings.contact_email ? `mailto:${settings.contact_email}` : undefined },
    { icon: Phone, label: "Phone", value: settings.contact_phone, href: settings.contact_phone ? `tel:${settings.contact_phone}` : undefined },
    { icon: MapPin, label: "Office Name", value: settings.office_address },
    { icon: Clock3, label: "Hours", value: settings.office_hours },
  ].filter((detail) => detail.value);

  return (
    <SiteShell>
      <section className="bg-navy py-20 text-white md:py-28">
        <div className="container-wide">
          <p className="eyebrow text-gold-light">Get in touch</p>
          <h1 className="display-title mt-6 max-w-4xl text-balance text-[3.4rem] md:text-[5.4rem]">{settings.contact_heading}</h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-white/70">{settings.contact_text}</p>
        </div>
      </section>
      <section className="container-wide grid gap-14 py-20 md:py-28 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
        <div>
          <p className="eyebrow">Contact details</p>
          <h2 className="display-title mt-5 text-[2.8rem] text-navy md:text-[3.8rem]">We’re here to help.</h2>
          <p className="mt-5 text-sm leading-7 text-muted">
            Ask about a listing, request a viewing, or tell us what you’re looking for. You can also use the form and we’ll respond using the details you provide.
          </p>
          <div className="mt-8 flex items-center gap-4 border border-sand bg-ivory p-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-full border-2 border-gold">
              <Image src="/images/kimberly-lupas.png" alt={settings.agent_name} fill sizes="4rem" className="object-cover object-center" />
            </div>
            <div>
              <p className="font-serif text-xl text-navy">{settings.agent_name}</p>
              <p className="mt-1 text-[0.62rem] font-bold tracking-[0.1em] text-gold uppercase">{settings.agent_role}{settings.agent_license_no && ` · License ${settings.agent_license_no}`}</p>
              {settings.contact_phone && <a href={`tel:${settings.contact_phone}`} className="mt-1 block text-xs text-muted hover:text-gold">{settings.contact_phone}</a>}
            </div>
          </div>
          <div className="mt-10 space-y-1">
            {details.map((detail) => {
              const content = (
                <>
                  <span className="grid size-11 shrink-0 place-items-center bg-ivory text-gold"><detail.icon className="size-4" /></span>
                  <span>
                    <span className="block text-[0.6rem] font-bold tracking-[0.13em] text-muted uppercase">{detail.label}</span>
                    <span className="mt-1 block text-sm font-semibold text-navy">{detail.value}</span>
                  </span>
                </>
              );
              return detail.href ? (
                <a key={detail.label} href={detail.href} className="flex items-center gap-4 border-b border-sand py-5 hover:text-gold">{content}</a>
              ) : (
                <div key={detail.label} className="flex items-center gap-4 border-b border-sand py-5">{content}</div>
              );
            })}
          </div>
          <div className="mt-10 border-l-2 border-gold bg-ivory p-6">
            <p className="font-serif text-2xl leading-tight text-navy">Not sure where to begin?</p>
            <p className="mt-2 text-sm leading-6 text-muted">Browse the collection first, then send an inquiry from any property that catches your eye.</p>
          </div>
        </div>
        <div className="surface-card p-6 md:p-10">
          <p className="eyebrow">Send a message</p>
          <h2 className="mt-5 font-serif text-[2.5rem] text-navy">How can we help?</h2>
          <div className="mt-8">
            <InquiryForm />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
