import type { Metadata } from "next";
import Link from "next/link";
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
import { ACADEMY_COURSES } from "@/lib/academy";
import { describeSignInMethods } from "@/lib/auth-methods";
import { listPublishedChallenges } from "@/lib/challenges";
import { ECOSYSTEM_OFFICIAL_SITES, ecosystemLogoPath } from "@/lib/ecosystem-links";
import { GUEST_LIMITS } from "@/lib/guest-limits";
import { DIFFICULTY_META } from "@/lib/difficulty";
import { SITE, getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    url: "/",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: SITE.title }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
    images: ["/twitter-image.png"],
  },
};

const PILLARS = [
  {
    icon: Hammer,
    word: "Write",
    text: "Start directly inside a real multi-file project in SolveDeck with starter tests already wired.",
  },
  {
    icon: FlaskConical,
    word: "Compile & Run",
    text: "Execute against real compilers and isolated VMs (Solidity EVM, NEAR, Soroban, Solana, and more).",
  },
  {
    icon: Swords,
    word: "Break & Patch",
    text: "Reproduce reentrancy, oracle bugs, and auth bypasses inside sandboxed exploits — then harden them.",
  },
  {
    icon: Trophy,
    word: "Verify & Prove",
    text: "Hidden server-side tests grade correctness and gas budgets, unlocking points, badges, and certificates.",
  },
];

const ARCHITECTURE_SPECS = [
  {
    icon: Terminal,
    title: "Real Compiler & VM Execution",
    badge: "No Fake Output",
    text: "Every submission compiles via pinned toolchains and runs deterministic unit and invariant assertions inside isolated runners.",
  },
  {
    icon: Lock,
    title: "Hidden Server-Side Verification",
    badge: "Tamper-Proof",
    text: "Public tests give fast local feedback; final scores, challenge passes, and course certificates require hidden server suites to pass.",
  },
  {
    icon: Award,
    title: "Portable Proof-of-Skill Profiles",
    badge: "Public Portfolio",
    text: "Every verified pass, security defense, UTC streak, and issued certificate rolls into a shareable engineering profile.",
  },
];

const AUDIENCES = [
  {
    icon: GraduationCap,
    tag: "Developers & Learners",
    title: "From zero syntax to production smart contracts",
    summary:
      "Learn step by step without fragmented tutorials. Pair structured Academy modules with practical coding drills in the same browser.",
    points: [
      "Guided tracks from programming basics to DeFi and security",
      "Hands-on SolveDeck exercises with hints and unlocked references",
      "Shareable developer profiles and course completion certificates",
    ],
    ctaLabel: "Explore Academy",
    href: "/academy",
  },
  {
    icon: ShieldCheck,
    tag: "Security & Protocol Engineers",
    title: "Benchmark gas, invariants, and exploit defense",
    summary:
      "Sharpen adversarial instincts in isolated sandboxes covering real DeFi failure modes, access control flaws, and gas constraints.",
    points: [
      "Security missions replicating real-world vulnerability patterns",
      "Multi-language comparisons across EVM Solidity, Rust, and NEAR TS",
      "Interactive Protocol Lab modeling AMMs, vaults, and auctions",
    ],
    ctaLabel: "Enter Security Arena",
    href: "/security",
  },
  {
    icon: Building2,
    tag: "Ecosystems, Universities & Teams",
    title: "Host competitions and verify real talent",
    summary:
      "Run timed coding sprints, onboard developer cohorts across chains, and evaluate candidates using verified execution history instead of resumes.",
    points: [
      "Organizer console for custom coding and security competitions",
      "Chain-specific curriculum tracks and dedicated ecosystem hubs",
      "Auditable, test-backed proof of what each engineer actually shipped",
    ],
    ctaLabel: "For Organizations",
    href: "/enterprise",
  },
];

