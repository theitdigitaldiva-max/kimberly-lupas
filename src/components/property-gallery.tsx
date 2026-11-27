"use client";

import Image from "next/image";
import { Expand } from "lucide-react";
import { useState } from "react";
import type { PropertyImageWithUrl } from "@/lib/types";

export default function PropertyGallery({
  images,
  title,
}: {
  images: PropertyImageWithUrl[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const displayImages = images.filter((image) => image.url);
  const active = displayImages[activeIndex];

  if (!active) {
    return (
      <div className="grid aspect-[16/10] place-items-center bg-ivory text-muted">
        <p className="text-sm">Photography coming soon</p>
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden bg-ivory">
        <Image
          key={active.id}
          src={active.url}
          alt={active.alt_text || `${title} — photo ${activeIndex + 1}`}
          fill
          priority
          unoptimized
          sizes="(max-width: 1024px) 100vw, 75vw"
          className="animate-rise object-cover"
        />
        <span className="absolute right-4 bottom-4 flex items-center gap-2 bg-navy/85 px-3 py-2 text-[0.65rem] font-semibold tracking-wider text-white backdrop-blur">
          <Expand className="size-3.5" /> {activeIndex + 1} / {displayImages.length}
        </span>
      </div>
      {displayImages.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {displayImages.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={`relative aspect-[4/3] overflow-hidden border-2 ${
                index === activeIndex ? "border-gold" : "border-transparent opacity-65 hover:opacity-100"
              }`}
            >
              <Image src={image.url} alt="" fill unoptimized sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
