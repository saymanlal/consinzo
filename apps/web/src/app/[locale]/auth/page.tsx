import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { Container, DarkBand, LogoOrb } from "@/components/marketing/blocks";
import { getI18n } from "@/i18n/server";
import type { Translator } from "@/i18n/translator";
import { getAuthMethodAvailability } from "@/lib/auth-methods";
import { pageMetadata } from "@/lib/site";

/** Localised list of the sign-in methods this deployment offers. */
function signInMethods({ t, list }: Translator): string {
  const m = getAuthMethodAvailability();
  const names = [
    m.wallet ? t("auth.method.wallet") : null,
    m.google ? "Google" : null,
    m.github ? "GitHub" : null,
    m.emailCode ? t("auth.method.emailCode") : null,
    m.phone ? t("auth.method.phoneCode") : null,
    m.password ? t("auth.method.password") : null,
  ].filter((n): n is string => Boolean(n));
  if (names.length <= 1) return names[0] ?? t("auth.method.password");
  return list(names, "disjunction");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const i18n = await getI18n((await params).locale);
  return pageMetadata({
    title: i18n.t("auth.meta.title"),
    description: i18n.t("auth.meta.description", { methods: signInMethods(i18n) }),
    path: "/auth",
    locale: i18n.locale,
  });
}

export default async function AuthPage({ params }: { params: Promise<{ locale: string }> }) {
  const i18n = await getI18n((await params).locale);
  const { t, rich } = i18n;
  const POINTS = [
    t("auth.hero.pointMethods", { methods: signInMethods(i18n) }),
    t("auth.hero.pointWallet"),
    t("auth.hero.pointProfile"),
  ];
  return (
    <DarkBand className="min-h-[calc(100dvh-3.5rem)]">
      <Container className="grid items-start gap-10 py-10 sm:py-16 lg:grid-cols-[1fr_28rem] lg:gap-16">
        <div className="hidden lg:block">
          <LogoOrb className="w-56 opacity-80" />
          <h1 className="mt-10 text-4xl font-semibold tracking-tight text-white">
            {rich("auth.hero.title", {
              accent: (c) => <span className="cz-gradient-text">{c}</span>,
            })}
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-zinc-400">
            {POINTS.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <Suspense
          fallback={<div className="cz-card p-8 text-center text-sm text-zinc-500">{t("common.state.loading")}</div>}
        >
          <AuthPanel />
        </Suspense>
      </Container>
    </DarkBand>
  );
}
