import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  Cpu,
  FlaskConical,
  GraduationCap,
  Hammer,
  Layers,
  Shield,
  Swords,
  Trophy,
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
import { describeSignInMethods } from "@/lib/auth-methods";
import { listPublishedChallenges } from "@/lib/challenges";
import { ECOSYSTEM_OFFICIAL_SITES, ecosystemLogoPath } from "@/lib/ecosystem-links";
import { GUEST_LIMITS } from "@/lib/guest-limits";
import { DIFFICULTY_META } from "@/lib/difficulty";

export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { url: "/" } };

const PILLARS = [
  {
    icon: Hammer,
    word: "Build",
    text: "Write a real smart contract in your browser. A starter file is waiting.",
  },
  {
    icon: FlaskConical,
    word: "Test",
    text: "Press run. A real compiler and blockchain VM check your code.",
  },
  {
    icon: Swords,
    word: "Break",
    text: "Get buggy code, find the hole an attacker would use, then fix it.",
  },
  {
    icon: Trophy,
    word: "Master",
    text: "Submit to earn points and badges, and climb the leaderboard.",
  },
];

const MODULES = [
  {
    href: "/challenges",
    icon: Code2,
    title: "SolveDeck",
    text: "Coding challenges from your first contract to full protocols.",
  },
  {
    href: "/security",
    icon: Shield,
    title: "Security Arena",
    text: "Break vulnerable contracts, then patch them.",
  },
  {
    href: "/protocols",
    icon: Layers,
    title: "Protocol Lab",
    text: "Play with live models of swaps, vaults, auctions and flash loans.",
  },
  {
    href: "/ecosystems",
    icon: Cpu,
    title: "Ecosystem Hub",
    text: "Every supported blockchain, its languages and its tools.",
  },
  {
    href: "/knowledge",
    icon: BookOpen,
    title: "Knowledge Hub",
    text: "Short reference notes, linked to challenges that use them.",
  },
  {
    href: "/academy",
    icon: GraduationCap,
    title: "Academy",
    text: "Step-by-step courses for every language and blockchain.",
  },
];

export default function OverviewPage() {
  const challenges = listPublishedChallenges();
  const securityCount = challenges.filter((c) => c.is_security_mission).length;
  const activeExecution = ECOSYSTEM_REGISTRY.filter((e) => e.supportLevel >= 3);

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
  }));

  const signIn = describeSignInMethods();
  const runningNames = activeExecution
    .map((e) => `${e.primaryLanguages[0]} on ${e.name}`)
    .join(" and ");
  const guestTiers = GUEST_LIMITS.TIERS.map((t) => DIFFICULTY_META[t].label).join(", ");
  const faqs = [
    {
      q: "What is CONSINZO?",
      a: `A place to learn smart-contract coding by doing it. You write code in the browser, we run it against real tests, and you earn points when it passes. There are ${challenges.length} challenges, ${securityCount} of them security missions.`,
    },
    {
      q: "Which languages can I practise?",
      a: `Code runs today for ${runningNames}. The Academy also has courses for the other ${ECOSYSTEM_REGISTRY.length - activeExecution.length} blockchains we cover.`,
    },
    {
      q: "Do I need an account or a wallet?",
      a: `No. As a guest you can run tests on ${guestTiers} challenges, up to ${GUEST_LIMITS.RUNS_PER_HOUR} runs an hour. Create an account with ${signIn} to submit, earn points and unlock everything.`,
    },
    {
      q: "How is my code checked?",
      a: "It is compiled with the real compiler and run on a real virtual machine. When you submit, extra hidden tests run on our servers and give you a score.",
    },
  ];

  const stats = [
    { label: "Challenges", value: challenges.length },
    { label: "Security missions", value: securityCount },
    { label: "Blockchains", value: ECOSYSTEM_REGISTRY.length },
    { label: "Free to start", value: 100, suffix: "%" },
  ];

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
            <Eyebrow>The Engineering Platform</Eyebrow>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Build. Test.
              <br />
              <span className="cz-gradient-text">Break. Master.</span>
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
              Learn smart-contract coding by writing real code. Run it in your browser, fix what
              breaks, and earn points when it passes.
            </p>
          </Reveal>
          <Reveal delay={240}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/workspace/erc20-token-vault" className="cz-btn cz-btn-primary">
                <Zap className="h-4 w-4" />
                Try it now, no account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/challenges" className="cz-btn cz-btn-ghost">
                <Code2 className="h-4 w-4 text-cyan-300" />
                Browse challenges
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal delay={200} className="relative min-w-0">
          <LogoOrb className="cz-hero-orb pointer-events-none absolute" />
          <HeroScene logos={ecosystems.slice(0, 9)} />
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
      <nav aria-label="Supported blockchains (official sites)" className="mt-14 py-2">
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
                    title={`Visit the official ${eco.name} site`}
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

      {/* ── Four verbs ── */}
      <Container className="py-20 sm:py-24">
        <Reveal>
          <SectionHeading eyebrow="How it works" title="Four steps, on repeat" />
        </Reveal>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <Reveal as="li" key={p.word} delay={i * 90} className="cz-card cz-card-hover p-6">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-400/20">
                  <p.icon className="h-5 w-5 text-cyan-300" />
                </span>
                <span className="font-mono text-xs text-zinc-500">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-white">{p.word}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">{p.text}</p>
            </Reveal>
          ))}
        </ol>
      </Container>

      {/* ── Modules ── */}
      <Container className="pb-20 sm:pb-24">
        <Reveal>
          <SectionHeading eyebrow="The platform" title="Pick where to start" />
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m, i) => (
            <Reveal key={m.href} delay={(i % 3) * 90}>
              <Link href={m.href} className="cz-card cz-card-hover cz-focus group block h-full p-6">
                <m.icon className="h-6 w-6 text-violet-300" />
                <h3 className="mt-4 flex items-center gap-2 text-base font-semibold text-white">
                  {m.title}
                  <ArrowRight className="h-4 w-4 -translate-x-1 text-cyan-300 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{m.text}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>

      {/* ── Featured ── */}
      <div className="overflow-x-clip pb-20 sm:pb-24">
        <Container>
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow="Start here" title="Featured challenges" />
            <Link
              href="/challenges"
              className="cz-focus rounded text-sm font-medium text-cyan-300 hover:text-white"
            >
              View all {challenges.length} →
            </Link>
          </Reveal>
        </Container>
        <Reveal delay={100} className="mt-8">
          <ChallengeDeck challenges={featuredChallenges} />
        </Reveal>
      </div>

      {/* ── FAQ ── */}
      <Container className="pb-20 sm:pb-24">
        <Reveal>
          <SectionHeading eyebrow="FAQ" title="Quick answers" />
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
            Your first passing test is one click away
          </h2>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/auth?mode=register" className="cz-btn cz-btn-primary">
              Create account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/workspace/erc20-token-vault" className="cz-btn cz-btn-ghost">
              Continue as guest
            </Link>
          </div>
        </Reveal>
      </Container>
    </DarkBand>
  );
}
