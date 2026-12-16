"use client";

import Image from "next/image";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { HeroSlideWithUrl } from "@/lib/types";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeMotionQuery(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function readMotionPreference() {
  return window.matchMedia(MOTION_QUERY).matches;
}

function readMotionPreferenceOnServer() {
  return false;
}

export default function HeroBackdrop({ slides }: { slides: HeroSlideWithUrl[] }) {
  const [active, setActive] = useState(0);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const reduceMotion = useSyncExternalStore(subscribeMotionQuery, readMotionPreference, readMotionPreferenceOnServer);
  const count = slides.length;

  const advance = useCallback(() => {
    setOutgoing(active);
    setActive((index) => (index + 1) % count);
  }, [active, count]);

  useEffect(() => {
    if (count < 2 || reduceMotion) return;
    const seconds = slides[active]?.seconds ?? 6;
    const timer = window.setTimeout(advance, seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [active, advance, count, reduceMotion, slides]);

  if (count === 0) return null;

  const nextIndex = (active + 1) % count;

  return (
    <div aria-hidden className="absolute inset-0 z-0 overflow-hidden bg-navy">
      {slides.map((slide, index) => {
        if (slide.kind === "video") {
          if (index !== active) return null;
          return (
            <video
              key={`${slide.id}-${slide.path}`}
              src={slide.url}
              muted
              autoPlay
              playsInline
              preload="auto"
              onEnded={count > 1 ? advance : undefined}
              className="hero-fade-in absolute inset-0 z-10 size-full object-cover object-center"
            />
          );
        }

        if (index !== active && index !== nextIndex && index !== outgoing) return null;
        // The outgoing slide stays fully opaque underneath so the incoming one
        // dissolves over real picture detail instead of through a dark frame.
        const isActive = index === active;
        return (
          <Image
            key={`${slide.id}-${slide.path}`}
            src={slide.url}
            alt={slide.alt || "Homepage background"}
            fill
            priority={index === 0}
            sizes="100vw"
            unoptimized
            className={`absolute inset-0 object-cover object-center transition-opacity duration-[1100ms] ease-out ${
              isActive ? "z-10 opacity-100" : index === nextIndex ? "z-0 opacity-0" : "z-0 opacity-100"
            }`}
          />
        );
      })}
      <div className="absolute inset-0 z-20 bg-gradient-to-r from-navy/70 via-navy/30 via-35% to-transparent to-72%" />
      <div className="absolute inset-0 z-20 bg-gradient-to-t from-navy/25 via-transparent to-transparent" />
    </div>
  );
}
