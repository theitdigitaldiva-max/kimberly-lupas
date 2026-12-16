"use client";

import { Search } from "lucide-react";
import { useState, type ChangeEvent, type ClipboardEvent, type Dispatch, type SetStateAction } from "react";
import { normalizeNumberText, trimNumericInput } from "@/lib/format";
import { PROPERTY_STATUSES, type PropertyTypeOption } from "@/lib/types";

export type SearchValues = {
  q?: string;
  type?: string;
  status?: string;
  minPrice?: string;
  maxPrice?: string;
  beds?: string;
};

function numericField(set: Dispatch<SetStateAction<string>>) {
  return {
    onChange: (event: ChangeEvent<HTMLInputElement>) => set(trimNumericInput(event.target.value)),
    onBlur: () => set((current) => normalizeNumberText(current)),
    onPaste: (event: ClipboardEvent<HTMLInputElement>) => {
      const pasted = normalizeNumberText(event.clipboardData.getData("text"));
      if (!pasted) return;
      event.preventDefault();
      set(pasted);
    },
  };
}

export default function SearchForm({
  initialValues = {},
  compact = false,
  propertyTypes,
}: {
  initialValues?: SearchValues;
  compact?: boolean;
  propertyTypes: PropertyTypeOption[];
}) {
  const [minPrice, setMinPrice] = useState(normalizeNumberText(initialValues.minPrice ?? ""));
  const [maxPrice, setMaxPrice] = useState(normalizeNumberText(initialValues.maxPrice ?? ""));
  const prefix = compact ? "compact-" : "hero-";

  return (
    <form
      action="/properties"
      aria-label="Search properties"
      className={`grid gap-3 bg-white p-5 sm:grid-cols-2 lg:flex lg:flex-wrap ${compact ? "shadow-[0_12px_35px_rgba(10,10,10,0.08)]" : "shadow-[0_18px_50px_rgba(10,10,10,0.12)]"}`}
    >
      <div className="sm:col-span-2 lg:basis-60 lg:grow">
        <label htmlFor={`${prefix}q`} className="label">Location or property</label>
        <input id={`${prefix}q`} name="q" type="search" defaultValue={initialValues.q} placeholder="City, area, or keyword" className="field" />
      </div>
      <div className="lg:basis-36">
        <label htmlFor={`${prefix}type`} className="label">Property type</label>
        <select id={`${prefix}type`} name="type" defaultValue={initialValues.type} className="field">
          <option value="">All types</option>
          {propertyTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
        </select>
      </div>
      <div className="lg:basis-36">
        <label htmlFor={`${prefix}status`} className="label">Listing status</label>
        <select id={`${prefix}status`} name="status" defaultValue={initialValues.status} className="field">
          <option value="">Sale or rent</option>
          {PROPERTY_STATUSES.filter((status) => ["for-sale", "for-rent"].includes(status.value)).map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
        </select>
      </div>
      <div className="lg:basis-36">
        <label htmlFor={`${prefix}minPrice`} className="label">Min price</label>
        <input id={`${prefix}minPrice`} name="minPrice" type="text" inputMode="decimal" autoComplete="off" value={minPrice} {...numericField(setMinPrice)} placeholder="No minimum" className="field" />
      </div>
      <div className="lg:basis-36">
        <label htmlFor={`${prefix}maxPrice`} className="label">Max price</label>
        <input id={`${prefix}maxPrice`} name="maxPrice" type="text" inputMode="decimal" autoComplete="off" value={maxPrice} {...numericField(setMaxPrice)} placeholder="No maximum" className="field" />
      </div>
      <div className="lg:basis-28">
        <label htmlFor={`${prefix}beds`} className="label">Bedrooms</label>
        <select id={`${prefix}beds`} name="beds" defaultValue={initialValues.beds} className="field">
          <option value="">Any</option>
          {[1, 2, 3, 4, 5].map((beds) => <option key={beds} value={beds}>{beds}{beds === 5 ? "+" : ""}</option>)}
        </select>
      </div>
      <div className="flex items-end sm:col-span-2 lg:basis-32 lg:grow-0">
        <button type="submit" className="btn-primary h-[3.15rem] w-full whitespace-nowrap"><Search className="size-4" /> Search</button>
      </div>
    </form>
  );
}
