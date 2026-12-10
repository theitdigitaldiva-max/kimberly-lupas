"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, Check, LoaderCircle, PencilLine, Plus, RotateCcw, X } from "lucide-react";
import {
  createPropertyType,
  renamePropertyType,
  togglePropertyType,
  type PropertyTypeActionResult,
} from "@/app/admin/actions/property-types";
import type { PropertyTypeRecord } from "@/lib/types";

function Message({ result }: { result: PropertyTypeActionResult | null }) {
  if (!result) return null;
  if (result.error) {
    return (
      <p role="alert" className="mt-4 border border-[#e4c1bd] bg-[#fff5f4] px-4 py-3 text-sm text-[#8e2d23]">
        {result.error}
      </p>
    );
  }
  return (
    <p role="status" className="mt-4 inline-flex items-center gap-2 border border-[#bcd8c7] bg-[#f4fbf7] px-4 py-3 text-sm text-[#235b3c]">
      <Check className="size-4" /> {result.message}
    </p>
  );
}

function AddPropertyTypeForm() {
  const router = useRouter();
  const [result, setResult] = useState<PropertyTypeActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setResult(null);
    startTransition(async () => {
      const actionResult = await createPropertyType(formData);
      setResult(actionResult);
      if (!actionResult.error) {
        form.reset();
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="surface-card p-6 md:p-7">
      <div className="flex items-center gap-3">
        <Plus className="size-5 text-gold" />
        <h2 className="font-serif text-2xl text-navy">Add a property type</h2>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        New types appear alphabetically in public search filters and property forms.
      </p>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="grow">
          <label htmlFor="new-property-type" className="label">Property type name</label>
          <input
            id="new-property-type"
            name="label"
            required
            minLength={2}
            maxLength={80}
            disabled={pending}
            className="field"
            placeholder="e.g. Warehouse, Office, Resort House"
          />
        </div>
        <button type="submit" disabled={pending} className="btn-primary h-[3.15rem] whitespace-nowrap">
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add type
        </button>
      </div>
      <Message result={result} />
    </form>
  );
}

function PropertyTypeRow({ type }: { type: PropertyTypeRecord }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [result, setResult] = useState<PropertyTypeActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function submitRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("id", type.id);
    setResult(null);
    startTransition(async () => {
      const actionResult = await renamePropertyType(formData);
      setResult(actionResult);
      if (!actionResult.error) {
        setEditing(false);
        router.refresh();
      }
    });
  }

  function toggleArchive() {
    if (!window.confirm(type.archived_at
      ? `Restore “${type.label}” to the active property types?`
      : `Archive “${type.label}”? It will be removed from new search filters and property forms. Existing listings will remain unchanged.`)) {
      return;
    }
    const formData = new FormData();
    formData.set("id", type.id);
    setResult(null);
    startTransition(async () => {
      const actionResult = await togglePropertyType(formData);
      setResult(actionResult);
      if (!actionResult.error) router.refresh();
    });
  }

  return (
    <div className="border-b border-sand px-5 py-5 last:border-b-0 sm:px-7">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-semibold text-navy">{type.label}</p>
            {type.archived_at && (
              <span className="status-pill bg-ivory text-[#a23d32]">Archived</span>
            )}
          </div>
          <p className="mt-1 break-all font-mono text-xs text-muted">{type.value}</p>
          <p className="mt-2 text-xs text-muted">
            {type.property_count === 1 ? "Used by 1 property" : `Used by ${type.property_count ?? 0} properties`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => { setEditing((value) => !value); setResult(null); }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-gold"
          >
            <PencilLine className="size-3.5" /> {editing ? "Close" : "Rename"}
          </button>
          <button
            type="button"
            onClick={toggleArchive}
            disabled={pending}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-50 ${
              type.archived_at ? "text-[#286044] hover:text-navy" : "text-[#a23d32] hover:text-red-800"
            }`}
          >
            {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : type.archived_at ? <RotateCcw className="size-3.5" /> : <Archive className="size-3.5" />}
            {type.archived_at ? "Restore" : "Archive"}
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={submitRename} className="mt-5 flex flex-col gap-4 border-t border-sand pt-5 sm:flex-row sm:items-end">
          <div className="grow">
            <label htmlFor={`rename-${type.id}`} className="label">New name</label>
            <input
              id={`rename-${type.id}`}
              name="label"
              required
              minLength={2}
              maxLength={80}
              defaultValue={type.label}
              disabled={pending}
              className="field"
            />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={pending} className="btn-primary whitespace-nowrap">
              {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
              Save name
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-outline">
              <X className="size-4" /> Cancel
            </button>
          </div>
        </form>
      )}
      <Message result={result} />
    </div>
  );
}

export default function PropertyTypeManager({ types }: { types: PropertyTypeRecord[] }) {
  const activeTypes = types.filter((type) => !type.archived_at);
  const archivedTypes = types.filter((type) => type.archived_at);

  return (
    <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="surface-card overflow-hidden">
        <div className="border-b border-sand px-5 py-5 sm:px-7">
          <h2 className="font-serif text-2xl text-navy">Property types</h2>
          <p className="mt-1 text-xs text-muted">Ordered alphabetically. Archive unused types instead of deleting them.</p>
        </div>
        {activeTypes.length === 0 && archivedTypes.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted sm:px-7">No property types have been created yet.</p>
        ) : (
          <>
            {activeTypes.map((type) => <PropertyTypeRow key={type.id} type={type} />)}
            {archivedTypes.length > 0 && (
              <div className="bg-ivory">
                <p className="px-5 py-4 text-[0.65rem] font-bold tracking-[0.12em] text-muted uppercase sm:px-7">
                  Archived
                </p>
                {archivedTypes.map((type) => <PropertyTypeRow key={type.id} type={type} />)}
              </div>
            )}
          </>
        )}
      </div>
      <AddPropertyTypeForm />
    </div>
  );
}
