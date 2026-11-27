import Link from "next/link";
import { ArrowLeft, House } from "lucide-react";
import Logo from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="container-wide py-7"><Logo /></header>
      <main className="container-wide flex flex-1 items-center justify-center py-20 text-center">
        <div>
          <House className="mx-auto size-14 stroke-1 text-gold" />
          <p className="eyebrow mt-8 justify-center before:hidden">404 · Page not found</p>
          <h1 className="display-title mt-5 text-[3.4rem] text-navy md:text-[5rem]">This address is a little off the map.</h1>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-muted">The page may have moved, or the property may no longer be published. Explore our current collection instead.</p>
          <Link href="/properties" className="btn-primary mt-8"><ArrowLeft className="size-4" /> View properties</Link>
        </div>
      </main>
    </div>
  );
}
