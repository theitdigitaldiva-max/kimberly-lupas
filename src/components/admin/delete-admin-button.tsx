"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deleteAdmin } from "@/app/admin/actions/admins";

export default function DeleteAdminButton({ userId, email }: { userId: string; email: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleDelete() {
    if (!window.confirm(`Remove administrator access for ${email}? They will no longer be able to sign in.`)) return;
    setError("");
    startTransition(async () => {
      const result = await deleteAdmin(userId);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      <button type="button" onClick={handleDelete} disabled={pending} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a23d32] hover:text-red-800 disabled:opacity-50">
        {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Remove
      </button>
      {error && <p role="alert" className="mt-2 max-w-48 text-xs text-[#a23d32]">{error}</p>}
    </div>
  );
}
