"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Archive, Check, ImagePlus, LoaderCircle, RotateCcw, Save, Star, Upload, Video } from "lucide-react";
import {
  archivePropertyImage,
  archivePropertyVideo,
  restorePropertyImage,
  restorePropertyVideo,
  setPropertyCover,
  updatePropertyImage,
  uploadPropertyImage,
  type ImageFormState,
} from "@/app/admin/actions/images";
import type { PropertyImageWithUrl, PropertyVideoWithUrl } from "@/lib/types";
import { formatDate } from "@/lib/format";

const initialUploadState: ImageFormState = { status: "idle", message: "" };
type ImageActionResult = (formData: FormData) => Promise<{ error?: string; success?: boolean }>;

export default function ImageManager({
  propertyId,
  images,
  videos,
}: {
  propertyId: string;
  images: PropertyImageWithUrl[];
  videos: PropertyVideoWithUrl[];
}) {
  const [uploadState, uploadAction, uploadPending] = useActionState(uploadPropertyImage, initialUploadState);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const fileInput = useRef<HTMLInputElement>(null);
  const activeImages = images.filter((image) => !image.archived_at);
  const archivedImages = images.filter((image) => image.archived_at);
  const activeVideos = videos.filter((video) => !video.archived_at);
  const archivedVideos = videos.filter((video) => video.archived_at);

  useEffect(() => {
    if (uploadState.status === "success" && fileInput.current) {
      fileInput.current.value = "";
    }
  }, [uploadState.status]);

  function formAction(action: ImageActionResult, successMessage = "Changes saved.") {
    return (formData: FormData) => {
      startTransition(async () => {
        setFeedback({});
        const result = await action(formData);
        setFeedback(result.error ? { error: result.error } : { success: successMessage });
      });
    };
  }

  function archiveImage(formData: FormData) {
    if (!window.confirm("Archive this image? It will be hidden from the website and kept below so you can restore it later.")) return;
    formAction(archivePropertyImage, "Image archived.")(formData);
  }

  function archiveVideo(formData: FormData) {
    if (!window.confirm("Archive this video? It will be hidden from the website and kept below so you can restore it later.")) return;
    formAction(archivePropertyVideo, "Video archived.")(formData);
  }

  const message = feedback.error ?? feedback.success ?? uploadState.message;

  return (
    <div className="mt-9 space-y-7">
      <section className="surface-card p-6 md:p-8">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center bg-ivory text-gold"><ImagePlus className="size-5" /></span>
          <div>
            <h2 className="font-serif text-2xl text-navy">Upload property images</h2>
            <p className="mt-1 text-xs leading-6 text-muted">JPEG, PNG, or WebP. Maximum 4 MB per image. These photos also feed the homepage rotation, so use at least 1600 px wide. The first usable image is shown until you choose a cover. You can also upload images and videos directly from the property form.</p>
          </div>
        </div>
        <form action={uploadAction} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input type="hidden" name="propertyId" value={propertyId} />
          <input
            ref={fileInput}
            type="file"
            name="image"
            accept="image/jpeg,image/png,image/webp"
            required
            aria-label="Choose property image"
            className="field file:mr-4 file:border-0 file:bg-ivory file:px-4 file:py-2 file:text-xs file:font-semibold file:text-navy"
          />
          <button type="submit" disabled={uploadPending || pending} className="btn-primary shrink-0">
            {uploadPending ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />}
            {uploadPending ? "Uploading…" : "Upload image"}
          </button>
        </form>
        {message && (
          <p role={feedback.error || uploadState.status === "error" ? "alert" : "status"} className={`mt-4 text-sm ${feedback.error || uploadState.status === "error" ? "text-[#a23d32]" : "text-[#286044]"}`}>
            {message}
          </p>
        )}
      </section>

      {activeImages.length === 0 ? (
        <section className="surface-card px-6 py-16 text-center">
          <ImagePlus className="mx-auto size-10 stroke-1 text-gold" />
          <h2 className="mt-5 font-serif text-3xl text-navy">No active images.</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">Upload clear photos of the exterior, interiors, and distinctive features to bring this listing to life.</p>
        </section>
      ) : (
        <div className="space-y-5">
          {activeImages.map((image, index) => (
            <section key={image.id} className="surface-card grid gap-6 p-5 md:grid-cols-[13rem_minmax(0,1fr)] md:p-6">
              <div className="relative aspect-[4/3] overflow-hidden bg-ivory">
                {image.url ? (
                  <Image src={image.url} alt={image.alt_text || `Property image ${index + 1}`} fill unoptimized sizes="208px" className="object-cover" />
                ) : (
                  <div className="grid h-full place-items-center p-4 text-center text-xs text-muted">Preview unavailable. You can still update or archive this image.</div>
                )}
                {image.is_cover && <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-navy px-3 py-1.5 text-[0.6rem] font-bold tracking-wider text-white uppercase"><Star className="size-3 fill-gold-light text-gold-light" /> Cover</span>}
              </div>
              <div>
                <form action={formAction(updatePropertyImage, "Image updated.")} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
                  <input type="hidden" name="propertyId" value={propertyId} />
                  <input type="hidden" name="imageId" value={image.id} />
                  <div className="sm:col-span-2">
                    <label htmlFor={`alt-${image.id}`} className="label">Alt text</label>
                    <input id={`alt-${image.id}`} name="altText" maxLength={300} defaultValue={image.alt_text} className="field" placeholder="Describe the image for visitors using screen readers" />
                  </div>
                  <div>
                    <label htmlFor={`order-${image.id}`} className="label">Display order</label>
                    <input id={`order-${image.id}`} name="sortOrder" type="number" min="0" max="100000" step="1" required defaultValue={image.sort_order} className="field" />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" disabled={pending || uploadPending} className="btn-outline w-full !px-4">
                      {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} Save
                    </button>
                  </div>
                </form>
                <div className="mt-5 flex flex-wrap gap-3 border-t border-sand pt-5">
                  {!image.is_cover && (
                    <form action={formAction(setPropertyCover, "Cover image updated.")}>
                      <input type="hidden" name="propertyId" value={propertyId} />
                      <input type="hidden" name="imageId" value={image.id} />
                      <button type="submit" disabled={pending || uploadPending} className="inline-flex items-center gap-2 text-xs font-bold text-navy uppercase hover:text-gold disabled:opacity-50"><Star className="size-4 text-gold" /> Set as cover</button>
                    </form>
                  )}
                  {image.is_cover && <span className="inline-flex items-center gap-2 text-xs font-bold text-[#286044] uppercase"><Check className="size-4" /> Cover image</span>}
                  <form action={archiveImage}>
                    <input type="hidden" name="propertyId" value={propertyId} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <button type="submit" disabled={pending || uploadPending} className="inline-flex items-center gap-2 text-xs font-bold text-[#a23d32] uppercase hover:text-red-800 disabled:opacity-50"><Archive className="size-4" /> Archive</button>
                  </form>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {(activeVideos.length > 0 || archivedVideos.length > 0) && (
        <section className="surface-card p-6 md:p-8">
          <div className="flex items-center gap-3">
            <Video className="size-5 text-gold" />
            <h2 className="font-serif text-2xl text-navy">Property videos</h2>
          </div>
          <div className="mt-6 space-y-5">
            {activeVideos.map((video) => (
              <div key={video.id} className="grid gap-4 border border-sand p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div>
                  {video.url ? (
                    <video controls preload="metadata" src={video.url} className="aspect-video w-full bg-navy object-contain" />
                  ) : (
                    <p className="text-xs text-muted">Preview unavailable. You can still archive this video.</p>
                  )}
                  <p className="mt-3 text-sm font-semibold text-navy">{video.title || "Property video"}</p>
                </div>
                <form action={archiveVideo}>
                  <input type="hidden" name="propertyId" value={propertyId} />
                  <input type="hidden" name="videoId" value={video.id} />
                  <button type="submit" disabled={pending || uploadPending} className="inline-flex items-center gap-2 text-xs font-bold text-[#a23d32] uppercase hover:text-red-800 disabled:opacity-50"><Archive className="size-4" /> Archive</button>
                </form>
              </div>
            ))}
          </div>
        </section>
      )}

      {(archivedImages.length > 0 || archivedVideos.length > 0) && (
        <section className="surface-card p-6 md:p-8">
          <div className="flex items-center gap-3">
            <Archive className="size-5 text-gold" />
            <h2 className="font-serif text-2xl text-navy">Archived media</h2>
          </div>
          <p className="mt-2 text-xs text-muted">These files are hidden from the website. Restore them whenever you need them again.</p>
          <div className="mt-6 space-y-4">
            {archivedImages.map((image) => (
              <div key={image.id} className="flex flex-col gap-4 border border-sand p-4 sm:flex-row sm:items-center">
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-ivory sm:w-32">
                  {image.url ? <Image src={image.url} alt={image.alt_text || "Archived property image"} fill unoptimized sizes="128px" className="object-cover" /> : <ImagePlus className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-gold" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-navy">{image.alt_text || "Archived image"}</p>
                  <p className="mt-1 text-xs text-muted">Archived {formatDate(image.archived_at ?? image.created_at)}</p>
                </div>
                <form action={formAction(restorePropertyImage, "Image restored.")}>
                  <input type="hidden" name="propertyId" value={propertyId} />
                  <input type="hidden" name="imageId" value={image.id} />
                  <button type="submit" disabled={pending || uploadPending} className="inline-flex items-center gap-2 text-xs font-bold text-[#286044] uppercase hover:text-navy disabled:opacity-50"><RotateCcw className="size-4" /> Restore</button>
                </form>
              </div>
            ))}
            {archivedVideos.map((video) => (
              <div key={video.id} className="flex flex-col gap-4 border border-sand p-4 sm:flex-row sm:items-center">
                <span className="grid size-12 shrink-0 place-items-center bg-ivory text-gold"><Video className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-navy">{video.title || "Archived video"}</p>
                  <p className="mt-1 text-xs text-muted">Archived {formatDate(video.archived_at ?? video.created_at)}</p>
                </div>
                <form action={formAction(restorePropertyVideo, "Video restored.")}>
                  <input type="hidden" name="propertyId" value={propertyId} />
                  <input type="hidden" name="videoId" value={video.id} />
                  <button type="submit" disabled={pending || uploadPending} className="inline-flex items-center gap-2 text-xs font-bold text-[#286044] uppercase hover:text-navy disabled:opacity-50"><RotateCcw className="size-4" /> Restore</button>
                </form>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
