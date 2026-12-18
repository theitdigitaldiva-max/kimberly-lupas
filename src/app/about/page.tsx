import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Compass, HeartHandshake, Languages, Phone, ShieldCheck } from "lucide-react";
import SiteShell from "@/components/site-shell";
import { getSiteSettings } from "@/lib/data";
import { brandOgImages } from "@/lib/seo";

// Admin saves revalidate the whole layout, and this bounds staleness if one is missed.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = `About ${settings.agent_name.split(" ")[0]}`;
  const description = `Meet ${settings.agent_name}, a ${settings.agent_role.toLowerCase()} helping clients find commercial, office, and residential properties that fit their goals.`;
  return {
    title,
    description,
    alternates: { canonical: "/about" },
    openGraph: { title, description, url: "/about", images: brandOgImages },
    twitter: { card: "summary_large_image", title, description, images: brandOgImages },
  };
}

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const firstName = settings.agent_name.split(" ")[0];
  const bioParagraphs = settings.about_text.split(/\n{2,}/).filter(Boolean);
  const facts = [
    { icon: BadgeCheck, label: "Accredited License No.", value: settings.agent_license_no },
    { icon: Building2, label: "Office Name", value: settings.office_address },
    { icon: Languages, label: "Languages Spoken", value: settings.agent_languages },
  ].filter((fact) => fact.value);

  return (
    <SiteShell>
      <section className="relative overflow-hidden bg-navy py-20 text-white md:py-28">
        <div className="container-wide grid items-center gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
          <div className="relative mx-auto w-full max-w-[22rem]">
            <div className="absolute inset-5 rounded-full border border-gold/30" aria-hidden="true" />
            <div className="relative mx-auto aspect-square w-64 overflow-hidden rounded-full border-4 border-gold bg-white/5 shadow-2xl md:w-80">
              <Image
                src="/images/kimberly-lupas.png"
                alt={`${settings.agent_name}, ${settings.agent_role}`}
                fill
                priority
                sizes="(max-width: 768px) 16rem, 20rem"
                className="object-cover object-center"
              />
            </div>
          </div>
          <div className="text-center lg:text-left">
            <p className="eyebrow justify-center text-gold-light lg:justify-start">Your real estate advisor</p>
            <h1 className="display-title mt-6 text-balance text-[3.4rem] md:text-[5.2rem]">{settings.agent_name}</h1>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <span className="status-pill bg-gold text-white">{settings.agent_role}</span>
              {settings.contact_phone && (
                <a href={`tel:${settings.contact_phone}`} className="inline-flex items-center gap-2 border border-white/25 px-4 py-2 text-sm text-white/80 hover:border-gold-light hover:text-gold-light">
                  <Phone className="size-4" /> {settings.contact_phone}
                </a>
              )}
            </div>
            <dl className="mt-10 grid gap-6 border-t border-white/15 pt-8 text-left sm:grid-cols-3">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="flex items-center gap-2 text-[0.58rem] font-bold tracking-[0.13em] text-gold-light uppercase">
                    <fact.icon className="size-4 shrink-0" /> {fact.label}
                  </dt>
                  <dd className="mt-2 text-sm leading-6 text-white/80">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32">
        <div className="container-wide grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
          <div>
            <p className="eyebrow">{settings.about_eyebrow}</p>
            <h2 className="display-title mt-5 text-balance text-[3rem] text-navy md:text-[4.3rem]">{settings.about_heading}</h2>
            <Link href="/contact" className="btn-primary mt-9">Start a conversation <ArrowRight className="size-4" /></Link>
          </div>
          <div className="space-y-6">
            {bioParagraphs.map((paragraph) => (
              <p key={paragraph} className="text-base leading-8 text-muted">{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ivory py-24 md:py-32">
        <div className="container-wide">
          <div className="max-w-2xl">
            <p className="eyebrow">What guides her</p>
            <h2 className="display-title mt-5 text-[3rem] text-navy md:text-[4.3rem]">Good guidance starts with listening.</h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { icon: Compass, number: "01", title: "Clarity", text: "Straightforward information, thoughtful context, and advice that helps you make confident decisions." },
              { icon: HeartHandshake, number: "02", title: "Care", text: "Time to understand your priorities and genuine attention to every property goal." },
              { icon: ShieldCheck, number: "03", title: "Integrity", text: "Honest conversations, responsible guidance, and no pressure to move faster than feels right." },
            ].map((value) => (
              <article key={value.title} className="border border-sand bg-background p-8">
                <div className="flex items-center justify-between">
                  <value.icon className="size-8 stroke-1 text-gold" />
                  <span className="font-serif text-3xl text-sand">{value.number}</span>
                </div>
                <h3 className="mt-8 font-serif text-3xl text-navy">{value.title}</h3>
                <p className="mt-4 text-sm leading-7 text-muted">{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32">
        <div className="container-wide grid items-center gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
          <div>
            <p className="eyebrow">A better experience</p>
            <h2 className="display-title mt-5 text-[3rem] text-navy md:text-[4.3rem]">Property search, without the usual pressure.</h2>
          </div>
          <div className="space-y-8">
            {[
              ["Commercial, office & residential", "Support across property types, matched to your needs, goals, and future plans."],
              ["Guidance around your goals", "Your timeline, budget, and priorities shape the conversation from the very beginning."],
              ["Support beyond the listing", `From your first question to arranging a viewing, ${firstName} helps make the next step easier.`],
            ].map(([title, text]) => (
              <div key={title} className="border-l border-gold pl-6">
                <h3 className="font-serif text-2xl text-navy">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-navy py-20 text-center text-white">
        <div className="container-wide">
          <p className="eyebrow justify-center text-gold-light before:hidden">Let’s talk</p>
          <h2 className="display-title mx-auto mt-5 max-w-3xl text-[3rem] md:text-[4.2rem]">Your next move starts with a simple conversation.</h2>
          <Link href="/contact" className="btn-primary mt-8">Contact {firstName} <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </SiteShell>
  );
}
