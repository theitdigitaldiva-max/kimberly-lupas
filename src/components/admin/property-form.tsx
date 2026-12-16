"use client";

import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Film, ImagePlus, LoaderCircle, RotateCcw, Save, Upload, X } from "lucide-react";
import type { PropertyFormState } from "@/app/admin/actions/properties";
import { normalizeNumberText, titleCase, trimNumericInput } from "@/lib/format";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { PROPERTY_STATUSES, type PropertyTypeOption, type PropertyWithImages } from "@/lib/types";

const initialState: PropertyFormState = { status: "idle", message: "" };
const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);

type Action = (state: PropertyFormState, formData: FormData) => Promise<PropertyFormState>;
type DetectedMedia = { mime: string; extension: string };
type MediaFile = { id: string; file: File; detected: DetectedMedia };

function groupForPreview(value: string) {
  const parsed = Number(normalizeNumberText(value));
  return Number.isFinite(parsed) && parsed > 0
    ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(parsed)
    : "";
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function bytesMatch(bytes: Uint8Array, offset: number, expected: number[]) {
  return expected.every((byte, index) => bytes[offset + index] === byte);
}

function asciiMatch(bytes: Uint8Array, offset: number, expected: string) {
  return Array.from(bytes.slice(offset, offset + expected.length)).map((byte) => String.fromCharCode(byte)).join("") === expected;
}

async function detectMedia(file: File, kind: "image" | "video"): Promise<DetectedMedia | null> {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (kind === "image") {
    if (bytesMatch(header, 0, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", extension: "jpg" };
    if (header.length >= 8 && bytesMatch(header, 0, [0x89]) && asciiMatch(header, 1, "PNG") && asciiMatch(header, 4, "\r\n\u001a\n")) {
      return { mime: "image/png", extension: "png" };
    }
    if (header.length >= 12 && asciiMatch(header, 0, "RIFF") && asciiMatch(header, 8, "WEBP")) {
      return { mime: "image/webp", extension: "webp" };
    }
    return null;
  }

  if (header.length >= 12 && asciiMatch(header, 4, "ftyp")) {
    const quickTime = asciiMatch(header, 8, "qt  ");
    return quickTime ? { mime: "video/quicktime", extension: "mov" } : { mime: "video/mp4", extension: "mp4" };
  }
  if (bytesMatch(header, 0, [0x1a, 0x45, 0xdf, 0xa3])) return { mime: "video/webm", extension: "webm" };
  return null;
}

function safeFileName(name: string, extension: string) {
  const base = name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "property";
  return `${base}.${extension}`;
}

export default function PropertyForm({
  property,
  action,
  propertyTypes,
}: {
  property?: PropertyWithImages;
  action: Action;
  propertyTypes: PropertyTypeOption[];
}) {
  const typeOptions = useMemo(() => {
    if (!property) return propertyTypes;
    if (propertyTypes.some((type) => type.value === property.property_type)) return propertyTypes;
    return [
      ...propertyTypes,
      { value: property.property_type, label: property.property_type_label || titleCase(property.property_type) },
    ].sort((a, b) => a.label.localeCompare(b.label));
  }, [property, propertyTypes]);
  const [price, setPrice] = useState(property ? String(property.price) : "");
  const pricePreview = groupForPreview(price);
  const [selectedImages, setSelectedImages] = useState<MediaFile[]>([]);
  const [selectedVideos, setSelectedVideos] = useState<MediaFile[]>([]);
  const [createdPropertyId, setCreatedPropertyId] = useState<string | null>(null);
  const [mediaPending, setMediaPending] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [mediaProgress, setMediaProgress] = useState("");
  const handledState = useRef<PropertyFormState | null>(null);
  const actionWithCreatedId = useCallback(async (previousState: PropertyFormState, formData: FormData) => {
    const result = await action(previousState, formData);
    if (result.status === "success" && result.propertyId && !property) {
      setCreatedPropertyId(result.propertyId);
    }
    return result;
  }, [action, property]);
  const [state, formAction, pending] = useActionState(actionWithCreatedId, initialState);
  const router = useRouter();
  const activePropertyId = property?.id ?? createdPropertyId;
  const error = (field: string) => state.fieldErrors?.[field];
  const busy = pending || mediaPending;

  const uploadMedia = useCallback(async (propertyId: string) => {
    const total = selectedImages.length + selectedVideos.length;
    if (total === 0) {
      router.replace(`/admin/properties/${propertyId}/edit?saved=1`);
      router.refresh();
      return;
    }

    setMediaPending(true);
    setMediaError("");
    setSelectionError("");
    setMediaProgress(`Uploading 0 of ${total}…`);

    try {
      const supabase = createBrowserSupabaseClient();
      const firstImageOrder = Math.max(-1, ...(property?.images.map((image) => image.sort_order) ?? [-1])) + 1;
      const firstVideoOrder = Math.max(-1, ...(property?.videos.map((video) => video.sort_order) ?? [-1])) + 1;
      let completed = 0;

      for (const [index, item] of selectedImages.entries()) {
        const storagePath = `${propertyId}/${item.id}-${safeFileName(item.file.name, item.detected.extension)}`;
        let uploaded = false;
        try {
          const { error: uploadError } = await supabase.storage.from("property-images").upload(storagePath, item.file, {
            contentType: item.detected.mime,
            cacheControl: "3600",
            upsert: true,
          });
          if (uploadError) throw new Error(`Could not upload ${item.file.name}. ${uploadError.message}`);
          uploaded = true;

          const { error: insertError } = await supabase.from("property_images").upsert({
            property_id: propertyId,
            storage_path: storagePath,
            alt_text: item.file.name,
            sort_order: firstImageOrder + index,
            is_cover: false,
          }, { onConflict: "storage_path" });
          if (insertError) throw new Error(`Could not add ${item.file.name} to this property. ${insertError.message}`);
        } catch (mediaFailure) {
          if (uploaded) {
            try {
              await supabase.storage.from("property-images").remove([storagePath]);
            } catch {
              // The retry remains idempotent if cleanup cannot reach Storage.
            }
          }
          throw mediaFailure instanceof Error ? mediaFailure : new Error("The image could not be uploaded. Please try again.");
        }

        completed += 1;
        setMediaProgress(`Uploading ${completed} of ${total}…`);
      }

      for (const [index, item] of selectedVideos.entries()) {
        const storagePath = `${propertyId}/${item.id}-${safeFileName(item.file.name, item.detected.extension)}`;
        let uploaded = false;
        try {
          const { error: uploadError } = await supabase.storage.from("property-videos").upload(storagePath, item.file, {
            contentType: item.detected.mime,
            cacheControl: "3600",
            upsert: true,
          });
          if (uploadError) throw new Error(`Could not upload ${item.file.name}. ${uploadError.message}`);
          uploaded = true;

          const { error: insertError } = await supabase.from("property_videos").upsert({
            property_id: propertyId,
            storage_path: storagePath,
            title: item.file.name,
            mime_type: item.detected.mime,
            sort_order: firstVideoOrder + index,
          }, { onConflict: "storage_path" });
          if (insertError) throw new Error(`Could not add ${item.file.name} to this property. ${insertError.message}`);
        } catch (mediaFailure) {
          if (uploaded) {
            try {
              await supabase.storage.from("property-videos").remove([storagePath]);
            } catch {
              // The retry remains idempotent if cleanup cannot reach Storage.
            }
          }
          throw mediaFailure instanceof Error ? mediaFailure : new Error("The video could not be uploaded. Please try again.");
        }

        completed += 1;
        setMediaProgress(`Uploading ${completed} of ${total}…`);
      }

      router.replace(`/admin/properties/${propertyId}/edit?saved=1`);
      router.refresh();
    } catch (uploadFailure) {
      setMediaError(uploadFailure instanceof Error ? uploadFailure.message : "The media could not be uploaded. Please try again.");
    } finally {
      setMediaPending(false);
    }
  }, [property, router, selectedImages, selectedVideos]);

  useEffect(() => {
    if (state.status !== "success" || !state.propertyId || handledState.current === state) return;
    handledState.current = state;
    void uploadMedia(state.propertyId);
  }, [state, uploadMedia]);

  async function selectFiles(files: FileList | null, kind: "image" | "video") {
    const selected = Array.from(files ?? []);
    if (selected.length === 0) return;

    const allowedTypes = kind === "image" ? IMAGE_TYPES : VIDEO_TYPES;
    const maxSize = kind === "image" ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
    const invalid = selected.find((file) => !allowedTypes.has(file.type) || file.size > maxSize);
    if (invalid) {
      setSelectionError(kind === "image"
        ? `${invalid.name} must be a JPEG, PNG, or WebP image under 4 MB.`
        : `${invalid.name} must be an MP4, WebM, or QuickTime video under 50 MB.`);
      return;
    }

    try {
      const checked = await Promise.all(selected.map(async (file) => {
        const detected = await detectMedia(file, kind);
        if (!detected) {
          throw new Error(kind === "image"
            ? `${file.name} is not a valid JPEG, PNG, or WebP image.`
            : `${file.name} is not a valid MP4, WebM, or QuickTime video.`);
        }
        return { id: crypto.randomUUID(), file, detected };
      }));

      setSelectionError("");
      if (kind === "image") setSelectedImages((current) => [...current, ...checked]);
      else setSelectedVideos((current) => [...current, ...checked]);
    } catch (validationError) {
      setSelectionError(validationError instanceof Error ? validationError.message : "Some files could not be checked. Please choose them again.");
    }
  }

  function removeFile(id: string, kind: "image" | "video") {
    if (kind === "image") setSelectedImages((current) => current.filter((item) => item.id !== id));
    else setSelectedVideos((current) => current.filter((item) => item.id !== id));
  }

  return (
    <form action={formAction} className="space-y-7">
      {activePropertyId && <input type="hidden" name="id" value={activePropertyId} />}
      {state.status === "error" && <div role="alert" className="form-alert form-alert-error">{state.message}</div>}
      {state.status === "success" && mediaPending && <div role="status" className="form-alert form-alert-success">{mediaProgress}</div>}
      {activePropertyId && mediaError && (
        <div role="alert" className="form-alert form-alert-error">
          <p>Your property details were saved, but the media upload did not finish.</p>
          <p className="mt-1">{mediaError}</p>
          <button type="button" onClick={() => void uploadMedia(activePropertyId)} className="btn-outline mt-4 min-h-10 px-4 text-xs">
            <RotateCcw className="size-3.5" /> Retry uploads
          </button>
        </div>
      )}

      <section className="surface-card p-6 md:p-8">
        <div className="border-b border-sand pb-5">
          <h2 className="font-serif text-2xl text-navy">Property details</h2>
          <p className="mt-1 text-xs text-muted">The essentials visitors will see on the listing.</p>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="property-title" className="label">Property title</label>
            <input id="property-title" name="title" required minLength={3} maxLength={160} defaultValue={property?.title} className="field" placeholder="e.g. The Garden Residence" aria-invalid={Boolean(error("title"))} />
            {error("title") && <p className="field-error">{error("title")}</p>}
          </div>
          <div className="md:col-span-2">
            <label htmlFor="property-slug" className="label">URL slug <span className="font-normal normal-case text-muted">(optional)</span></label>
            <input id="property-slug" name="slug" maxLength={90} defaultValue={property?.slug} className="field" placeholder="Auto-generated from the title" aria-invalid={Boolean(error("slug"))} />
            {error("slug") ? <p className="field-error">{error("slug")}</p> : <p className="mt-2 text-xs text-muted">Use lowercase letters, numbers, and hyphens. Changing this changes the public URL.</p>}
          </div>
          <div>
            <label htmlFor="property-location" className="label">Location</label>
            <input id="property-location" name="location" required maxLength={160} defaultValue={property?.location} className="field" placeholder="City or neighborhood" aria-invalid={Boolean(error("location"))} />
            {error("location") && <p className="field-error">{error("location")}</p>}
          </div>
          <div>
            <label htmlFor="property-address" className="label">Full address</label>
            <input id="property-address" name="address" required maxLength={255} defaultValue={property?.address} className="field" placeholder="Street, barangay, city" aria-invalid={Boolean(error("address"))} />
            {error("address") && <p className="field-error">{error("address")}</p>}
          </div>
          <div>
            <label htmlFor="property-type" className="label">Property type</label>
            <select id="property-type" name="property_type" required defaultValue={property?.property_type ?? typeOptions[0]?.value ?? ""} className="field">
              {typeOptions.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
            {error("property_type") && <p className="field-error">{error("property_type")}</p>}
          </div>
          <div>
            <label htmlFor="property-status" className="label">Status</label>
            <select id="property-status" name="status" required defaultValue={property?.status ?? "for-sale"} className="field">
              {PROPERTY_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
            {error("status") && <p className="field-error">{error("status")}</p>}
          </div>
          <div>
            <label htmlFor="property-price" className="label">Price</label>
            <input id="property-price" name="price" required inputMode="decimal" value={price} onChange={(event) => setPrice(trimNumericInput(event.target.value))} onBlur={() => setPrice((current) => normalizeNumberText(current))} onPaste={(event) => { const pasted = normalizeNumberText(event.clipboardData.getData("text")); if (pasted) { event.preventDefault(); setPrice(pasted); } }} className="field" placeholder="25000000" aria-invalid={Boolean(error("price"))} />
            {error("price") && <p className="field-error">{error("price")}</p>}
            {!error("price") && (
              <p className="mt-1 text-xs text-muted">
                {pricePreview
                  ? `Shows as ${pricePreview} — commas and decimals are handled for you.`
                  : "Type or paste the amount any way you like; the site adds the formatting."}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="property-currency" className="label">Currency code</label>
            <input id="property-currency" name="currency" required maxLength={3} defaultValue={property?.currency ?? "PHP"} className="field uppercase" placeholder="PHP" aria-invalid={Boolean(error("currency"))} />
            {error("currency") && <p className="field-error">{error("currency")}</p>}
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <div className="border-b border-sand pb-5">
          <h2 className="font-serif text-2xl text-navy">Size & features</h2>
          <p className="mt-1 text-xs text-muted">Leave a field blank when it doesn’t apply.</p>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: "bedrooms", label: "Bedrooms", step: "1" },
            { key: "bathrooms", label: "Bathrooms", step: "0.5" },
            { key: "floor_area", label: "Floor area (m²)", step: "0.01" },
            { key: "lot_area", label: "Lot area (m²)", step: "0.01" },
          ].map((field) => (
            <div key={field.key}>
              <label htmlFor={`property-${field.key}`} className="label">{field.label}</label>
              <input id={`property-${field.key}`} name={field.key} type="number" min="0" step={field.step} defaultValue={property?.[field.key as "bedrooms"] ?? ""} className="field" aria-invalid={Boolean(error(field.key))} />
              {error(field.key) && <p className="field-error">{error(field.key)}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6">
          <label htmlFor="property-description" className="label">Description</label>
          <textarea id="property-description" name="description" required minLength={20} maxLength={10000} defaultValue={property?.description} className="field min-h-[12rem]" placeholder="Describe the home, setting, and what makes it distinctive." aria-invalid={Boolean(error("description"))} />
          {error("description") && <p className="field-error">{error("description")}</p>}
        </div>
        <div className="mt-6">
          <label htmlFor="property-amenities" className="label">Features & amenities</label>
          <textarea id="property-amenities" name="amenities" defaultValue={property?.amenities.join("\n")} className="field min-h-[8rem]" placeholder={"Private garden\nCovered parking\n24-hour security"} />
          <p className="mt-2 text-xs text-muted">Add one feature per line.</p>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <div className="border-b border-sand pb-5">
          <h2 className="font-serif text-2xl text-navy">Upload images & videos</h2>
          <p className="mt-1 text-xs leading-6 text-muted">Choose the media before saving this property. Files upload immediately after the details are saved, and you can select the cover image afterward.</p>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="border border-sand p-5">
            <div className="flex items-center gap-3"><ImagePlus className="size-5 text-gold" /><h3 className="text-sm font-semibold text-navy">Property images</h3></div>
            <p className="mt-2 text-xs text-muted">JPEG, PNG, or WebP. Maximum 4 MB each. These photos also feed the homepage rotation, so use at least 1600 px wide.</p>
            <label className="btn-outline mt-5 w-full cursor-pointer justify-center">
              <Upload className="size-4" /> Choose images
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => { void selectFiles(event.currentTarget.files, "image"); event.currentTarget.value = ""; }} />
            </label>
            {selectedImages.length > 0 && (
              <ul className="mt-4 space-y-2">
                {selectedImages.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 border-b border-sand pb-2 text-xs text-navy">
                    <span className="min-w-0"><span className="block truncate font-semibold">{item.file.name}</span><span className="text-muted">{formatBytes(item.file.size)}</span></span>
                    <button type="button" onClick={() => removeFile(item.id, "image")} aria-label={`Remove ${item.file.name}`} className="text-muted hover:text-[#a23d32]"><X className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border border-sand p-5">
            <div className="flex items-center gap-3"><Film className="size-5 text-gold" /><h3 className="text-sm font-semibold text-navy">Property videos</h3></div>
            <p className="mt-2 text-xs text-muted">MP4, WebM, or QuickTime. Maximum 50 MB each.</p>
            <label className="btn-outline mt-5 w-full cursor-pointer justify-center">
              <Upload className="size-4" /> Choose videos
              <input type="file" accept="video/mp4,video/webm,video/quicktime" multiple className="sr-only" onChange={(event) => { void selectFiles(event.currentTarget.files, "video"); event.currentTarget.value = ""; }} />
            </label>
            {selectedVideos.length > 0 && (
              <ul className="mt-4 space-y-2">
                {selectedVideos.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 border-b border-sand pb-2 text-xs text-navy">
                    <span className="min-w-0"><span className="block truncate font-semibold">{item.file.name}</span><span className="text-muted">{formatBytes(item.file.size)}</span></span>
                    <button type="button" onClick={() => removeFile(item.id, "video")} aria-label={`Remove ${item.file.name}`} className="text-muted hover:text-[#a23d32]"><X className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {selectionError && <p role="alert" className="mt-4 text-sm text-[#a23d32]">{selectionError}</p>}
        {property && (property.images.length > 0 || property.videos.length > 0) && (
          <p className="mt-5 text-xs text-muted">Existing media stays attached to this property. New selections above will be added when you save.</p>
        )}
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Visibility</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 border border-sand p-4 hover:border-gold">
            <input type="checkbox" name="featured" defaultChecked={property?.featured} className="mt-1 size-4 accent-[#b48b46]" />
            <span><span className="block text-sm font-semibold text-navy">Featured property</span><span className="mt-1 block text-xs leading-5 text-muted">Highlight this listing in the featured collection.</span></span>
          </label>
          <label className={`flex items-start gap-3 border border-sand p-4 ${property?.archived_at ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-gold"}`}>
            <input type="checkbox" name="published" defaultChecked={property?.published && !property?.archived_at} disabled={Boolean(property?.archived_at)} className="mt-1 size-4 accent-[#b48b46]" />
            <span>
              <span className="block text-sm font-semibold text-navy">Published</span>
              <span className="mt-1 block text-xs leading-5 text-muted">
                {property?.archived_at ? "Archived listings stay hidden until they are restored." : "Make this property visible on the public website."}
              </span>
            </span>
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
          {mediaPending ? mediaProgress : pending ? "Saving…" : property ? "Save changes" : "Create property"}
        </button>
        <a href="/admin/properties" className="btn-outline">Cancel</a>
      </div>
    </form>
  );
}
