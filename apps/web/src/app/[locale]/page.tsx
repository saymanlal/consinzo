import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "@/i18n/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Code2,
  Cpu,
  FlaskConical,
  GraduationCap,
  Hammer,
  Layers,
  Lock,
  Shield,
  ShieldCheck,
  Swords,
  Terminal,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import {
  Container,
  DarkBand,
  Eyebrow,
  LogoOrb,
  SectionHeading,
} from "@/components/marketing/blocks";
import { ChallengeDeck } from "@/components/marketing/challenge-deck";
import { HeroScene } from "@/components/marketing/hero-scene";
import { CountUp, Reveal } from "@/components/marketing/motion";
import { JsonLd } from "@/components/json-ld";
import { getI18n } from "@/i18n/server";
import type { MessageKey } from "@/i18n/types";
import { ACADEMY_COURSES } from "@/lib/academy";
import { getAuthMethodAvailability } from "@/lib/auth-methods";
import { listPublishedChallenges } from "@/lib/challenges";
import { ECOSYSTEM_OFFICIAL_SITES, ecosystemLogoPath } from "@/lib/ecosystem-links";
import { GUEST_LIMITS } from "@/lib/guest-limits";
import { SITE, getSiteUrl, pageMetadata } from "@/lib/site";

type PageParams = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  const title = t("home.meta.title");
  const base = pageMetadata({
    title,
    description: t("home.meta.description"),
    path: "/",
    locale,
  });
  return {
    ...base,
    title: { absolute: title },
    openGraph: {
      ...base.openGraph,
      title,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: title }],
    },
    twitter: { ...base.twitter, title },
  };
}

const PILLARS: Array<{ icon: typeof Hammer; word: MessageKey; text: MessageKey }> = [
  { icon: Hammer, word: "home.how.write.title", text: "home.how.write.text" },
  { icon: FlaskConical, word: "home.how.run.title", text: "home.how.run.text" },
  { icon: Swords, word: "home.how.break.title", text: "home.how.break.text" },
  { icon: Trophy, word: "home.how.verify.title", text: "home.how.verify.text" },
];

const ARCHITECTURE_SPECS: Array<{
  icon: typeof Terminal;
  title: MessageKey;
  badge: MessageKey;
  text: MessageKey;
}> = [
  {
    icon: Terminal,
    title: "home.specs.execution.title",
    badge: "home.specs.execution.badge",
    text: "home.specs.execution.text",
  },
  {
    icon: Lock,
    title: "home.specs.verification.title",
    badge: "home.specs.verification.badge",
    text: "home.specs.verification.text",
  },
  {
    icon: Award,
    title: "home.specs.profiles.title",
    badge: "home.specs.profiles.badge",
    text: "home.specs.profiles.text",
  },
];

const AUDIENCES: Array<{
  icon: typeof GraduationCap;
  tag: MessageKey;
  title: MessageKey;
  summary: MessageKey;
  points: MessageKey[];
  ctaLabel: MessageKey;
  href: string;
}> = [
  {
    icon: GraduationCap,
    tag: "home.audience.learners.tag",
    title: "home.audience.learners.title",
    summary: "home.audience.learners.summary",
    points: [
      "home.audience.learners.point1",
      "home.audience.learners.point2",
      "home.audience.learners.point3",
    ],
    ctaLabel: "home.audience.learners.cta",
    href: "/academy",
  },
  {
    icon: ShieldCheck,
    tag: "home.audience.security.tag",
    title: "home.audience.security.title",
    summary: "home.audience.security.summary",
    points: [
      "home.audience.security.point1",
      "home.audience.security.point2",
      "home.audience.security.point3",
    ],
    ctaLabel: "home.audience.security.cta",
    href: "/security",
  },
  {
    icon: Building2,
    tag: "home.audience.orgs.tag",
    title: "home.audience.orgs.title",
    summary: "home.audience.orgs.summary",
    points: [
      "home.audience.orgs.point1",
      "home.audience.orgs.point2",
      "home.audience.orgs.point3",
    ],
    ctaLabel: "home.audience.orgs.cta",
    href: "/enterprise",
  },
];

const CUBE_FACES: MessageKey[] = [
  "home.hero.cube.build",
  "home.hero.cube.test",
  "home.hero.cube.break",
  "home.hero.cube.master",
];

