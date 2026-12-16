"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { discardUploadedHeroMedia, saveHeroSlides } from "@/app/admin/actions/hero-media";
import { resolveHeroMediaSrc } from "@/lib/branding";
import { detectImageSignature, detectVideoSignature } from "@/lib/image-signature";
import {
  HERO_BUCKET,
  HERO_UPLOAD_PREFIX,
  MAX_HERO_IMAGE_SIZE,
  MAX_HERO_SLIDES,
  MAX_HERO_VIDEO_SIZE,
  clampHeroSeconds,
} from "@/lib/hero-slides";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { HeroSlide, HeroSlideKind } from "@/lib/types";

type DraftSlide = HeroSlide & { previewUrl: string };

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `hero-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function safeFileName(name: string, extension: string) {
  const base = name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "backdrop";
  return `${HERO_UPLOAD_PREFIX}/${makeId()}-${base}.${extension}`;
}

function toDraft(slide: HeroSlide): DraftSlide {
  return { ...slide, previewUrl: resolveHeroMediaSrc(slide.path) };
}

export default function HeroMediaManager({ slides }: { slides: HeroSlide[] }) {
  const router = useRouter();
  const [items, setItems] = useState<DraftSlide[]>(() => slides.map(toDraft));
  const [saved, setSaved] = useState<DraftSlide[]>(() => slides.map(toDraft));
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [progress, setProgress] = useState("");
  const [busy, startTransition] = useTransition();
  const [pendingRemovals, setPendingRemovals] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty = JSON.stringify(items) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warnOnLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnOnLeave);
    return () => window.removeEventListener("beforeunload", warnOnLeave);
  }, [dirty]);

  const uploadFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = MAX_HERO_SLIDES - items.length;
    if (room <= 0) {
      setStatus({ tone: "error", text: `The backdrop holds up to ${MAX_HERO_SLIDES} items. Remove one first.` });
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    const supabase = createBrowserSupabaseClient();
    const accepted: DraftSlide[] = [];
    const queue = Array.from(files).slice(0, room);

    for (let index = 0; index < queue.length; index += 1) {
      const file = queue[index];
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");
      if (!isVideo && !isImage) {
        setStatus({ tone: "error", text: `${file.name} is not an image or video.` });
        continue;
      }
      if (file.size > (isVideo ? MAX_HERO_VIDEO_SIZE : MAX_HERO_IMAGE_SIZE)) {
        setStatus({
          tone: "error",
          text: `${file.name} is too large. Use ${isVideo ? "45 MB" : "8 MB"} or smaller.`,
        });
        continue;
      }

      setProgress(`Preparing ${index + 1} of ${queue.length}…`);
      const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      const signature = isVideo ? detectVideoSignature(header) : detectImageSignature(header);
      if (!signature) {
        setStatus({ tone: "error", text: `${file.name} could not be recognised as a supported file.` });
        continue;
      }

      const path = safeFileName(file.name, signature.extension);
      setProgress(`Uploading ${index + 1} of ${queue.length}…`);
      const { error } = await supabase.storage.from(HERO_BUCKET).upload(path, file, {
        contentType: signature.mime,
        cacheControl: "3600",
        upsert: false,
      });
      if (error) {
        setStatus({ tone: "error", text: `${file.name} could not be uploaded. Check the homepage backdrop storage, then try again.` });
        continue;
      }

      accepted.push({
        id: makeId(),
        kind: (isVideo ? "video" : "image") as HeroSlideKind,
        path,
        alt: "",
        seconds: isVideo ? 12 : 6,
        previewUrl: resolveHeroMediaSrc(path),
      });
    }

    setProgress("");
    if (accepted.length > 0) {
      setItems((current) => [...current, ...accepted].slice(0, MAX_HERO_SLIDES));
      setStatus({ tone: "success", text: `${accepted.length} file${accepted.length === 1 ? "" : "s"} uploaded. Press “Save backdrop” to publish them.` });
    }
    if (fileRef.current) fileRef.current.value = "";
  }, [items.length]);

  function patchItem(id: string, patch: Partial<HeroSlide>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((current) => {
      const next = [...current];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function removeItem(id: string) {
    const item = items.find((candidate) => candidate.id === id);
    if (!item) return;
    const stillSaved = saved.some((candidate) => candidate.path === item.path);
    const message = stillSaved
      ? "Remove this item from the homepage backdrop? The file is deleted and the change goes live once you press “Save backdrop”."
      : "Remove this upload? It was never published, so the file is deleted now.";
    if (!window.confirm(message)) return;

    setItems((current) => current.filter((candidate) => candidate.id !== id));
    setStatus(null);
    if (stillSaved) {
      setPendingRemovals((current) => [...new Set([...current, item.path])]);
      return;
    }
    if (item.path.startsWith(`${HERO_UPLOAD_PREFIX}/`)) {
      startTransition(async () => {
        await discardUploadedHeroMedia([item.path]);
      });
    }
  }

  function discardEdits() {
    if (!window.confirm("Discard your unsaved backdrop edits and return to the published rotation?")) return;
    setItems(saved.map((item) => ({ ...item })));
    setPendingRemovals([]);
    setStatus({ tone: "success", text: "Edits discarded. The live backdrop is unchanged." });
  }

  function saveBackdrop() {
    if (items.length === 0) {
      setStatus({ tone: "error", text: "Add at least one image or video before saving." });
      return;
    }
    const message = pendingRemovals.length > 0
      ? `Publish these ${items.length} backdrop items? ${pendingRemovals.length} removed file(s) will be deleted from storage.`
      : `Publish these ${items.length} backdrop item(s) on the homepage now?`;
    if (!window.confirm(message)) return;

    const payload = items.map(({ id, kind, path, alt, seconds }) => ({
      id,
      kind,
      path,
      alt: alt.trim(),
      seconds: clampHeroSeconds(seconds),
    }));

    startTransition(async () => {
      const result = await saveHeroSlides(payload);
      if (result.error) {
        setStatus({ tone: "error", text: result.error });
        return;
      }
      setSaved(payload.map(toDraft));
      setItems(payload.map(toDraft));
      setPendingRemovals([]);
      setStatus({ tone: "success", text: result.message ?? "Backdrop saved." });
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
            <h2 className="font-serif text-2xl text-navy">Rotating backdrop</h2>
            <p className="mt-1 max-w-2xl text-xs text-muted">
              The homepage cycles through these images and videos behind the heading, oldest duration first. Videos play silently and move on when they finish or when their seconds are up. Use images at least 1600 px wide and 1080p videos — anything smaller is stretched across the screen and looks soft.
            </p>
          </div>
          <p className="text-[0.62rem] font-bold tracking-[0.16em] text-muted uppercase">
            {items.length} / {MAX_HERO_SLIDES} items
          </p>
        </div>

        <div className="mt-6 space-y-4">
          {items.length === 0 && (
            <p className="border border-dashed border-sand bg-ivory px-4 py-6 text-xs text-muted">
              No backdrop items yet. Upload an image or video below, then press “Save backdrop”.
            </p>
          )}

          {items.map((item, index) => (
            <div key={item.id} className="grid gap-4 border border-sand bg-ivory/60 p-4 md:grid-cols-[9.5rem_1fr_auto]">
              <div className="relative aspect-[16/10] overflow-hidden border border-sand bg-navy">
                {item.kind === "video" ? (
                  <video
                    src={item.previewUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 size-full object-cover"
                  />
                ) : (
                  <Image
                    src={item.previewUrl}
                    alt={item.alt || `Backdrop item ${index + 1}`}
                    fill
                    unoptimized
                    sizes="152px"
                    className="absolute inset-0 object-cover"
                  />
                )}
                <span className="absolute left-2 top-2 flex items-center gap-1 bg-navy/85 px-2 py-1 text-[0.55rem] font-bold tracking-[0.14em] text-white uppercase">
                  {item.kind === "video" ? <Film className="size-3" /> : <ImageIcon className="size-3" />}
                  {item.kind}
                </span>
                <span className="absolute bottom-2 left-2 grid size-6 place-items-center bg-navy/85 text-[0.6rem] font-bold text-white">
                  {index + 1}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_7.5rem]">
                <div>
                  <label htmlFor={`hero-alt-${item.id}`} className="label">
                    Description <span className="font-normal normal-case text-muted">(for screen readers)</span>
                  </label>
                  <input
                    id={`hero-alt-${item.id}`}
                    value={item.alt}
                    maxLength={200}
                    onChange={(event) => patchItem(item.id, { alt: event.target.value })}
                    className="field"
                    placeholder={item.kind === "video" ? "Aerial tour of a modern estate" : "Bright living room with city view"}
                  />
                </div>
                <div>
                  <label htmlFor={`hero-seconds-${item.id}`} className="label">
                    Seconds
                  </label>
                  <input
                    id={`hero-seconds-${item.id}`}
                    type="number"
                    min={2}
                    max={20}
                    step={1}
                    value={item.seconds}
                    onChange={(event) => {
                      // Clamping per keystroke rewrote a cleared field to the minimum; save clamps instead.
                      const next = event.target.valueAsNumber;
                      if (Number.isFinite(next)) patchItem(item.id, { seconds: next });
                    }}
                    className="field"
                  />
                  {item.kind === "video" && <p className="mt-1 text-[0.62rem] text-muted">Ends earlier if the clip finishes.</p>}
                </div>
              </div>

              <div className="flex items-start gap-2 md:flex-col">
                <button
                  type="button"
                  onClick={() => moveItem(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${item.kind} ${index + 1} earlier`}
                  className="grid size-10 place-items-center border border-sand text-navy hover:border-gold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(index, 1)}
                  disabled={index === items.length - 1}
                  aria-label={`Move ${item.kind} ${index + 1} later`}
                  className="grid size-10 place-items-center border border-sand text-navy hover:border-gold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.kind} ${index + 1}`}
                  className="grid size-10 place-items-center border border-sand text-muted hover:border-[#e4b7b0] hover:text-[#8b3129]"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy || Boolean(progress) || items.length >= MAX_HERO_SLIDES}
            className="btn-outline !min-h-[2.75rem] px-5 text-[0.65rem]"
          >
            <Plus className="size-4" /> Add images or videos
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"
            className="sr-only"
            aria-label="Upload homepage backdrop files"
            onChange={(event) => {
              void uploadFiles(event.target.files);
            }}
          />
          {progress && (
            <p className="flex items-center gap-2 text-xs font-semibold text-navy">
              <LoaderCircle className="size-4 animate-spin" /> {progress}
            </p>
          )}
          {!progress && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Upload className="size-3.5" /> Images up to 8 MB · videos up to 45 MB · MP4, WebM, MOV, PNG, JPEG, WebP
            </p>
          )}
        </div>
      </section>

      <div className="sticky bottom-0 z-30 -mx-2 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-sand bg-background/95 px-2 py-4 backdrop-blur">
        <button type="button" onClick={saveBackdrop} disabled={busy || !dirty || Boolean(progress)} className="btn-primary">
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
          {busy ? "Saving…" : "Save backdrop"}
        </button>
        <p className={`flex items-center gap-2 text-xs font-semibold ${dirty ? "text-[#8b3129]" : "text-muted"}`}>
          <span className={`size-2 rounded-full ${dirty ? "bg-[#8b3129]" : "bg-[#2f7a54]"}`} />
          {dirty ? "Unsaved changes — press Save to publish them." : "The live backdrop matches this list."}
        </p>
        {dirty && (
          <button type="button" onClick={discardEdits} className="text-xs font-bold tracking-wider text-muted uppercase hover:text-navy">
            Discard changes
          </button>
        )}
        <a href="/" target="_blank" className="ml-auto text-xs font-bold tracking-wider text-navy uppercase hover:text-gold">
          View public website
        </a>
      </div>
    </div>
  );
}
