"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "@/i18n/link";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Bug,
  ChevronDown,
  Code2,
  Cpu,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Medal,
  LogOut,
  Menu,
  Settings,
  Shield,
  Terminal,
  Trophy,
  User,
  X,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BrandLogo } from "@/components/brand-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { ProfileSearchBar } from "@/components/profile-search-bar";
import { formatDeveloperHandle } from "@/lib/handle-extensions";

interface MeResponse {
  user: {
    id: string;
    email: string;
    username: string;
    handleExtension?: string;
    displayName: string;
    avatarUrl?: string;
    roles: string[];
    totalPoints: number;
    challengesCompleted: number;
  } | null;
}

interface NavItem {
  href: string;
  label: MessageKey;
  desc?: MessageKey;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { href: "/challenges", label: "shell.nav.solveDeck", icon: Code2 },
  { href: "/academy", label: "shell.nav.academy", icon: GraduationCap },
  { href: "/security", label: "shell.nav.security", icon: Shield },
  { href: "/protocols", label: "shell.nav.protocols", icon: Layers },
  { href: "/competitions", label: "shell.nav.competitions", icon: Trophy },
];

const EXPLORE_NAV: NavItem[] = [
  { href: "/leaderboard", label: "shell.nav.leaderboard", desc: "shell.nav.leaderboardDesc", icon: Medal },
  { href: "/ecosystems", label: "shell.nav.ecosystems", desc: "shell.nav.ecosystemsDesc", icon: Cpu },
  { href: "/knowledge", label: "shell.nav.knowledge", desc: "shell.nav.knowledgeDesc", icon: BookOpen },
  { href: "/", label: "shell.nav.overview", desc: "shell.nav.overviewDesc", icon: Terminal },
];

const ALL_NAV_ITEMS = [...PRIMARY_NAV, ...EXPLORE_NAV];