export default async function OverviewPage({ params }: PageParams) {
  const { t, rich, list, tag } = await getI18n((await params).locale);
  const challenges = listPublishedChallenges();
  const securityCount = challenges.filter((c) => c.is_security_mission).length;
  const activeExecution = ECOSYSTEM_REGISTRY.filter((e) => e.supportLevel >= 3);

  const modules = [
    {
      href: "/challenges",
      icon: Code2,
      title: t("home.modules.solveDeck.title"),
      meta: t("home.modules.solveDeck.meta", { count: challenges.length }),
      text: t("home.modules.solveDeck.text"),
    },
    {
      href: "/security",
      icon: Shield,
      title: t("home.modules.security.title"),
      meta: t("home.modules.security.meta", { count: securityCount }),
      text: t("home.modules.security.text"),
    },
    {
      href: "/academy",
      icon: GraduationCap,
      title: t("home.modules.academy.title"),
      meta: t("home.modules.academy.meta", { count: ACADEMY_COURSES.length }),
      text: t("home.modules.academy.text"),
    },
    {
      href: "/protocols",
      icon: Layers,
      title: t("home.modules.protocols.title"),
      meta: t("home.modules.protocols.meta"),
      text: t("home.modules.protocols.text"),
    },
    {
      href: "/competitions",
      icon: Trophy,
      title: t("home.modules.competitions.title"),
      meta: t("home.modules.competitions.meta"),
      text: t("home.modules.competitions.text"),
    },
    {
      href: "/ecosystems",
      icon: Cpu,
      title: t("home.modules.ecosystems.title"),
      meta: t("home.modules.ecosystems.meta", { count: ECOSYSTEM_REGISTRY.length }),
      text: t("home.modules.ecosystems.text"),
    },
  ];

  const featuredSlugs = [
    "erc20-token-vault",
    "reentrancy-vault-defense",
    "constant-product-amm",
    "erc4626-tokenized-vault",
    "near-counter-contract",
    "near-signer-predecessor-bypass",
  ];
  const featured = featuredSlugs
    .map((slug) => challenges.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const featuredChallenges = (featured.length >= 6 ? featured : challenges.slice(0, 6)).map((c) => ({
    slug: c.slug,
    title: c.title,
    description: c.description,
    ecosystem: c.ecosystem,
    language: c.language,
    difficulty: c.difficulty,
    points: c.scoring.max_points,
    metaLabel: t("home.featured.cardMeta", { points: c.scoring.max_points, language: c.language }),
    showLabel: t("home.featured.show", { title: c.title }),
  }));

  const auth = getAuthMethodAvailability();
  const signIn = list(
    [
      auth.wallet ? t("home.faq.account.method.wallet") : null,
      auth.google ? "Google" : null,
      auth.github ? "GitHub" : null,
      auth.emailCode ? t("home.faq.account.method.emailCode") : null,
      auth.phone ? t("home.faq.account.method.phone") : null,
      auth.password ? t("home.faq.account.method.password") : null,
    ].filter((n): n is string => Boolean(n)),
    "disjunction"
  );
  const runningNames = list(
    activeExecution.map((e) =>
      t("home.faq.languages.onChain", { language: e.primaryLanguages[0], chain: e.name })
    )
  );
  const guestTiers = list(GUEST_LIMITS.TIERS.map((tier) => t(`common.difficulty.${tier}`)));
  const faqs = [
    {
      q: t("home.faq.what.q"),
      a: t("home.faq.what.a", { challenges: challenges.length, missions: securityCount }),
    },
    {
      q: t("home.faq.languages.q"),
      a: t("home.faq.languages.a", {
        running: runningNames,
        others: ECOSYSTEM_REGISTRY.length - activeExecution.length,
      }),
    },
    {
      q: t("home.faq.account.q"),
      a: t("home.faq.account.a", {
        tiers: guestTiers,
        runs: GUEST_LIMITS.RUNS_PER_HOUR,
        methods: signIn,
      }),
    },
    {
      q: t("home.faq.checked.q"),
      a: t("home.faq.checked.a"),
    },
  ];

  const stats = [
    { label: t("home.stats.challenges"), value: challenges.length },
    { label: t("home.stats.securityMissions"), value: securityCount },
    { label: t("home.stats.blockchains"), value: ECOSYSTEM_REGISTRY.length },
    { label: t("home.stats.freeToStart"), value: 100, suffix: "%" },
  ];

  const strong = (children: ReactNode) => <strong className="text-white">{children}</strong>;

  const ecosystems = ECOSYSTEM_REGISTRY.map((eco) => ({
    id: eco.id,
    name: eco.name,
    src: ecosystemLogoPath(eco.id),
    href: ECOSYSTEM_OFFICIAL_SITES[eco.id],
  }));

  return (
    <DarkBand>
      {/* ── Hero ── */}
      <Container className="grid items-center gap-10 pb-14 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:pb-20 lg:pt-24">
        <div className="min-w-0">
          <Reveal>
            <Eyebrow>{t("home.hero.eyebrow")}</Eyebrow>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {t("home.hero.titleLine1")}
              <br />
              <span className="cz-gradient-text">{t("home.hero.titleLine2")}</span>
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
              {t("home.hero.lead")}
            </p>
          </Reveal>
          <Reveal delay={240}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/workspace/erc20-token-vault" className="cz-btn cz-btn-primary">
                <Zap className="h-4 w-4" />
                {t("home.hero.tryNow")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/challenges" className="cz-btn cz-btn-ghost">
                <Code2 className="h-4 w-4 text-cyan-300" />
                {t("home.hero.browse")}
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal delay={200} className="relative min-w-0">
          <LogoOrb className="cz-hero-orb pointer-events-none absolute" />
          <HeroScene logos={ecosystems.slice(0, 9)} faces={CUBE_FACES.map((key) => t(key))} />
        </Reveal>
      </Container>

      {/* ── Numbers ── */}
      <Container>
        <dl className="grid grid-cols-2 gap-y-8 border-y border-white/10 py-8 lg:grid-cols-4 lg:divide-x lg:divide-white/10">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 70} className="px-2 text-center">
              <dd className="font-mono text-4xl font-semibold text-white sm:text-5xl">
                <CountUp value={s.value} suffix={s.suffix} />
              </dd>
              <dt className="mt-2 text-sm text-zinc-400">{s.label}</dt>
            </Reveal>
          ))}
        </dl>
      </Container>

      {/* ── Ecosystems ── */}
      <nav aria-label={t("home.ecosystems.navLabel")} className="mt-12 py-2">
        <div className="cz-marquee py-3">
          {[0, 1].map((dup) => (
            <ul key={dup} className="cz-marquee-track" aria-hidden={dup === 1}>
              {ecosystems.map((eco) => (
                <li key={`${dup}-${eco.id}`}>
                  <a
                    href={eco.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    tabIndex={dup === 1 ? -1 : undefined}
                    title={t("home.ecosystems.visit", { name: eco.name })}
                    className="cz-eco-chip cz-focus"
                  >
                    <img src={eco.src} alt="" width={28} height={28} loading="lazy" />
                    {eco.name}
                  </a>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </nav>

      {/* ── 1. WHAT WE ARE ── */}
      <Container className="py-20 sm:py-24">
        <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <SectionHeading
              eyebrow={t("home.what.eyebrow")}
              title={t("home.what.title")}
              lead={t("home.what.lead")}
            />
            <ul className="mt-8 space-y-3.5 text-sm text-zinc-300">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{rich("home.what.point.realResults", { strong })}</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  {rich(
                    "home.what.point.multiEcosystem",
                    { strong },
                    { count: ECOSYSTEM_REGISTRY.length }
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{rich("home.what.point.serverVerified", { strong })}</span>
              </li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/challenges" className="cz-btn cz-btn-primary">
                {t("home.what.openSolveDeck")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/knowledge" className="cz-btn cz-btn-ghost">
                <BookOpen className="h-4 w-4 text-cyan-300" />
                {t("home.what.readKnowledge")}
              </Link>
            </div>
          </Reveal>

          <div className="space-y-4">
            {ARCHITECTURE_SPECS.map((spec, i) => (
              <Reveal key={spec.title} delay={i * 90} className="cz-card cz-card-hover p-5 sm:p-6">
                <div className="flex items-start gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-violet-500/25 to-cyan-400/15">
                    <spec.icon className="h-5 w-5 text-cyan-300" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{t(spec.title)}</h3>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                        {t(spec.badge)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{t(spec.text)}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>

      {/* ── 2. HOW IT WORKS ── */}
      <Container className="border-t border-white/10 py-20 sm:py-24">
        <Reveal>
          <SectionHeading
            eyebrow={t("home.how.eyebrow")}
            title={t("home.how.title")}
            lead={t("home.how.lead")}
          />
        </Reveal>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <Reveal as="li" key={p.word} delay={i * 80} className="cz-card cz-card-hover p-6">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-400/20">
                  <p.icon className="h-5 w-5 text-cyan-300" />
                </span>
                <span className="font-mono text-xs text-zinc-500">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-white">{t(p.word)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">{t(p.text)}</p>
            </Reveal>
          ))}
        </ol>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m, i) => (
            <Reveal key={m.href} delay={(i % 3) * 80}>
              <Link href={m.href} className="cz-card cz-card-hover cz-focus group block h-full p-6">
                <div className="flex items-center justify-between">
                  <m.icon className="h-5 w-5 text-violet-300" />
                  <span className="font-mono text-[11px] text-zinc-400">{m.meta}</span>
                </div>
                <h3 className="mt-4 flex items-center gap-2 text-base font-semibold text-white">
                  {m.title}
                  <ArrowRight className="h-4 w-4 -translate-x-1 text-cyan-300 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{m.text}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>

      {/* ── 3. WHO IT IS FOR ── */}
      <Container className="border-t border-white/10 py-20 sm:py-24">
        <Reveal>
          <SectionHeading
            eyebrow={t("home.audience.eyebrow")}
            title={t("home.audience.title")}
            lead={t("home.audience.lead")}
          />
        </Reveal>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {AUDIENCES.map((aud, i) => (
            <Reveal
              key={aud.tag}
              delay={i * 90}
              className="cz-card cz-card-hover flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                    <aud.icon className="h-3.5 w-3.5" />
                    {t(aud.tag)}
                  </span>
                  <Users className="h-4 w-4 text-zinc-600" aria-hidden />
                </div>
                <h3 className="mt-4 text-lg font-semibold leading-snug text-white">{t(aud.title)}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">{t(aud.summary)}</p>
                <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-zinc-300">
                  {aud.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                      <span>{t(pt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={aud.href}
                className="cz-focus mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-white"
              >
                {t(aud.ctaLabel)}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>

      {/* ── Featured Challenges ── */}
      <div className="overflow-x-clip border-t border-white/10 pb-20 pt-20 sm:pb-24 sm:pt-24">
        <Container>
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow={t("home.featured.eyebrow")}
              title={t("home.featured.title")}
            />
            <Link
              href="/challenges"
              className="cz-focus rounded text-sm font-medium text-cyan-300 hover:text-white"
            >
              {t("home.featured.viewAll", { count: challenges.length })}
            </Link>
          </Reveal>
        </Container>
        <Reveal delay={100} className="mt-8">
          <ChallengeDeck
            challenges={featuredChallenges}
            labels={{
              carousel: t("home.featured.carouselLabel"),
              start: t("home.featured.start"),
              previous: t("home.featured.previous"),
              next: t("home.featured.next"),
            }}
          />
        </Reveal>
      </div>

      {/* ── FAQ ── */}
      <Container className="border-t border-white/10 pb-20 pt-20 sm:pb-24">
        <Reveal>
          <SectionHeading eyebrow={t("home.faq.eyebrow")} title={t("home.faq.title")} />
        </Reveal>
        <div className="mt-8 grid gap-x-10 lg:grid-cols-2">
          {faqs.map((f, i) => (
            <Reveal key={f.q} delay={(i % 2) * 80}>
              <details className="group border-b border-white/10 py-5">
                <summary className="cz-focus flex cursor-pointer list-none items-start justify-between gap-4 rounded text-base font-semibold text-white [&::-webkit-details-marker]:hidden">
                  <h3>{f.q}</h3>
                  <span aria-hidden className="mt-0.5 text-xl leading-none text-cyan-300 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-zinc-300">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebSite",
            "@id": `${getSiteUrl()}/#website`,
            name: SITE.name,
            alternateName: [SITE.brandUpper, SITE.title],
            url: getSiteUrl(),
            description: t("home.meta.description"),
            inLanguage: tag,
            publisher: { "@id": `${getSiteUrl()}/#organization` },
            potentialAction: {
              "@type": "SearchAction",
              target: `${getSiteUrl()}/challenges?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          }}
        />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }}
        />
      </Container>

      {/* ── CTA ── */}
      <Container className="pb-24">
        <Reveal className="cz-card relative overflow-hidden px-6 py-12 text-center sm:px-12 sm:py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-2/3 rounded-full bg-cyan-400/20 blur-3xl"
          />
          <h2 className="relative text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {t("home.cta.title")}
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
            {t("home.cta.lead")}
          </p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/auth?mode=register" className="cz-btn cz-btn-primary">
              {t("home.cta.createAccount")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/workspace/erc20-token-vault" className="cz-btn cz-btn-ghost">
              {t("home.cta.tryGuest")}
            </Link>
            <Link href="/contact" className="cz-btn cz-btn-ghost">
              {t("home.cta.partner")}
            </Link>
          </div>
        </Reveal>
      </Container>
    </DarkBand>
  );
}
