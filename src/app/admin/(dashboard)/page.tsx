import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, ImagePlus, Inbox, Mail, PencilLine, Plus } from "lucide-react";
import { getDashboardData, getLatestInquiries } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function AdminDashboardPage() {
  const [totals, inquiries] = await Promise.all([getDashboardData(), getLatestInquiries(5)]);

  return (
    <div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Your website at a glance.</h1>
          <p className="mt-4 text-sm text-muted">Manage your collection and stay on top of every new conversation.</p>
        </div>
        <Link href="/admin/properties/new" className="btn-primary self-start sm:self-auto"><Plus className="size-4" /> Add property</Link>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-3">
        {[
          { label: "Total properties", value: totals.properties, icon: Building2, href: "/admin/properties" },
          { label: "All inquiries", value: totals.inquiries, icon: Inbox, href: "/admin/inquiries" },
          { label: "New inquiries", value: totals.newInquiries, icon: Mail, href: "/admin/inquiries?status=new" },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href} className="surface-card group p-6 hover:border-gold">
            <div className="flex items-start justify-between">
              <span className="grid size-11 place-items-center bg-ivory text-gold"><stat.icon className="size-5" /></span>
              <ArrowRight className="size-4 text-sand transition-transform group-hover:translate-x-1 group-hover:text-gold" />
            </div>
            <p className="mt-7 text-4xl font-semibold tracking-tight text-navy">{stat.value}</p>
            <p className="mt-2 text-[0.65rem] font-bold tracking-[0.12em] text-muted uppercase">{stat.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-10 grid gap-7 xl:grid-cols-[1.45fr_0.75fr]">
        <section className="surface-card">
          <div className="flex items-center justify-between border-b border-sand px-6 py-5">
            <div>
              <h2 className="font-serif text-2xl text-navy">Recent inquiries</h2>
              <p className="mt-1 text-xs text-muted">The latest messages from your website.</p>
            </div>
            <Link href="/admin/inquiries" className="text-[0.65rem] font-bold tracking-wider text-gold uppercase hover:text-navy">View all</Link>
          </div>
          {inquiries.length > 0 ? (
            <div className="divide-y divide-sand">
              {inquiries.map((inquiry) => (
                <Link key={inquiry.id} href={`/admin/inquiries?status=${inquiry.status}`} className="block px-6 py-5 hover:bg-ivory/60">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-navy">{inquiry.name}</p>
                      <p className="mt-1 text-xs text-muted">{inquiry.property?.title ?? "General inquiry"}</p>
                    </div>
                    <span className={`status-pill ${inquiry.status === "new" ? "bg-gold/15 text-gold" : "bg-ivory text-muted"}`}>{inquiry.status}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs leading-6 text-muted">{inquiry.message}</p>
                  <p className="mt-2 text-[0.62rem] text-muted">{formatDate(inquiry.created_at)}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-6 py-16 text-center">
              <Mail className="mx-auto size-9 stroke-1 text-gold" />
              <p className="mt-4 font-serif text-2xl text-navy">No inquiries yet.</p>
              <p className="mt-2 text-sm text-muted">Messages sent through your website will appear here.</p>
            </div>
          )}
        </section>

        <section className="surface-card h-fit p-6">
          <p className="eyebrow">Quick actions</p>
          <h2 className="mt-4 font-serif text-2xl text-navy">Keep things current.</h2>
          <div className="mt-6 space-y-3">
            {[
              { href: "/admin/properties/new", label: "Add a new property", icon: Plus },
              { href: "/admin/properties", label: "Manage property images", icon: ImagePlus },
              { href: "/admin/settings", label: "Edit website content", icon: PencilLine },
              { href: "/admin/inquiries", label: "Review inquiries", icon: Mail },
            ].map((action) => (
              <Link key={action.href} href={action.href} className="flex items-center gap-3 border border-sand px-4 py-3.5 text-xs font-semibold text-navy hover:border-gold hover:bg-ivory">
                <action.icon className="size-4 text-gold" /> {action.label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
