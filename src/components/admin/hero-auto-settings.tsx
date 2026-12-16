"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Images,
  LoaderCircle,
  Pin,
  Save,
  Star,
} from "lucide-react";
import { pinHeroFirstImage, saveHeroAuto } from "@/app/admin/actions/hero-media";
import {
  MAX_HERO_AUTO_LIMIT,
  MAX_HERO_SECONDS,
  MIN_HERO_AUTO_LIMIT,
  MIN_HERO_SECONDS,
} from "@/lib/hero-slides";
import type { HeroSlideWithUrl, ListingHeroPhoto } from "@/lib/types";

export type HeroAutoValues = {
  hero_auto_enabled: boolean;
  hero_auto_seconds: number;
  hero_auto_limit: number;
  hero_auto_first_image_id: string;
};

type Status = { tone: "error" | "success"; text: string } | null;

export default function HeroAutoSettings({
  values,
  photos,
  slides,
}: {
  values: HeroAutoValues;
  photos: ListingHeroPhoto[];
  slides: HeroSlideWithUrl[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<HeroAutoValues>(values);
  const [saved, setSaved] = useState<HeroAutoValues>(values);
  const [status, setStatus] = useState<Status>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const lead = slides[0];
  const inRotation = new Set(slides.map((slide) => slide.id));
  const recent = [...photos].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);

  useEffect(() => {
    if (!dirty) return;
    const warnOnLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnOnLeave);
    return () => window.removeEventListener("beforeunload", warnOnLeave);
  }, [dirty]);

  function patch(patch: Partial<HeroAutoValues>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function save() {
    const message = form.hero_auto_enabled
      ? `Turn the homepage rotation over to your ${slides.length || form.hero_auto_limit} listing photo${slides.length === 1 || form.hero_auto_limit === 1 ? "" : "s"} now?`
      : "Stop the automatic rotation and use your custom backdrop on the homepage now?";
    if (!window.confirm(message)) return;

    startTransition(async () => {
      const result = await saveHeroAuto(form);
      if (result.error) {
        setStatus({ tone: "error", text: result.error });
        return;
      }
      setSaved(form);
      setStatus({ tone: "success", text: result.message ?? "Rotation settings saved." });
      router.refresh();
    });
  }

  function pinFirst(photo: ListingHeroPhoto) {
    if (!window.confirm(`Show the ${photo.property_title} photo first when the homepage loads? Automatic rotation will turn on.`)) return;
    setPinnedId(photo.id);
    startTransition(async () => {
      const result = await pinHeroFirstImage({ imageId: photo.id });
      if (result.error) {
        setPinnedId(null);
        setStatus({ tone: "error", text: result.error });
        return;
      }
      const next = { ...saved, hero_auto_enabled: true, hero_auto_first_image_id: photo.id };
      setSaved(next);
      setForm(next);
      setPinnedId(null);
      setStatus({ tone: "success", text: result.message ?? "Opening photo updated." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {status && (
        <div
          role={status.tone === "error" ? "alert" : "status"}
          className={`form-alert flex items-center gap-2 ${status.tone === "error" ? "form-alert-error" : "form-alert-success"}`}
        >
          {status.tone === "success" ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertTriangle className="size-4 shrink-0" />}
          {status.text}
        </div>
      )}

      <section className="surface-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-navy">Automatic rotation from listings</h2>
            <p className="mt-1 max-w-2xl text-xs leading-6 text-muted">
              Option 1 — every published listing photo rotates behind the homepage heading, newest uploads included, with no
              uploading to do here. Turn it off to play only the custom backdrop below.
            </p>
          </div>
          <p className="flex items-center gap-2 border border-sand bg-ivory px-3 py-2 text-[0.6rem] font-bold tracking-[0.14em] uppercase">
            <Images className="size-3.5 text-gold" />
            {values.hero_auto_enabled ? "In rotation now" : "Custom backdrop"}
          </p>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-[15rem_1fr]">
          <div>
            <p className="label">Photo shown first</p>
            <div className="relative aspect-[16/10] overflow-hidden border border-sand bg-navy">
              {lead ? (
                <Image
                  src={lead.url}
                  alt={lead.alt || "Opening backdrop photo"}
                  fill
                  unoptimized
                  sizes="240px"
                  className="absolute inset-0 object-cover"
                />
              ) : (
                <p className="absolute inset-0 grid place-items-center px-4 text-center text-[0.65rem] text-white/70">
                  No listing photos published yet.
                </p>
              )}
            </div>
            <p className="mt-2 text-[0.68rem] text-muted">
              {lead ? `Visitors see this first, then the rotation continues. ${slides.length} photo${slides.length === 1 ? "" : "s"} queued.` : "Publish a listing with photos to fill the rotation."}
            </p>
          </div>

          <div className="space-y-5">
            <label className="flex cursor-pointer items-start gap-3 border border-sand bg-ivory/60 p-4">
              <input
                type="checkbox"
                checked={form.hero_auto_enabled}
                onChange={(event) => patch({ hero_auto_enabled: event.target.checked })}
                className="mt-0.5 size-4 accent-[#b08d4f]"
              />
              <span>
                <span className="block text-xs font-bold tracking-wider text-navy uppercase">Rotate listing photos automatically</span>
                <span className="mt-1 block text-xs leading-6 text-muted">
                  Visitors who prefer reduced motion still see only the opening photo.
                </span>
              </span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="hero-auto-seconds" className="label">
                  Seconds per photo
                </label>
                <input
                  id="hero-auto-seconds"
                  type="number"
                  min={MIN_HERO_SECONDS}
                  max={MAX_HERO_SECONDS}
                  step={1}
                  value={form.hero_auto_seconds}
                  onChange={(event) => {
                    // Clamping per keystroke rewrote a cleared field to the minimum; save clamps instead.
                    const next = event.target.valueAsNumber;
                    if (Number.isFinite(next)) patch({ hero_auto_seconds: next });
                  }}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="hero-auto-limit" className="label">
                  Photos in rotation
                </label>
                <input
                  id="hero-auto-limit"
                  type="number"
                  min={MIN_HERO_AUTO_LIMIT}
                  max={MAX_HERO_AUTO_LIMIT}
                  step={1}
                  value={form.hero_auto_limit}
                  onChange={(event) => {
                    const next = event.target.valueAsNumber;
                    if (Number.isFinite(next)) patch({ hero_auto_limit: next });
                  }}
                  className="field"
                />
                <p className="mt-1 text-[0.62rem] text-muted">Up to {MAX_HERO_AUTO_LIMIT}. Extra photos wait until you raise the limit.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button type="button" onClick={save} disabled={busy || !dirty} className="btn-primary">
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                {busy ? "Saving…" : "Save rotation"}
              </button>
              <p className={`flex items-center gap-2 text-xs font-semibold ${dirty ? "text-[#8b3129]" : "text-muted"}`}>
                <span className={`size-2 rounded-full ${dirty ? "bg-[#8b3129]" : "bg-[#2f7a54]"}`} />
                {dirty ? "Unsaved changes — press Save rotation to publish them." : "The live rotation matches these settings."}
              </p>
              {dirty && (
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm("Discard your unsaved rotation settings?")) return;
                    setForm(saved);
                    setStatus({ tone: "success", text: "Settings discarded. The live rotation is unchanged." });
                  }}
                  className="text-xs font-bold tracking-wider text-muted uppercase hover:text-navy"
                >
                  Discard changes
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Listing photos</h2>
        <p className="mt-1 text-xs leading-6 text-muted">
          Most recent uploads across your published listings. Press “Show this first” to make one the opening photo — that
          change goes live immediately, exactly like the rotation controls above.
        </p>

        {recent.length === 0 ? (
          <p className="mt-6 border border-dashed border-sand bg-ivory px-4 py-6 text-xs text-muted">
            No listing photos yet. Add photos to a published listing and they appear here automatically.
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-sand">
            {recent.map((photo) => {
              const pinned = photo.id === (form.hero_auto_first_image_id || lead?.id);
              const showing = pinnedId === photo.id;
              return (
                <li key={photo.id} className="flex flex-wrap items-center gap-4 py-4">
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden border border-sand bg-navy">
                    <Image
                      src={photo.url}
                      alt=""
                      fill
                      unoptimized
                      sizes="96px"
                      className="absolute inset-0 object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold tracking-wider text-navy uppercase">{photo.property_title}</p>
                    <p className="mt-1 text-[0.68rem] text-muted">
                      {new Date(photo.created_at).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })}
                      {photo.is_cover ? " · cover photo" : ""}
                    </p>
                  </div>
                  {pinned ? (
                    <p className="flex items-center gap-2 border border-gold/40 bg-ivory px-3 py-2 text-[0.6rem] font-bold tracking-[0.14em] text-navy uppercase">
                      <Star className="size-3.5 text-gold" /> In rotation first
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => pinFirst(photo)}
                      disabled={busy || Boolean(pinnedId)}
                      className="btn-outline !min-h-[2.5rem] px-4 text-[0.6rem]"
                    >
                      {showing ? <LoaderCircle className="size-3.5 animate-spin" /> : <Pin className="size-3.5" />}
                      {showing ? "Setting…" : "Show this first"}
                    </button>
                  )}
                  {!inRotation.has(photo.id) && (
                    <p className="w-full text-[0.62rem] text-muted sm:w-auto">
                      Waiting for a slot — raise “Photos in rotation” to include it.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
