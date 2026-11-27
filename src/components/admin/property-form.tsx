"use client";

import { useActionState, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import type { PropertyFormState } from "@/app/admin/actions/properties";
import { formatIntegerInput } from "@/lib/format";
import { PROPERTY_STATUSES, PROPERTY_TYPES, type PropertyWithImages } from "@/lib/types";

const initialState: PropertyFormState = { status: "idle", message: "" };

type Action = (state: PropertyFormState, formData: FormData) => Promise<PropertyFormState>;

export default function PropertyForm({
  property,
  action,
}: {
  property?: PropertyWithImages;
  action: Action;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [price, setPrice] = useState(property ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(property.price) : "");
  const error = (field: string) => state.fieldErrors?.[field];

  return (
    <form action={formAction} className="space-y-7">
      {property && <input type="hidden" name="id" value={property.id} />}
      {state.status === "error" && <div role="alert" className="form-alert form-alert-error">{state.message}</div>}

      <section className="surface-card p-6 md:p-8">
        <div className="border-b border-sand pb-5">
          <h2 className="font-serif text-2xl text-navy">Property details</h2>
          <p className="mt-1 text-xs text-muted">The essentials visitors will see on the listing.</p>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="property-title" className="label">Property title</label>
            <input id="property-title" name="title" required minLength={3} maxLength={160} defaultValue={property?.title} className="field" placeholder="e.g. The Garden Residence" aria-invalid={Boolean(error("title"))} />
            {error("title") && <p className="field-error">{error("title")}</p>}
          </div>
          <div className="md:col-span-2">
            <label htmlFor="property-slug" className="label">URL slug <span className="font-normal normal-case text-muted">(optional)</span></label>
            <input id="property-slug" name="slug" maxLength={90} defaultValue={property?.slug} className="field" placeholder="Auto-generated from the title" aria-invalid={Boolean(error("slug"))} />
            {error("slug") ? <p className="field-error">{error("slug")}</p> : <p className="mt-2 text-xs text-muted">Use lowercase letters, numbers, and hyphens. Changing this changes the public URL.</p>}
          </div>
          <div>
            <label htmlFor="property-location" className="label">Location</label>
            <input id="property-location" name="location" required maxLength={160} defaultValue={property?.location} className="field" placeholder="City or neighborhood" aria-invalid={Boolean(error("location"))} />
            {error("location") && <p className="field-error">{error("location")}</p>}
          </div>
          <div>
            <label htmlFor="property-address" className="label">Full address</label>
            <input id="property-address" name="address" required maxLength={255} defaultValue={property?.address} className="field" placeholder="Street, barangay, city" aria-invalid={Boolean(error("address"))} />
            {error("address") && <p className="field-error">{error("address")}</p>}
          </div>
          <div>
            <label htmlFor="property-type" className="label">Property type</label>
            <select id="property-type" name="property_type" required defaultValue={property?.property_type ?? "house"} className="field">
              {PROPERTY_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
            {error("property_type") && <p className="field-error">{error("property_type")}</p>}
          </div>
          <div>
            <label htmlFor="property-status" className="label">Status</label>
            <select id="property-status" name="status" required defaultValue={property?.status ?? "for-sale"} className="field">
              {PROPERTY_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
            {error("status") && <p className="field-error">{error("status")}</p>}
          </div>
          <div>
            <label htmlFor="property-price" className="label">Price</label>
            <input id="property-price" name="price" required inputMode="numeric" value={price} onChange={(event) => setPrice(formatIntegerInput(event.target.value))} className="field" placeholder="25,000,000" aria-invalid={Boolean(error("price"))} />
            {error("price") && <p className="field-error">{error("price")}</p>}
          </div>
          <div>
            <label htmlFor="property-currency" className="label">Currency code</label>
            <input id="property-currency" name="currency" required maxLength={3} defaultValue={property?.currency ?? "PHP"} className="field uppercase" placeholder="PHP" aria-invalid={Boolean(error("currency"))} />
            {error("currency") && <p className="field-error">{error("currency")}</p>}
          </div>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <div className="border-b border-sand pb-5">
          <h2 className="font-serif text-2xl text-navy">Size & features</h2>
          <p className="mt-1 text-xs text-muted">Leave a field blank when it doesn’t apply.</p>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: "bedrooms", label: "Bedrooms", step: "1" },
            { key: "bathrooms", label: "Bathrooms", step: "0.5" },
            { key: "floor_area", label: "Floor area (m²)", step: "0.01" },
            { key: "lot_area", label: "Lot area (m²)", step: "0.01" },
          ].map((field) => (
            <div key={field.key}>
              <label htmlFor={`property-${field.key}`} className="label">{field.label}</label>
              <input id={`property-${field.key}`} name={field.key} type="number" min="0" step={field.step} defaultValue={property?.[field.key as "bedrooms"] ?? ""} className="field" aria-invalid={Boolean(error(field.key))} />
              {error(field.key) && <p className="field-error">{error(field.key)}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6">
          <label htmlFor="property-description" className="label">Description</label>
          <textarea id="property-description" name="description" required minLength={20} maxLength={10000} defaultValue={property?.description} className="field !min-h-[12rem]" placeholder="Describe the home, setting, and what makes it distinctive." aria-invalid={Boolean(error("description"))} />
          {error("description") && <p className="field-error">{error("description")}</p>}
        </div>
        <div className="mt-6">
          <label htmlFor="property-amenities" className="label">Features & amenities</label>
          <textarea id="property-amenities" name="amenities" defaultValue={property?.amenities.join("\n")} className="field !min-h-[8rem]" placeholder={"Private garden\nCovered parking\n24-hour security"} />
          <p className="mt-2 text-xs text-muted">Add one feature per line.</p>
        </div>
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-serif text-2xl text-navy">Visibility</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 border border-sand p-4 hover:border-gold">
            <input type="checkbox" name="featured" defaultChecked={property?.featured} className="mt-1 size-4 accent-[#b48b46]" />
            <span><span className="block text-sm font-semibold text-navy">Featured property</span><span className="mt-1 block text-xs leading-5 text-muted">Highlight this listing in the featured collection.</span></span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 border border-sand p-4 hover:border-gold">
            <input type="checkbox" name="published" defaultChecked={property?.published} className="mt-1 size-4 accent-[#b48b46]" />
            <span><span className="block text-sm font-semibold text-navy">Published</span><span className="mt-1 block text-xs leading-5 text-muted">Make this property visible on the public website.</span></span>
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
          {pending ? "Saving…" : property ? "Save changes" : "Create property"}
        </button>
        <a href="/admin/properties" className="btn-outline">Cancel</a>
      </div>
    </form>
  );
}
