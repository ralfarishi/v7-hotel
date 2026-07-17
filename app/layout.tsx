import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import Providers from "./providers";
import "./globals.css";
import { getSettings } from "@/lib/settings";

/* ============================================================
   Fonts — PRD-specified typography system
   ============================================================ */

/** Display font — hero headlines, landing page section titles */
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

/** Body & UI font — all body copy, dashboard labels, buttons */
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

/** Monospace — booking reference codes, invoice IDs */
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-jetbrains",
  display: "swap",
});

/* ============================================================
   Dynamic Metadata
   ============================================================ */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return {
    title: {
      default: settings.seo_meta_title || "v7 Hotel",
      template: `%s | ${settings.seo_meta_title || "v7 Hotel"}`,
    },
    description: settings.seo_meta_description || "v7 Hotel — A premium boutique hotel experience.",
    keywords: settings.seo_meta_keywords ? settings.seo_meta_keywords.split(",").map(k => k.trim()) : undefined,
    metadataBase: new URL(appUrl),
    openGraph: {
      type: "website",
      siteName: settings.seo_meta_title || "v7 Hotel",
      images: settings.seo_meta_image ? [{ url: settings.seo_meta_image }] : undefined,
    },
    icons: settings.seo_favicon_url ? { icon: settings.seo_favicon_url } : undefined,
  };
}

/* ============================================================
   Root Layout
   ============================================================ */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSettings();

  // Inject CSS color variables dynamically at runtime
  const inlineStyles = `
    :root {
      --color-primary: ${settings.theme_primary_color || "#6B3F26"};
      --color-secondary: ${settings.theme_secondary_color || "#3B2314"};
      --color-accent: ${settings.theme_accent_color || "#A0522D"};
      --color-background: ${settings.theme_background_color || "#F2EDE4"};
      --color-surface: ${settings.theme_surface_color || "#E4DDD2"};
      --color-foreground: ${settings.theme_foreground_color || "#FDFAF5"};
      --color-muted: ${settings.theme_muted_color || "#8A7060"};
      --color-border: ${settings.theme_border_color || "#D4C9BB"};
    }
  `;

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      data-scroll-behavior="smooth"
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: inlineStyles }} />
        {/* Custom Head Scripts (e.g., Google Analytics, Meta Pixels) — admin-controlled, trusted content */}
        {settings.custom_head_scripts && (
          // react-doctor-disable-next-line react-doctor/dangerous-html-sink
          <Script id="custom-head-scripts" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: settings.custom_head_scripts }} />
        )}
      </head>
      <body className="min-h-dvh flex flex-col antialiased">
        <Providers>{children}</Providers>
        {/* Custom Body Scripts (e.g., Live Chat Widgets) — admin-controlled, trusted content */}
        {settings.custom_body_scripts && (
          // react-doctor-disable-next-line react-doctor/dangerous-html-sink
          <Script id="custom-body-scripts" strategy="lazyOnload" dangerouslySetInnerHTML={{ __html: settings.custom_body_scripts }} />
        )}
      </body>
    </html>
  );
}
