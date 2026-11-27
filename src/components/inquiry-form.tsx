"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { submitInquiry, type InquiryFormState } from "@/app/actions/inquiry";

const initialState: InquiryFormState = { status: "idle", message: "" };

export default function InquiryForm({
  propertyId,
  propertyTitle,
}: {
  propertyId?: string;
  propertyTitle?: string;
}) {
  const [state, formAction, pending] = useActionState(submitInquiry, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-5">
      {propertyTitle && (
        <div className="border-l-2 border-gold bg-ivory px-4 py-3">
          <p className="text-[0.6rem] font-bold tracking-[0.14em] text-gold uppercase">Regarding</p>
          <p className="mt-1 text-sm font-semibold text-navy">{propertyTitle}</p>
        </div>
      )}
      {state.status !== "idle" && (
        <div
          role={state.status === "error" ? "alert" : "status"}
          className={`form-alert flex items-start gap-3 ${
            state.status === "error" ? "form-alert-error" : "form-alert-success"
          }`}
        >
          {state.status === "success" && <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
          <span>{state.message}</span>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="inquiry-name" className="label">Your name</label>
          <input id="inquiry-name" name="name" required minLength={2} maxLength={100} autoComplete="name" className="field" placeholder="Full name" aria-invalid={Boolean(state.fieldErrors?.name)} />
          {state.fieldErrors?.name && <p className="field-error">{state.fieldErrors.name}</p>}
        </div>
        <div>
          <label htmlFor="inquiry-email" className="label">Email address</label>
          <input id="inquiry-email" name="email" type="email" required maxLength={254} autoComplete="email" className="field" placeholder="you@example.com" aria-invalid={Boolean(state.fieldErrors?.email)} />
          {state.fieldErrors?.email && <p className="field-error">{state.fieldErrors.email}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="inquiry-phone" className="label">Phone <span className="font-normal normal-case text-muted">(optional)</span></label>
        <input id="inquiry-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className="field" placeholder="Best number to reach you" aria-invalid={Boolean(state.fieldErrors?.phone)} />
        {state.fieldErrors?.phone && <p className="field-error">{state.fieldErrors.phone}</p>}
      </div>
      <div>
        <label htmlFor="inquiry-message" className="label">How can we help?</label>
        <textarea id="inquiry-message" name="message" required minLength={10} maxLength={3000} className="field" placeholder={propertyTitle ? "I’d like to arrange a viewing or learn more about this property." : "Tell us what you’re looking for or ask us a question."} aria-invalid={Boolean(state.fieldErrors?.message)} />
        {state.fieldErrors?.message && <p className="field-error">{state.fieldErrors.message}</p>}
      </div>
      <div className="honeypot" aria-hidden="true">
        <label htmlFor="inquiry-website">Website</label>
        <input id="inquiry-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {propertyId && <input type="hidden" name="property_id" value={propertyId} />}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
        {pending ? "Sending…" : propertyTitle ? "Send inquiry" : "Send message"}
      </button>
      <p className="text-center text-[0.68rem] leading-5 text-muted">
        Your details are used only to respond to your inquiry.
      </p>
    </form>
  );
}
