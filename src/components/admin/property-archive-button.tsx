"use client";

import { useState, useTransition } from "react";
import { Archive, LoaderCircle, RotateCcw } from "lucide-react";
import { archiveProperty, restoreProperty } from "@/app/admin/actions/properties";

export default function PropertyArchiveButton({
  id,
  title,
  archived,
}: {
  id: string;
  title: string;
  archived: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleArchive() {
    const message = archived
      ? `Restore “${title}” to the active collection?`
      : `Archive “${title}”? It will be hidden from the website and kept in Archived so you can restore it later.`;
    if (!window.confirm(message)) return;
    setError("");
    startTransition(async () => {
      const result = archived ? await restoreProperty(id) : await archiveProperty(id);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleArchive}
        disabled={pending}
        className={`inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-50 ${archived ? "text-[#286044] hover:text-navy" : "text-[#a23d32] hover:text-red-800"}`}
      >
        {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : archived ? <RotateCcw className="size-3.5" /> : <Archive className="size-3.5" />}
        {archived ? "Restore" : "Archive"}
      </button>
      {error && <p role="alert" className="mt-2 max-w-48 text-xs text-[#a23d32]">{error}</p>}
    </div>
  );
}
