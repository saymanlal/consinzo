"use client";

import Link from "@/i18n/link";
import { Container, DarkBand, Eyebrow, LogoOrb } from "@/components/marketing/blocks";
import { useI18n } from "@/i18n/client";

export default function NotFound() {
  const { t, rich } = useI18n();
  return (
    <DarkBand className="min-h-[70vh]">
      <Container className="flex flex-col items-center py-24 text-center">
        <LogoOrb className="w-40 opacity-80" />
        <div className="mt-10">
          <Eyebrow>{t("shell.notFound.eyebrow")}</Eyebrow>
        </div>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          {rich("shell.notFound.title", {
            accent: (children) => <span className="cz-gradient-text">{children}</span>,
          })}
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-base">
          {t("shell.notFound.body")}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="cz-btn cz-btn-primary">
            {t("shell.notFound.backHome")}
          </Link>
          <Link href="/challenges" className="cz-btn cz-btn-ghost">
            {t("shell.notFound.browse")}
          </Link>
        </div>
      </Container>
    </DarkBand>
  );
}
