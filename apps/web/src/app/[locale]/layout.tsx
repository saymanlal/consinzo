import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { AppProviders } from "@/components/providers";
import { AppShell } from "@/components/app-shell";
import {
  DEFAULT_LOCALE,
  LOCALE_CODES,
  getLocaleDefinition,
  isLocale,
} from "@/i18n/config";
import { getClientMessages, getI18n } from "@/i18n/server";
import { SITE, buildSiteJsonLd, getSiteUrl } from "@/lib/site";
import "../globals.css";

type LayoutParams = { params: Promise<{ locale: string }> };

/**
 * English is prerendered at build time. Every other language is rendered the first time it
 * is requested and then served from the static cache, so adding a language does not
 * multiply the build.
 */
export function generateStaticParams() {
  return [{ locale: DEFAULT_LOCALE }];
}

// Explicit icon links expose 48x48, 96x96, 192x192, SVG, ICO, and Apple touch icons cleanly
// for Google Search's favicon crawler alongside Next.js file conventions.
export async function generateMetadata({ params }: LayoutParams): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const { t, locale } = await getI18n(rawLocale);
  const title = t("meta.site.title");
  const description = t("meta.site.description");
  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: title,
      template: `%s | ${SITE.brandUpper}`,
    },
    description,
    applicationName: SITE.name,
    keywords: [...SITE.keywords],
    authors: [{ name: SITE.name }],
    creator: SITE.name,
    publisher: SITE.name,
    category: "technology",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-48.png", sizes: "48x48", type: "image/png" },
        { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      shortcut: ["/favicon.ico"],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title,
      description,
      locale: getLocaleDefinition(locale).og,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image.png"],
    },
    appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
    formatDetection: { telephone: false },
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
      : {}),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: SITE.themeColor },
  ],
};

// The marketing home page (in any language) keeps its own fixed theme.
const HOME_PATH_PATTERN = `^/(?:${LOCALE_CODES.join("|")})?/?$`;
const THEME_INIT_SCRIPT = `(function(){try{if(new RegExp(${JSON.stringify(HOME_PATH_PATTERN)}).test(location.pathname))return;var p=localStorage.getItem("consinzo-theme");var d=p==="dark"||(p!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=d?"dark":"light";document.documentElement.dataset.theme=r;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export default async function RootLayout({
  children,
  params,
}: LayoutParams & { children: React.ReactNode }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const definition = getLocaleDefinition(locale);
  const { messages, fallback } = await getClientMessages(locale);
  // Static, server-built object: escape "<" so it can never close the script tag.
  const jsonLd = JSON.stringify(buildSiteJsonLd()).replace(/</g, "\\u003c");
  return (
    <html lang={definition.tag} dir={definition.dir} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        <AppProviders locale={locale} messages={messages} fallback={fallback}>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
