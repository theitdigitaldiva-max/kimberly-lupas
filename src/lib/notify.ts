const RESEND_ENDPOINT = "https://api.resend.com/emails"
const DEFAULT_NOTIFY_EMAIL = "Kimlupas.1886@gmail.com"
const FALLBACK_SITE_URL = "https://kimberly-lupas.vercel.app"

export interface InquiryEmailInput {
  name: string
  email: string
  phone: string
  message: string
  propertyTitle?: string
  propertyUrl?: string
  receivedAt: Date
}

export type InquiryEmailResult = { ok: boolean; reason: string }

function firstOf(value: string | undefined, fallback: string) {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : fallback
}

export function siteUrl() {
  return firstOf(process.env.NEXT_PUBLIC_SITE_URL, FALLBACK_SITE_URL).replace(/\/+$/, "")
}

export function inquiryNotifyEmail() {
  return firstOf(process.env.INQUIRY_NOTIFY_EMAIL, DEFAULT_NOTIFY_EMAIL)
}

export function isInquiryEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim())
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;"
    if (char === "<") return "&lt;"
    if (char === ">") return "&gt;"
    if (char === '"') return "&quot;"
    return "&#39;"
  })
}

function oneLine(value: string, max: number) {
  const collapsed = value.replace(/\s+/g, " ").trim()
  return collapsed.length > max ? `${collapsed.slice(0, max - 1)}…` : collapsed
}

function labelRow(label: string, value: string) {
  return `<tr><td style="padding:10px 14px;font:600 11px/1.5 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8a;white-space:nowrap;border-bottom:1px solid #eee6d8">${label}</td><td style="padding:10px 14px;font:400 14px/1.6 Arial,sans-serif;color:#12233b;border-bottom:1px solid #eee6d8">${escapeHtml(value)}</td></tr>`
}

export function buildInquiryEmail(inquiry: InquiryEmailInput) {
  const adminUrl = `${siteUrl()}/admin/inquiries`
  const when = inquiry.receivedAt.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "full", timeStyle: "short" })
  const subject = `New inquiry from ${oneLine(inquiry.name, 60) || "a visitor"}`

  const rows = [
    labelRow("Name", inquiry.name),
    labelRow("Email", inquiry.email),
    inquiry.phone ? labelRow("Phone", inquiry.phone) : "",
    inquiry.propertyTitle ? labelRow("Property", inquiry.propertyTitle) : "",
    labelRow("Received", `${when} (Philippine Time)`),
  ].filter(Boolean).join("")

  const message = escapeHtml(inquiry.message).replace(/\n/g, "<br />")

  const html = `<!doctype html><html><body style="margin:0;background:#f6f3ec;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#12233b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e6ddcc">
<tr><td style="padding:22px 24px;background:#12233b">
<p style="margin:0;font:700 11px/1.5 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#d9b871">Website inquiry</p>
<p style="margin:6px 0 0;font:400 22px/1.3 Georgia,serif;color:#ffffff">Someone asked about a property</p>
</td></tr>
<tr><td style="padding:20px 24px 4px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}</table>
</td></tr>
<tr><td style="padding:18px 24px 6px">
<p style="margin:0 0 8px;font:600 11px/1.5 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8a">Message</p>
<p style="margin:0;padding:14px 16px;background:#faf7f0;border:1px solid #eee6d8;font:400 14px/1.7 Arial,sans-serif;color:#12233b">${message}</p>
</td></tr>
<tr><td style="padding:20px 24px 26px">
<a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:12px 20px;background:#b8873c;color:#ffffff;font:700 12px/1 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;text-decoration:none">Open the admin inbox</a>
${inquiry.propertyUrl ? `<p style="margin:16px 0 0;font:400 12px/1.6 Arial,sans-serif;color:#8a8a8a">Listing: <a href="${escapeHtml(inquiry.propertyUrl)}" style="color:#b8873c">${escapeHtml(oneLine(inquiry.propertyTitle ?? "View property", 90))}</a></p>` : ""}
</td></tr>
</table></body></html>`

  const lines = [
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    inquiry.phone ? `Phone: ${inquiry.phone}` : "",
    inquiry.propertyTitle ? `Property: ${inquiry.propertyTitle}` : "",
    `Received: ${when} (Philippine Time)`,
    "",
    "Message:",
    inquiry.message,
    "",
    `Admin inbox: ${adminUrl}`,
    inquiry.propertyUrl ? `Listing: ${inquiry.propertyUrl}` : "",
  ].filter(Boolean).join("\n")

  return { subject, html, text: lines }
}

export async function sendInquiryNotification(inquiry: InquiryEmailInput): Promise<InquiryEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.RESEND_FROM_EMAIL?.trim()
  if (!apiKey || !from) return { ok: false, reason: "not-configured" }

  const { subject, html, text } = buildInquiryEmail(inquiry)

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [inquiryNotifyEmail()],
        reply_to: inquiry.email,
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    })

    if (!response.ok) return { ok: false, reason: `resend-${response.status}` }
    return { ok: true, reason: "sent" }
  } catch (error) {
    return { ok: false, reason: error instanceof Error && error.name === "TimeoutError" ? "timeout" : "send-failed" }
  }
}