export default function OverviewPage() {
  const challenges = listPublishedChallenges();
  const securityCount = challenges.filter((c) => c.is_security_mission).length;
  const activeExecution = ECOSYSTEM_REGISTRY.filter((e) => e.supportLevel >= 3);

  const modules = [
    {
      href: "/challenges",
      icon: Code2,
      title: "SolveDeck",
      meta: `${challenges.length} problems`,
      text: "Browser IDE and test runner spanning logic fundamentals to complex smart contracts.",
    },
    {
      href: "/security",
      icon: Shield,
      title: "Security Arena",
      meta: `${securityCount} missions`,
      text: "Audit vulnerable contracts, exploit flaws safely in sandboxes, and verify patches.",
    },
    {
      href: "/academy",
      icon: GraduationCap,
      title: "Developer Academy",
      meta: `${ACADEMY_COURSES.length} tracks`,
      text: "Structured prerequisite courses with interactive lessons, assessments, and certificates.",
    },
    {
      href: "/protocols",
      icon: Layers,
      title: "Protocol Lab",
      meta: "Interactive simulations",
      text: "Explore constant-product AMMs, ERC-4626 vaults, Dutch auctions, and flash loans.",
    },
    {
      href: "/competitions",
      icon: Trophy,
      title: "Competitions",
      meta: "Timed sprints",
      text: "Compete on live scoreboards or organize proctored coding and security contests.",
    },
    {
      href: "/ecosystems",
      icon: Cpu,
      title: "Ecosystem Hub",
      meta: `${ECOSYSTEM_REGISTRY.length} chains`,
      text: "Compare architectures, toolchains, and smart-contract languages side by side.",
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
      <nav aria-label="Supported blockchains (official sites)" className="mt-12 py-2">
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

      {/* ── 1. WHAT WE ARE ── */}
      <Container className="py-20 sm:py-24">
        <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <SectionHeading
              eyebrow="What we are"
              title="An execution-verified engineering platform for Web3 builders."
              lead="CONSINZO replaces passive video courses and multiple-choice trivia with real compiler sandboxes, hidden invariant test suites, and verifiable engineering credentials across blockchains."
            />
            <ul className="mt-8 space-y-3.5 text-sm text-zinc-300">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong className="text-white">Zero simulated results:</strong> every SolveDeck
                  problem compiles and runs real tests inside isolated runtime sandboxes.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong className="text-white">Multi-ecosystem depth:</strong> practice across{" "}
                  {ECOSYSTEM_REGISTRY.length} blockchains — from EVM Solidity and NEAR TypeScript to
                  Solana, Stellar, Move, and security defense missions.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong className="text-white">Server-verified proof of skill:</strong> points,
                  milestones, and course certificates unlock only after server test verification.
                </span>
              </li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/challenges" className="cz-btn cz-btn-primary">
                Open SolveDeck
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/knowledge" className="cz-btn cz-btn-ghost">
                <BookOpen className="h-4 w-4 text-cyan-300" />
                Read Knowledge Hub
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
                      <h3 className="text-base font-semibold text-white">{spec.title}</h3>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                        {spec.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{spec.text}</p>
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
            eyebrow="How it works"
            title="From starter contract to verified proof in four steps"
            lead="Write, compile, break, and ship — every surface connects back to live executable verification."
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
              <h3 className="mt-5 text-lg font-semibold text-white">{p.word}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">{p.text}</p>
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
            eyebrow="Who it is for"
            title="Built for engineers, auditors, and technical organizations"
            lead="Whether you are writing your first Solidity function, auditing DeFi invariants, or verifying engineering cohorts."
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
                    {aud.tag}
                  </span>
                  <Users className="h-4 w-4 text-zinc-600" aria-hidden />
                </div>
                <h3 className="mt-4 text-lg font-semibold leading-snug text-white">{aud.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">{aud.summary}</p>
                <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-zinc-300">
                  {aud.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={aud.href}
                className="cz-focus mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-white"
              >
                {aud.ctaLabel}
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
              eyebrow="Start solving"
              title="Featured engineering & security challenges"
            />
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
      <Container className="border-t border-white/10 pb-20 pt-20 sm:pb-24">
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
            "@type": "WebSite",
            "@id": `${getSiteUrl()}/#website`,
            name: SITE.name,
            alternateName: [SITE.brandUpper, SITE.title],
            url: getSiteUrl(),
            description: SITE.description,
            inLanguage: "en",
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
            Prove your smart-contract engineering with real passing code
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
            Start in guest mode in seconds or create a free account to track verified progress, earn
            badges, and showcase your public engineering profile.
          </p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/auth?mode=register" className="cz-btn cz-btn-primary">
              Create free account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/workspace/erc20-token-vault" className="cz-btn cz-btn-ghost">
              Try as guest
            </Link>
            <Link href="/contact" className="cz-btn cz-btn-ghost">
              Partner inquiries
            </Link>
          </div>
        </Reveal>
      </Container>
    </DarkBand>
  );
}
