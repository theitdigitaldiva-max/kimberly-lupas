import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getSiteSettings } from "@/lib/data";
import { resolveBrokerageLogoSrc } from "@/lib/branding";

export default async function SiteShell({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();

  return (
    <>
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-[100] -translate-y-20 bg-navy px-4 py-3 text-sm text-white focus:translate-y-0"
      >
        Skip to content
      </a>
      <SiteHeader
        brandName={settings.brand_name}
        brokerage={{
          show: settings.show_brokerage_badge,
          name: settings.brokerage_name,
          logoSrc: resolveBrokerageLogoSrc(settings.brokerage_logo_path),
        }}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
