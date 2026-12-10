"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, ExternalLink, Images, LayoutDashboard, LogOut, Mail, Settings2, Tags, UserCog } from "lucide-react";
import Logo from "@/components/logo";
import { logout } from "@/app/admin/login/actions";
import type { AdminRole } from "@/lib/types";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/properties", label: "Properties", icon: Building2 },
  { href: "/admin/property-types", label: "Property types", icon: Tags },
  { href: "/admin/inquiries", label: "Inquiries", icon: Mail },
  { href: "/admin/settings", label: "Website content", icon: Settings2 },
  { href: "/admin/hero-media", label: "Homepage backdrop", icon: Images },
];

export default function AdminShell({
  children,
  userEmail,
  role,
  brandName,
}: {
  children: React.ReactNode;
  userEmail: string;
  role: AdminRole;
  brandName: string;
}) {
  const pathname = usePathname();
  const navigation = role === "super_admin"
    ? [...links, { href: "/admin/admins", label: "Add admins", icon: UserCog, exact: false }]
    : links;

  return (
    <div className="min-h-screen bg-[#f4f2ed] lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-40 flex h-auto flex-col border-b border-sand bg-navy text-white lg:h-screen lg:border-r lg:border-b-0">
        <div className="border-b border-white/10 px-6 py-6"><Logo brandName={brandName} light /></div>
        <nav aria-label="Admin navigation" className="flex flex-wrap gap-2 p-4 lg:flex-col lg:gap-1">
          {navigation.map((link) => {
            const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 px-3 py-3 text-xs font-semibold ${
                  active ? "bg-white/12 text-gold-light" : "text-white/65 hover:bg-white/8 hover:text-white"
                }`}
              >
                <link.icon className="size-4" /> {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto hidden border-t border-white/10 p-5 lg:block">
          <Link href="/" target="_blank" className="flex items-center gap-2 text-xs text-white/60 hover:text-white"><ExternalLink className="size-3.5" /> View live website</Link>
          <p className="mt-5 truncate text-[0.65rem] text-white/40" title={userEmail}>{userEmail}</p>
          <form action={logout} className="mt-3">
            <button type="submit" className="flex items-center gap-2 text-xs text-white/60 hover:text-white"><LogOut className="size-3.5" /> Sign out</button>
          </form>
        </div>
        <div className="flex w-full items-center justify-between gap-3 border-t border-white/10 px-4 py-3 lg:hidden">
          <Link href="/" target="_blank" className="flex items-center gap-2 text-[0.68rem] text-white/65"><ExternalLink className="size-3.5" /> View website</Link>
          <form action={logout}><button type="submit" className="flex items-center gap-2 text-[0.68rem] text-white/65"><LogOut className="size-3.5" /> Sign out</button></form>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="border-b border-sand bg-white px-5 py-5 md:px-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[0.58rem] font-bold tracking-[0.16em] text-gold uppercase">{brandName}</p>
              <p className="mt-1 text-xs text-muted">Website management</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-xs text-muted">{userEmail}</p>
              <p className="mt-1 text-[0.58rem] font-bold tracking-[0.12em] text-gold uppercase">{role === "super_admin" ? "Super admin" : "Administrator"}</p>
            </div>
          </div>
        </header>
        <main className="p-5 md:p-9 lg:p-12">{children}</main>
      </div>
    </div>
  );
}
