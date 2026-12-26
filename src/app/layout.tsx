import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { getSiteSettings } from "@/lib/data";
import { siteUrl } from "@/lib/notify";
import { brandDescription, brandTitle } from "@/lib/seo";
import "./globals.css";

const display = localFont({
  src: "../../public/fonts/cormorant-garamond-latin.woff2",
  variable: "--font-display",
  weight: "400 700",
  style: "normal",
  display: "swap",
});

const manrope = localFont({
  src: "../../public/fonts/manrope-latin.woff2",
  variable: "--font-manrope",
  weight: "200 800",
  style: "normal",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const description = brandDescription(settings);
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: brandTitle(settings),
      template: `%s | ${settings.brand_name}`,
    },
    description,
    openGraph: {
      type: "website",
      siteName: settings.brand_name,
      locale: "en_PH",
      url: siteUrl(),
      title: brandTitle(settings),
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: brandTitle(settings),
      description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Without this, the smooth scroll-behavior in globals.css also animates
    // Next's scroll-to-top on every route change, so links land mid-page.
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${manrope.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