const FOOTER_GROUPS: Array<{ title: MessageKey; links: Array<{ href: string; label: MessageKey }> }> = [
  {
    title: "shell.footer.platform",
    links: [
      { href: "/challenges", label: "shell.nav.solveDeck" },
      { href: "/studio", label: "shell.footer.studio" },
      { href: "/security", label: "shell.footer.securityArena" },
      { href: "/protocols", label: "shell.footer.protocolLab" },
      { href: "/competitions", label: "shell.nav.competitions" },
      { href: "/leaderboard", label: "shell.nav.leaderboard" },
    ],
  },
  {
    title: "shell.footer.solutions",
    links: [
      { href: "/enterprise", label: "shell.footer.enterprise" },
      { href: "/institutions", label: "shell.footer.institutions" },
      { href: "/talent", label: "shell.footer.talent" },
      { href: "/partnerships", label: "shell.footer.ecosystemPrograms" },
      { href: "/pricing", label: "shell.footer.pricing" },
    ],
  },
  {
    title: "shell.footer.learn",
    links: [
      { href: "/academy", label: "shell.nav.academy" },
      { href: "/knowledge", label: "shell.footer.knowledgeHub" },
      { href: "/ecosystems", label: "shell.footer.ecosystemHub" },
      { href: "/research", label: "shell.footer.research" },
      { href: "/docs", label: "shell.footer.documentation" },
    ],
  },
  {
    title: "shell.footer.company",
    links: [
      { href: "/about", label: "shell.footer.about" },
      { href: "/contact", label: "shell.footer.contact" },
      { href: "/feedback", label: "shell.footer.reportBug" },
      { href: "/legal/security", label: "shell.footer.securityPolicy" },
      { href: "/legal/privacy", label: "shell.footer.privacyPolicy" },
      { href: "/legal/terms", label: "shell.footer.terms" },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const exploreRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  const isWorkspaceRoute = pathname?.startsWith("/workspace/");

  // Close menus on route navigation
  useEffect(() => {
    setMobileOpen(false);
    setExploreOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  // Close desktop dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    if (!exploreOpen && !accountOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (exploreOpen && !exploreRef.current?.contains(target)) setExploreOpen(false);
      if (accountOpen && !accountRef.current?.contains(target)) setAccountOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExploreOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [exploreOpen, accountOpen]);

  const { data } = useQuery<MeResponse>({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/me");
      if (!res.ok) return { user: null };
      return res.json();
    },
  });

  const user = data?.user ?? null;
  const isAdmin = Boolean(
    user?.roles.some((r) =>
      ["super_admin", "platform_admin", "challenge_manager", "security_reviewer"].includes(r)
    )
  );

  async function handleLogout() {
    setAccountOpen(false);
    setMobileOpen(false);
    await fetch("/api/v1/auth/logout", { method: "POST" });
    await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-150">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-zinc-950"
      >
        {t("shell.skipToContent")}
      </a>

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/95 text-white">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5 lg:px-6">
          {/* Left: Brand + Clean 4 Primary Routes + Explore Menu */}
          <div className="flex min-w-0 items-center gap-3 lg:gap-5">
            <Link
              href="/"
              aria-label={t("shell.homeAria")}
              className="cz-focus flex shrink-0 items-center rounded text-white"
            >
              <BrandLogo />
            </Link>

            <nav aria-label={t("shell.nav.primary")} className="hidden items-center gap-1 lg:flex">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`cz-focus flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-white text-zinc-950"
                        : "text-zinc-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t(item.label)}
                  </Link>
                );
              })}

              {/* Clean Explore Dropdown for Secondary Sections */}
              <div ref={exploreRef} className="relative">
                <button
                  type="button"
                  aria-expanded={exploreOpen}
                  onClick={() => setExploreOpen((o) => !o)}
                  className={`cz-focus flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    exploreOpen
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{t("shell.nav.explore")}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition ${exploreOpen ? "rotate-180" : ""}`} />
                </button>

                {exploreOpen && (
                  <div className="absolute start-0 top-full z-50 mt-2 w-72 rounded-xl border border-white/15 bg-[#0d0e14] p-2 shadow-2xl">
                    <div className="space-y-1">
                      {EXPLORE_NAV.map((item) => {
                        const Icon = item.icon;
                        const active =
                          item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-start gap-2.5 rounded-lg px-3 py-2 transition ${
                              active
                                ? "bg-white/10 text-white"
                                : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                            }`}
                          >
                            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white">{t(item.label)}</div>
                              <div className="text-[11px] text-zinc-400">{item.desc ? t(item.desc) : null}</div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Right: Search + Settings Icon + Single Compact Auth/Account Cluster */}
          <div className="flex shrink-0 items-center gap-2">
            <ProfileSearchBar />

            <LanguageSwitcher />

            <Link
              href="/settings"
              aria-label={t("shell.nav.settings")}
              title={t("shell.nav.settings")}
              aria-current={pathname === "/settings" ? "page" : undefined}
              className={`cz-focus inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                pathname === "/settings"
                  ? "border-white bg-white text-zinc-950"
                  : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/30 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
            </Link>

            {user ? (
              <div ref={accountRef} className="relative hidden sm:block">
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen((o) => !o)}
                  className="cz-focus inline-flex h-8 max-w-[14rem] cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-2 text-xs font-medium text-zinc-100 transition hover:border-white/30 hover:bg-white/10"
                >
                  <Avatar
                    username={user.username}
                    displayName={user.displayName}
                    avatarUrl={user.avatarUrl}
                    className="h-5 w-5 shrink-0 rounded-md text-[9px]"
                  />
                  <span className="truncate font-mono">
                    {user.username}
                    {user.handleExtension ? (
                      <span className="text-cyan-300">{user.handleExtension}</span>
                    ) : null}
                  </span>
                  <ChevronDown className="h-3 w-3 shrink-0 text-zinc-400" />
                </button>

                {accountOpen && (
                  <div className="absolute end-0 top-full z-50 mt-2 w-60 rounded-xl border border-white/15 bg-[#0d0e14] p-1.5 shadow-2xl">
                    <div className="border-b border-white/10 px-3 py-2">
                      <p className="truncate text-xs font-semibold text-white">{user.displayName}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                        {formatDeveloperHandle(user.username, user.handleExtension)} ·{" "}
                        {t("shell.account.points", { points: user.totalPoints })}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        href="/dashboard"
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 text-cyan-300" />
                        {t("shell.nav.dashboard")}
                      </Link>
                      <Link
                        href="/profile"
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white"
                      >
                        <User className="h-3.5 w-3.5 text-cyan-300" />
                        {t("shell.nav.profile")}
                      </Link>
                      <Link
                        href="/settings"
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white"
                      >
                        <Settings className="h-3.5 w-3.5 text-zinc-400" />
                        {t("shell.nav.settings")}
                      </Link>
                      {isAdmin && (
                        <Link
                          href="/admin"
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-cyan-200 hover:bg-cyan-400/15"
                        >
                          <Shield className="h-3.5 w-3.5" />
                          {t("shell.nav.adminConsole")}
                        </Link>
                      )}
                    </div>
                    <div className="mt-1 border-t border-white/10 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-300 hover:bg-rose-500/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        {t("shell.nav.signOut")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/auth"
                  className="cz-focus whitespace-nowrap rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-white/10"
                >
                  {t("shell.nav.signIn")}
                </Link>
                <Link
                  href="/auth?mode=register"
                  className="cz-focus whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  {t("shell.nav.getStarted")}
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="cz-focus inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 text-zinc-200 lg:hidden"
              aria-label={t("shell.nav.toggle")}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="mobile-nav"
            className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-white/10 bg-[#09090B] px-4 py-3 lg:hidden"
          >
            <nav aria-label={t("shell.nav.mobile")} className="grid grid-cols-2 gap-1.5">
              {ALL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                      active ? "bg-white text-zinc-950" : "text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t(item.label)}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="rounded-lg bg-white px-3 py-2 text-center text-xs font-semibold text-zinc-950"
                  >
                    {t("shell.nav.dashboard")}
                  </Link>
                  <Link
                    href="/profile"
                    className="flex items-center justify-center gap-1.5 truncate rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white"
                  >
                    <Avatar
                      username={user.username}
                      displayName={user.displayName}
                      avatarUrl={user.avatarUrl}
                      className="h-4 w-4 shrink-0 rounded text-[8px]"
                    />
                    <span className="truncate">
                      {formatDeveloperHandle(user.username, user.handleExtension).slice(1)}
                    </span>
                  </Link>
                  <Link
                    href="/settings"
                    className="rounded-lg border border-white/15 px-3 py-2 text-center text-xs font-medium text-zinc-200"
                  >
                    {t("shell.nav.settings")}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-center text-xs font-medium text-rose-300"
                  >
                    {t("shell.nav.signOut")}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth"
                    className="rounded-lg border border-white/15 px-3 py-2 text-center text-xs font-medium text-white"
                  >
                    {t("shell.nav.signIn")}
                  </Link>
                  <Link
                    href="/auth?mode=register"
                    className="rounded-lg bg-white px-3 py-2 text-center text-xs font-semibold text-zinc-950"
                  >
                    {t("shell.nav.getStarted")}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main" className="min-w-0 flex-1">
        {children}
      </main>

      {!isWorkspaceRoute && (
        <footer className="border-t border-white/10 bg-[#09090B] text-zinc-400">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
            <div>
              <BrandLogo className="text-white" markClassName="h-8 w-8" wordmarkClassName="text-base" />
              <p className="mt-4 max-w-xs text-sm leading-relaxed">
                {t("shell.footer.tagline")}
              </p>
            </div>
            {FOOTER_GROUPS.map((group) => (
              <nav key={group.title} aria-label={t(group.title)}>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  {t(group.title)}
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {group.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="cz-focus rounded hover:text-white">
                        {t(l.label)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="border-t border-white/10">
            <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-zinc-500 sm:px-6">
              <span>
                {t("shell.footer.copyright", { year: String(new Date().getFullYear()) })}
              </span>
              <Link
                href="/feedback"
                className="cz-focus inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-medium text-zinc-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-white"
              >
                <Bug className="h-3.5 w-3.5 text-cyan-300" />
                {t("shell.footer.feedbackCta")}
              </Link>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
