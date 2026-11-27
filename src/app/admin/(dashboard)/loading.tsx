export default function AdminLoading() {
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center">
      <div className="text-center">
        <span className="mx-auto block size-9 animate-spin border-2 border-sand border-t-gold" aria-hidden="true" />
        <p className="mt-4 text-xs font-semibold tracking-wider text-muted uppercase">Loading workspace…</p>
      </div>
    </div>
  );
}
