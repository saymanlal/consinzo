import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getI18n } from "@/i18n/server";
import { pageMetadata } from "@/lib/site";

// The page itself is a client component, so its metadata lives in this layout.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("dashboard.meta.dashboard.title"),
    description: t("dashboard.meta.dashboard.description"),
    path: "/dashboard",
    noIndex: true,
    locale,
  });
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
