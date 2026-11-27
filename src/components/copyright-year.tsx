"use client";

import { useEffect, useRef } from "react";

export default function CopyrightYear() {
  const year = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (year.current) year.current.textContent = String(new Date().getFullYear());
  }, []);

  return <span ref={year} />;
}
