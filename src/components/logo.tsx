import Link from "next/link";

export default function Logo({
  brandName = "Kimberly Lupas",
  light = false,
}: {
  brandName?: string;
  light?: boolean;
}) {
  const [first, ...rest] = brandName.split(" ");

  return (
    <Link
      href="/"
      aria-label={`${brandName} home`}
      className={`inline-flex items-center gap-3 ${light ? "text-white" : "text-navy"}`}
    >
      <span
        className={`grid size-11 shrink-0 place-items-center border ${
          light ? "border-white/35" : "border-gold/60"
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="size-7 fill-none" stroke="currentColor" strokeWidth="1.2">
          <path d="M5 26V12L16 5l11 7v14H5Z" />
          <path d="M11 26V16h10v10M16 5v8" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[1.65rem] font-semibold tracking-[0.04em]">{first}</span>
        {rest.length > 0 && (
          <span className="mt-1 text-[0.56rem] font-semibold tracking-[0.34em] uppercase">
            {rest.join(" ")}
          </span>
        )}
      </span>
    </Link>
  );
}
