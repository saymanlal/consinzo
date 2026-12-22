import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { pageMetadata } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("settings.meta.title"),
    description: t("settings.meta.description"),
    path: "/settings",
    noIndex: true,
    locale,
  });
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
