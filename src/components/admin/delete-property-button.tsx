"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deleteProperty } from "@/app/admin/actions/properties";

export default function DeletePropertyButton({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleDelete() {
    if (!window.confirm(`Delete “${title}”? This also removes its images and cannot be undone.`)) return;
    setError("");
    startTransition(async () => {
      const result = await deleteProperty(id);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      <button type="button" onClick={handleDelete} disabled={pending} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a23d32] hover:text-red-800 disabled:opacity-50">
        {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Delete
      </button>
      {error && <p role="alert" className="mt-2 max-w-48 text-xs text-[#a23d32]">{error}</p>}
    </div>
  );
}
