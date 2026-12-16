"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import Logo from "@/components/logo";

const links = [
  { href: "/", label: "Home" },
  { href: "/properties", label: "Properties" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

type BrokerageBadge = {
  show: boolean;
  name: string;
  logoSrc: string;
};

export default function SiteHeader({
  brandName,
  brokerage,
}: {
  brandName: string;
  brokerage: BrokerageBadge;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-sand/80 bg-background/95 backdrop-blur-md">
      <div className="hidden bg-navy px-6 py-2 text-center text-[0.61rem] font-semibold tracking-[0.16em] text-white/80 uppercase md:block">
        Commercial · Office · Residential Properties
      </div>
      <div className="container-wide flex min-h-[5.25rem] items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Logo brandName={brandName} />
          {brokerage.show && brokerage.logoSrc && (
            <Image
              src={brokerage.logoSrc}
              alt={`Powered by ${brokerage.name || "our brokerage"}`}
              width={236}
              height={28}
              unoptimized
              className="h-4 w-auto max-w-[236px] object-contain mix-blend-multiply sm:h-5"
            />
          )}
          {brokerage.show && !brokerage.logoSrc && brokerage.name && (
            <p className="text-[0.55rem] font-bold tracking-[0.12em] text-muted uppercase">
              Powered by {brokerage.name}
            </p>
          )}
        </div>
        <nav aria-label="Main navigation" className="hidden items-center gap-8 lg:flex">
          {links.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative py-3 text-[0.68rem] font-bold tracking-[0.12em] uppercase ${
                  active ? "text-gold" : "text-navy hover:text-gold"
                }`}
              >
                {link.label}
                {active && <span className="absolute inset-x-0 bottom-1 h-px bg-gold" />}
              </Link>
            );
          })}
        </nav>
        <Link href="/properties" className="btn-primary hidden! md:inline-flex! min-h-[2.85rem]! px-5!">
          Explore properties
        </Link>
        <button
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen((value) => !value)}
          className="grid size-11 place-items-center border border-sand text-navy lg:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-sand bg-background px-4 py-5 lg:hidden"
        >
          <div className="mx-auto flex max-w-82rem flex-col">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="border-b border-sand py-3.5 text-sm font-semibold text-navy"
              >
                {link.label}
              </Link>
            ))}
            <Link href="/properties" onClick={() => setOpen(false)} className="btn-primary mt-5 md:hidden!">
              Explore properties
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
