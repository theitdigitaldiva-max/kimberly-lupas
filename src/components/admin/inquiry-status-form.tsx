"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { updateInquiryStatus } from "@/app/admin/actions/inquiries";
import { INQUIRY_STATUSES, type InquiryStatus } from "@/lib/types";

export default function InquiryStatusForm({ id, status }: { id: string; status: InquiryStatus }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          setMessage("");
          const result = await updateInquiryStatus(formData);
          setMessage(result.error ?? "Status updated.");
        });
      }}
      className="flex flex-wrap items-end gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor={`status-${id}`} className="label">Inquiry status</label>
        <select key={status} id={`status-${id}`} name="status" defaultValue={status} disabled={pending} className="field !min-h-10 !w-auto !py-2 text-xs">
          {INQUIRY_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <button type="submit" disabled={pending} className="btn-outline !min-h-10 !px-4 !py-2 text-[0.65rem]">
        {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
        {pending ? "Saving…" : "Save status"}
      </button>
      {message && <p role="status" className="w-full text-xs text-muted">{message}</p>}
    </form>
  );
}
