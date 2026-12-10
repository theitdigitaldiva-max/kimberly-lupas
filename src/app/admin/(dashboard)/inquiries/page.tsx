import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Inbox, Mail, Phone } from "lucide-react";
import InquiryStatusForm from "@/components/admin/inquiry-status-form";
import { getAdminInquiries } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { inquiryNotifyEmail, isInquiryEmailConfigured } from "@/lib/notify";
import { INQUIRY_STATUSES, type InquiryStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Inquiries", robots: { index: false, follow: false } };

const filters: { label: string; value?: InquiryStatus }[] = [
  { label: "All inquiries" },
  ...INQUIRY_STATUSES.map((status) => ({ label: status.label, value: status.value })),
];

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = INQUIRY_STATUSES.some((option) => option.value === params.status)
    ? (params.status as InquiryStatus)
    : undefined;
  const inquiries = await getAdminInquiries(status);
  const emailNotice = isInquiryEmailConfigured()
    ? { className: "border-gold/40 bg-gold/10 text-navy", text: `Every new inquiry is emailed to ${inquiryNotifyEmail()}, and replies go straight to the visitor.` }
    : { className: "border-sand bg-ivory text-muted", text: "Inquiry emails are not set up yet. Add RESEND_API_KEY and RESEND_FROM_EMAIL to the Vercel project to have new inquiries sent to Gmail." };

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <p className="eyebrow">Conversations</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Inquiries.</h1>
        <p className="mt-4 text-sm text-muted">Review messages, contact visitors, and keep each conversation organized.</p>
        <p className={`mt-4 flex items-center gap-2.5 border px-4 py-3 text-xs ${emailNotice.className}`}>
          <Mail className="size-4 shrink-0 text-gold" /> {emailNotice.text}
        </p>
      </div>

      <div className="mt-9 flex flex-wrap gap-2" aria-label="Filter inquiries">
        {filters.map((filter) => {
          const active = filter.value === status;
          return (
            <Link
              key={filter.label}
              href={`/admin/inquiries${filter.value ? `?status=${filter.value}` : ""}`}
              aria-current={active ? "true" : undefined}
              className={`border px-4 py-2.5 text-[0.66rem] font-bold tracking-[0.08em] uppercase ${active ? "border-navy bg-navy text-white" : "border-sand bg-white text-navy hover:border-gold"}`}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      {inquiries.length === 0 ? (
        <div className="surface-card mt-8 px-6 py-20 text-center">
          <Inbox className="mx-auto size-11 stroke-1 text-gold" />
          <h2 className="mt-6 font-serif text-3xl text-navy">{status ? `No ${status} inquiries.` : "No inquiries yet."}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">Messages sent through the contact page or a property listing will appear here.</p>
          {status && <Link href="/admin/inquiries" className="btn-outline mt-7">View all inquiries</Link>}
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {inquiries.map((inquiry) => (
            <article key={inquiry.id} className="surface-card p-6 md:p-8">
              <div className="flex flex-col gap-5 border-b border-sand pb-6 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-3xl text-navy">{inquiry.name}</h2>
                    <span className={`status-pill ${inquiry.status === "new" ? "bg-gold/15 text-gold" : inquiry.status === "contacted" ? "bg-[#e9f0f5] text-[#31546b]" : "bg-ivory text-muted"}`}>{inquiry.status}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted">Received {formatDate(inquiry.created_at)}</p>
                </div>
                <InquiryStatusForm id={inquiry.id} status={inquiry.status} />
              </div>

              <div className="grid gap-7 pt-6 lg:grid-cols-[0.7fr_1.3fr]">
                <div className="space-y-4 text-sm">
                  <a href={`mailto:${inquiry.email}`} className="flex items-center gap-3 text-navy hover:text-gold"><Mail className="size-4 shrink-0 text-gold" /> {inquiry.email}</a>
                  {inquiry.phone && <a href={`tel:${inquiry.phone}`} className="flex items-center gap-3 text-navy hover:text-gold"><Phone className="size-4 shrink-0 text-gold" /> {inquiry.phone}</a>}
                  <div className="border-l-2 border-gold bg-ivory px-4 py-3">
                    <p className="text-[0.6rem] font-bold tracking-[0.12em] text-muted uppercase">Regarding</p>
                    {inquiry.property ? (
                      <Link href={`/admin/properties/${inquiry.property_id}/edit`} className="mt-1.5 flex items-start gap-2 text-sm font-semibold text-navy hover:text-gold">
                        {inquiry.property.title} <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" />
                      </Link>
                    ) : (
                      <p className="mt-1.5 text-sm font-semibold text-navy">General inquiry</p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-[0.6rem] font-bold tracking-[0.12em] text-muted uppercase">Message</p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-navy">{inquiry.message}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
