import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { getSiteSettings } from "@/lib/data";
import { siteUrl } from "@/lib/notify";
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
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: `${settings.brand_name} | ${settings.brand_tagline}`,
      template: `%s | ${settings.brand_name}`,
    },
    description: `Discover commercial, office, and residential properties with ${settings.agent_name}. Explore distinctive listings and receive personal guidance for your next move.`,
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${manrope.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
