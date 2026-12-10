"use client";

import Image from "next/image";
import { useEffect, useActionState, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ImagePlus, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { saveSiteSettings, type SettingsFormState } from "@/app/admin/actions/settings";
import SocialLinks from "@/components/social-links";
import {
  SOCIAL_PLATFORMS,
  SOCIAL_PLATFORM_LABELS,
  type SocialLink,
  type SocialPlatform,
} from "@/lib/social";
import type { SiteSettings } from "@/lib/types";

const initialState: SettingsFormState = { status: "idle", message: "" };

function nextAvailablePlatform(current: SocialLink[]): SocialPlatform {
  return SOCIAL_PLATFORMS.find((platform) => !current.some((link) => link.platform === platform)) ?? SOCIAL_PLATFORMS[0]
}

export default function SettingsForm({
  settings,
  brokerageLogoUrl,
}: {
  settings: SiteSettings;
  brokerageLogoUrl: string;
}) {
  const [dirty, setDirty] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (previousState: SettingsFormState, formData: FormData) => {
      const result = await saveSiteSettings(previousState, formData);
      if (result.status === "success") setDirty(false);
      return result;
    },
    initialState,
  );
  const [badgeEnabled, setBadgeEnabled] = useState(settings.show_brokerage_badge);
  const [links, setLinks] = useState<SocialLink[]>(settings.social_links);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [selectedLogoUrl, setSelectedLogoUrl] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const error = (field: keyof SiteSettings | "brokerage_logo") => state.fieldErrors?.[field];
  const previewLogoUrl = removeLogo ? "" : selectedLogoUrl ?? brokerageLogoUrl;

  useEffect(() => {
    if (!dirty) return;
    const warnOnLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnOnLeave);
    return () => window.removeEventListener("beforeunload", warnOnLeave);
  }, [dirty]);

  function updateLink(index: number, patch: Partial<SocialLink>) {
    setDirty(true);
    setLinks((list) => list.map((link, i) => (i === index ? { ...link, ...patch } : link)));
  }

  function revertChanges() {
    if (!window.confirm("Discard your unsaved edits and return to the saved website content?")) return;
    if (selectedLogoUrl) URL.revokeObjectURL(selectedLogoUrl);
    formRef.current?.reset();
    setLinks(settings.social_links);
    setBadgeEnabled(settings.show_brokerage_badge);
    setRemoveLogo(false);
    setSelectedLogoUrl(null);
    setDirty(false);
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onChange={() => setDirty(true)}
      className="space-y-7 pb-2"
    >
      {state.message && (
        <div role={state.status === "error" ? "alert" : "status"} className={`form-alert ${state.status === "error" ? "form-alert-error" : "form-alert-success"} flex items-center gap-2`}>
          {state.status === "success" && <CheckCircle2 className="size-4 shrink-0" />} {state.message}
        </div>
      )}

      {dirty && (
        <div className="form-alert form-alert-error flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            You have unsaved changes. They are not visible on the website yet.
          </span>
          <button type="submit" disabled={pending} className="btn-primary !min-h-[2.4rem] px-4 text-[0.62rem]">
            <Save className="size-3.5" /> Save changes now
          </button>
        </div>
      )}

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Brand identity</h2>
        <p className="mt-1 text-xs text-muted">Used in the header, footer, administrator portal, and homepage.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="brand_name" className="label">Website name</label>
            <input id="brand_name" name="brand_name" required minLength={2} maxLength={100} defaultValue={settings.brand_name} className="field" aria-invalid={Boolean(error("brand_name"))} />
            {error("brand_name") && <p className="field-error">{error("brand_name")}</p>}
          </div>
          <div>
            <label htmlFor="brand_tagline" className="label">Tagline</label>
            <input id="brand_tagline" name="brand_tagline" required minLength={2} maxLength={200} defaultValue={settings.brand_tagline} className="field" aria-invalid={Boolean(error("brand_tagline"))} />
            {error("brand_tagline") && <p className="field-error">{error("brand_tagline")}</p>}
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Brokerage attribution</h2>
        <p className="mt-1 text-xs text-muted">Shown below the website name in the header. Change this when the brokerage changes.</p>
        <div className="mt-6 space-y-6">
          <label className="flex cursor-pointer items-start gap-3 border border-sand p-4 hover:border-gold">
            <input
              type="checkbox"
              name="show_brokerage_badge"
              defaultChecked={settings.show_brokerage_badge}
              onChange={(event) => setBadgeEnabled(event.target.checked)}
              className="mt-1 size-4 accent-[#b48b46]"
            />
            <span>
              <span className="block text-sm font-semibold text-navy">Show the brokerage badge</span>
              <span className="mt-1 block text-xs text-muted">Use “Powered by” with the brokerage logo or name.</span>
            </span>
          </label>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label htmlFor="brokerage_name" className="label">Brokerage name</label>
              <input
                id="brokerage_name"
                name="brokerage_name"
                maxLength={160}
                disabled={!badgeEnabled}
                defaultValue={settings.brokerage_name}
                className="field disabled:cursor-not-allowed disabled:opacity-60"
                aria-invalid={Boolean(error("brokerage_name"))}
              />
              {error("brokerage_name") && <p className="field-error">{error("brokerage_name")}</p>}
            </div>

            <div>
              <span className="label">Current badge</span>
              <div className="flex min-h-[3.15rem] items-center border border-sand bg-ivory px-4 py-3">
                {previewLogoUrl ? (
                  <Image src={previewLogoUrl} alt={`Powered by ${settings.brokerage_name}`} width={236} height={28} unoptimized className="h-6 w-auto max-w-full object-contain mix-blend-multiply" />
                ) : (
                  <p className="text-[0.62rem] font-bold tracking-[0.12em] text-navy uppercase">
                    Powered by {settings.brokerage_name || "your brokerage"}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="brokerage_logo" className="label">Brokerage logo <span className="font-normal normal-case text-muted">(optional)</span></label>
              <input
                id="brokerage_logo"
                name="brokerage_logo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={!badgeEnabled || removeLogo}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (selectedLogoUrl) URL.revokeObjectURL(selectedLogoUrl);
                  setSelectedLogoUrl(file ? URL.createObjectURL(file) : null);
                  if (file) setRemoveLogo(false);
                }}
                className="field file:mr-4 file:border-0 file:bg-navy file:px-4 file:py-2 file:text-[0.65rem] file:font-bold file:uppercase file:text-white disabled:cursor-not-allowed disabled:opacity-60"
                aria-invalid={Boolean(error("brokerage_logo"))}
              />
              {error("brokerage_logo") && <p className="field-error">{error("brokerage_logo")}</p>}
              <p className="mt-2 flex items-center gap-2 text-xs text-muted"><ImagePlus className="size-3.5" /> PNG, JPEG, or WebP. Maximum 1 MB.</p>
              {selectedLogoUrl && (
                <p className="mt-1 text-xs font-semibold text-[#8b3129]">
                  Logo preview only — it is not uploaded until you press “Save website content”.
                </p>
              )}
            </div>

            <div>
              <label className={`flex items-start gap-3 border border-sand p-4 ${badgeEnabled && !removeLogo ? "cursor-pointer hover:border-gold" : "cursor-not-allowed opacity-60"}`}>
                <input
                  type="checkbox"
                  name="remove_brokerage_logo"
                  disabled={!badgeEnabled}
                  checked={removeLogo}
                  onChange={(event) => {
                    if (event.target.checked && !window.confirm("Remove the uploaded brokerage logo? The brokerage name will be shown as plain text instead. This takes effect only after you press “Save website content”.")) {
                      event.target.checked = false;
                      return;
                    }
                    setRemoveLogo(event.target.checked);
                  }}
                  className="mt-1 size-4 accent-[#b48b46]"
                />
                <span>
                  <span className="block text-sm font-semibold text-navy">Remove the uploaded logo</span>
                  <span className="mt-1 block text-xs text-muted">Use the brokerage name as simple text instead.</span>
                </span>
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Agent profile</h2>
        <p className="mt-1 text-xs text-muted">Shown on the homepage, About page, and contact details.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="agent_name" className="label">Full name</label>
            <input id="agent_name" name="agent_name" required minLength={2} maxLength={100} defaultValue={settings.agent_name} className="field" aria-invalid={Boolean(error("agent_name"))} />
            {error("agent_name") && <p className="field-error">{error("agent_name")}</p>}
          </div>
          <div>
            <label htmlFor="agent_role" className="label">Role</label>
            <input id="agent_role" name="agent_role" required minLength={2} maxLength={100} defaultValue={settings.agent_role} className="field" aria-invalid={Boolean(error("agent_role"))} />
            {error("agent_role") && <p className="field-error">{error("agent_role")}</p>}
          </div>
          <div>
            <label htmlFor="agent_license_no" className="label">Accredited license no.</label>
            <input id="agent_license_no" name="agent_license_no" maxLength={80} defaultValue={settings.agent_license_no} className="field" aria-invalid={Boolean(error("agent_license_no"))} />
            {error("agent_license_no") && <p className="field-error">{error("agent_license_no")}</p>}
          </div>
          <div>
            <label htmlFor="agent_languages" className="label">Languages spoken</label>
            <input id="agent_languages" name="agent_languages" maxLength={200} defaultValue={settings.agent_languages} className="field" aria-invalid={Boolean(error("agent_languages"))} />
            {error("agent_languages") && <p className="field-error">{error("agent_languages")}</p>}
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Homepage introduction</h2>
        <p className="mt-1 text-xs text-muted">The first message visitors see when they arrive.</p>
        <div className="mt-6 space-y-6">
          <div>
            <label htmlFor="hero_eyebrow" className="label">Eyebrow text</label>
            <input id="hero_eyebrow" name="hero_eyebrow" required minLength={2} maxLength={120} defaultValue={settings.hero_eyebrow} className="field" aria-invalid={Boolean(error("hero_eyebrow"))} />
            {error("hero_eyebrow") && <p className="field-error">{error("hero_eyebrow")}</p>}
          </div>
          <div>
            <label htmlFor="hero_title" className="label">Main heading</label>
            <input id="hero_title" name="hero_title" required minLength={3} maxLength={200} defaultValue={settings.hero_title} className="field" aria-invalid={Boolean(error("hero_title"))} />
            {error("hero_title") && <p className="field-error">{error("hero_title")}</p>}
          </div>
          <div>
            <label htmlFor="hero_description" className="label">Introduction</label>
            <textarea id="hero_description" name="hero_description" required minLength={10} maxLength={1000} defaultValue={settings.hero_description} className="field" aria-invalid={Boolean(error("hero_description"))} />
            {error("hero_description") && <p className="field-error">{error("hero_description")}</p>}
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">About page</h2>
        <p className="mt-1 text-xs text-muted">Share the business approach and what visitors can expect.</p>
        <div className="mt-6 space-y-6">
          <div>
            <label htmlFor="about_eyebrow" className="label">Eyebrow text</label>
            <input id="about_eyebrow" name="about_eyebrow" required minLength={2} maxLength={120} defaultValue={settings.about_eyebrow} className="field" aria-invalid={Boolean(error("about_eyebrow"))} />
            {error("about_eyebrow") && <p className="field-error">{error("about_eyebrow")}</p>}
          </div>
          <div>
            <label htmlFor="about_heading" className="label">Main heading</label>
            <input id="about_heading" name="about_heading" required minLength={3} maxLength={200} defaultValue={settings.about_heading} className="field" aria-invalid={Boolean(error("about_heading"))} />
            {error("about_heading") && <p className="field-error">{error("about_heading")}</p>}
          </div>
          <div>
            <label htmlFor="about_text" className="label">About text</label>
            <textarea id="about_text" name="about_text" required minLength={20} maxLength={5000} defaultValue={settings.about_text} className="field !min-h-[12rem]" aria-invalid={Boolean(error("about_text"))} />
            {error("about_text") && <p className="field-error">{error("about_text")}</p>}
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Contact & office</h2>
        <p className="mt-1 text-xs text-muted">The phone number and location also appear under the homepage heading. Leave a field blank to hide it.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="contact_heading" className="label">Contact page heading</label>
            <input id="contact_heading" name="contact_heading" required minLength={3} maxLength={200} defaultValue={settings.contact_heading} className="field" aria-invalid={Boolean(error("contact_heading"))} />
            {error("contact_heading") && <p className="field-error">{error("contact_heading")}</p>}
          </div>
          <div className="md:col-span-2">
            <label htmlFor="contact_text" className="label">Contact introduction</label>
            <textarea id="contact_text" name="contact_text" required minLength={10} maxLength={1000} defaultValue={settings.contact_text} className="field" aria-invalid={Boolean(error("contact_text"))} />
            {error("contact_text") && <p className="field-error">{error("contact_text")}</p>}
          </div>
          <div>
            <label htmlFor="contact_email" className="label">Email address <span className="font-normal normal-case text-muted">(optional)</span></label>
            <input id="contact_email" name="contact_email" type="email" maxLength={320} defaultValue={settings.contact_email} className="field" placeholder="hello@example.com" aria-invalid={Boolean(error("contact_email"))} />
            {error("contact_email") && <p className="field-error">{error("contact_email")}</p>}
          </div>
          <div>
            <label htmlFor="contact_phone" className="label">Phone number <span className="font-normal normal-case text-muted">(optional)</span></label>
            <input id="contact_phone" name="contact_phone" type="tel" maxLength={40} defaultValue={settings.contact_phone} className="field" placeholder="+63 917 123 4567" aria-invalid={Boolean(error("contact_phone"))} />
            {error("contact_phone") && <p className="field-error">{error("contact_phone")}</p>}
          </div>
          <div>
            <label htmlFor="office_address" className="label">Location / office address</label>
            <input id="office_address" name="office_address" maxLength={300} defaultValue={settings.office_address} className="field" placeholder="By appointment" aria-invalid={Boolean(error("office_address"))} />
            {error("office_address") && <p className="field-error">{error("office_address")}</p>}
          </div>
          <div>
            <label htmlFor="office_hours" className="label">Office hours</label>
            <input id="office_hours" name="office_hours" maxLength={200} defaultValue={settings.office_hours} className="field" placeholder="Monday–Saturday, 9:00 AM–6:00 PM" aria-invalid={Boolean(error("office_hours"))} />
            {error("office_hours") && <p className="field-error">{error("office_hours")}</p>}
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Social links</h2>
        <p className="mt-1 text-xs text-muted">
          Each saved link appears as an icon on the homepage and in the footer. Only complete http:// or https:// links are accepted.
        </p>
        <input type="hidden" name="social_links" value={JSON.stringify(links)} />
        <div className="mt-6 space-y-5">
          {links.length === 0 && (
            <p className="border border-dashed border-sand bg-ivory px-4 py-5 text-xs text-muted">
              No social profiles yet. Add Facebook, Instagram, TikTok, or WhatsApp to show their icons under “Find me on”.
            </p>
          )}
          {links.map((link, index) => (
            <div key={index} className="grid items-end gap-3 md:grid-cols-[12rem_1fr_auto]">
              <div>
                <label htmlFor={`social-platform-${index}`} className="label">Platform</label>
                <select
                  id={`social-platform-${index}`}
                  value={link.platform}
                  onChange={(event) => updateLink(index, { platform: event.target.value as SocialLink["platform"] })}
                  className="field"
                >
                  {SOCIAL_PLATFORMS.map((platform) => (
                    <option key={platform} value={platform} disabled={links.some((other, i) => i !== index && other.platform === platform)}>
                      {SOCIAL_PLATFORM_LABELS[platform]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`social-url-${index}`} className="label">Profile link</label>
                <input
                  id={`social-url-${index}`}
                  type="url"
                  value={link.url}
                  maxLength={2048}
                  onChange={(event) => updateLink(index, { url: event.target.value })}
                  className="field"
                  placeholder={`https://${link.platform === "x" ? "x" : link.platform}.com/your-profile`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const label = SOCIAL_PLATFORM_LABELS[link.platform];
                  if (!window.confirm(`Remove the ${label} link? It disappears from the homepage and footer only after you press “Save website content”.`)) return;
                  setDirty(true);
                  setLinks((list) => list.filter((_, i) => i !== index));
                }}
                className="grid h-[3.15rem] w-[3.15rem] place-items-center border border-sand text-muted hover:border-[#e4b7b0] hover:text-[#8b3129]"
                aria-label={`Remove the ${SOCIAL_PLATFORM_LABELS[link.platform]} link`}
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {error("social_links") && <p className="field-error">{error("social_links")}</p>}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => {
              setDirty(true);
              setLinks((list) => [...list, { platform: nextAvailablePlatform(list), url: "" }]);
            }}
            disabled={links.length >= 10}
            className="btn-outline !min-h-[2.75rem] px-5 text-[0.65rem]"
          >
            <Plus className="size-4" /> Add social link
          </button>
          {links.some((link) => link.url.trim()) && (
            <div className="flex items-center gap-3">
              <span className="text-[0.6rem] font-bold tracking-[0.16em] text-muted uppercase">Preview</span>
              <SocialLinks links={links.filter((link) => link.url.trim())} tone="on-light" />
            </div>
          )}
        </div>
      </section>

      <div className="sticky bottom-0 z-30 -mx-2 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-sand bg-background/95 px-2 py-4 backdrop-blur">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
          {pending ? "Saving…" : "Save website content"}
        </button>
        <p className={`flex items-center gap-2 text-xs font-semibold ${dirty ? "text-[#8b3129]" : "text-muted"}`}>
          <span className={`size-2 rounded-full ${dirty ? "bg-[#8b3129]" : "bg-[#2f7a54]"}`} />
          {dirty ? "Unsaved changes — press Save to publish them." : "Everything on this page is saved."}
        </p>
        {dirty && (
          <button type="button" onClick={revertChanges} className="text-xs font-bold tracking-wider text-muted uppercase hover:text-navy">
            Discard changes
          </button>
        )}
        <a href="/" target="_blank" className="ml-auto text-xs font-bold tracking-wider text-navy uppercase hover:text-gold">View public website</a>
      </div>
    </form>
  );
}
