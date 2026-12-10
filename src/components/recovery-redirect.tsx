"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RecoveryRedirect() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (window.location.pathname === "/" && params.get("type") === "recovery" && params.get("access_token")) {
      router.replace(`/admin/update-password${window.location.hash}`);
    }
  }, [router]);

  return null;
}
