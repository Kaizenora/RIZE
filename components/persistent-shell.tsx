"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  LayoutGrid,
  Star,
  MessageSquare,
  QrCode,
  Settings,
  CreditCard,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  Sun,
  Moon,
  LogOut,
  Building2,
  Receipt,
  Gift,
  Headphones,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RizeMark, ShopAvatar } from "@/components/brand-mark";
import { useTheme } from "@/components/theme-provider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

gsap.registerPlugin(useGSAP);

export interface ShellMeta {
  mode: "owner" | "admin";
  shopName: string;
  ownerName: string;
  ownerEmail: string;
  logoUrl?: string | null;
  slug: string;
  unseenCount: number;
  needReplyCount: number;
  unreadSupportCount: number;
  oldestFeedbackLabel: string;
  planLabel: string;
  daysLeft: number;
  canAccessAdmin: boolean;
}

interface ShellContextValue {
  collapsed: boolean;
  setUnseenCountOverride: (n: number | null) => void;
}

const ShellContext = createContext<ShellContextValue>({
  collapsed: false,
  setUnseenCountOverride: () => {},
});

export function usePersistentShell() {
  return useContext(ShellContext);
}

import type { LucideIcon } from "lucide-react";

interface SearchHit {
  id: string;
  kind: "page" | "review" | "feedback" | "business";
  title: string;
  subtitle: string;
  href: string;
}

interface NavEntry {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  badgeCount?: number;
  subItems?: Array<{ label: string; href: string }>;
}

export function PersistentShell({
  meta,
  children,
}: {
  meta: ShellMeta;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [unseenOverride, setUnseenOverride] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [reviewsSubOpen, setReviewsSubOpen] = useState(true);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const firstMount = useRef(true);

  useEffect(() => {
    const saved = window.localStorage.getItem("rz_v3_sidebar_collapsed");
    if (saved === "1") setCollapsed(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Live debounced search across routes, reviews, feedback, and businesses
  useEffect(() => {
    if (!searchOpen) return;
    const handle = window.setTimeout(() => {
      setSearching(true);
      void fetch(
        `/api/search?mode=${meta.mode}&q=${encodeURIComponent(searchQuery)}`
      )
        .then((r) => r.json())
        .then((d: { ok?: boolean; results?: SearchHit[] }) => {
          if (d.results) setSearchResults(d.results);
        })
        .catch(() => {})
        .finally(() => setSearching(false));
    }, 120);
    return () => window.clearTimeout(handle);
  }, [searchOpen, searchQuery, meta.mode]);

  const effectiveUnseen = unseenOverride ?? meta.unseenCount;

  const ownerNav: NavEntry[] = [
    { id: "overview", label: "Overview", href: "/dashboard", icon: LayoutGrid },
    {
      id: "reviews",
      label: "Reviews",
      href: "/dashboard/reviews",
      icon: Star,
      badgeCount: meta.needReplyCount,
      subItems: [
        { label: "All reviews", href: "/dashboard/reviews?tab=all" },
        { label: "Need reply", href: "/dashboard/reviews?tab=need_reply" },
        { label: "Ready to post", href: "/dashboard/reviews?tab=ready" },
      ],
    },
    {
      id: "feedback",
      label: "Feedback",
      href: "/dashboard/feedback",
      icon: MessageSquare,
      badgeCount: effectiveUnseen,
    },
    { id: "qr", label: "QR code", href: "/dashboard/qr", icon: QrCode },
    { id: "settings", label: "Settings", href: "/dashboard/settings", icon: Settings },
    { id: "plan", label: "Plan", href: "/dashboard/plan", icon: CreditCard },
  ];

  const adminNav: NavEntry[] = [
    { id: "overview", label: "Overview", href: "/admin", icon: LayoutGrid },
    { id: "businesses", label: "Businesses", href: "/admin/businesses", icon: Building2 },
    { id: "plans", label: "Plans", href: "/admin/plans", icon: CreditCard },
    { id: "payments", label: "Payments", href: "/admin/payments", icon: Receipt },
    { id: "credits", label: "Referrals", href: "/admin/credits", icon: Gift },
    {
      id: "support",
      label: "Support",
      href: "/admin/support",
      icon: Headphones,
      badgeCount: meta.unreadSupportCount,
    },
    { id: "ai", label: "AI usage", href: "/admin/ai", icon: Sparkles },
    { id: "settings", label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  const navItems: NavEntry[] = meta.mode === "admin" ? adminNav : ownerNav;

  const isNavActive = (href: string): boolean => {
    if (href === "/dashboard" || href === "/admin") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Smooth GSAP sidebar collapse/expand animation (240ms ease-out, zero white strip)
  useGSAP(
    () => {
      const targetWidth = collapsed ? 74 : 268;
      const mainPad = 20 + targetWidth + 28;

      const mm = gsap.matchMedia();
      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (ctx) => {
          const isDesktop = Boolean(ctx.conditions?.isDesktop);
          const reduce = Boolean(ctx.conditions?.reduce);

          if (!isDesktop) {
            gsap.set(mainRef.current, { clearProps: "paddingLeft" });
            return;
          }

          if (firstMount.current || reduce) {
            firstMount.current = false;
            gsap.set(sidebarRef.current, { width: targetWidth });
            gsap.set(mainRef.current, { paddingLeft: mainPad });
            return;
          }

          const tl = gsap.timeline();
          tl.to(
            sidebarRef.current,
            { width: targetWidth, duration: 0.24, ease: "power3.out" },
            0
          ).to(
            mainRef.current,
            { paddingLeft: mainPad, duration: 0.24, ease: "power3.out" },
            0
          );

          if (!collapsed) {
            tl.fromTo(
              ".sidebar-label",
              { opacity: 0, x: -3 },
              { opacity: 1, x: 0, duration: 0.16, delay: 0.05, ease: "power3.out" },
              0
            );
          }
        }
      );

      return () => mm.revert();
    },
    { dependencies: [collapsed], scope: shellRef }
  );

  const handleToggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    window.localStorage.setItem("rz_v3_sidebar_collapsed", next ? "1" : "0");
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/signin");
  };

  return (
    <ShellContext.Provider
      value={{ collapsed, setUnseenCountOverride: setUnseenOverride }}
    >
      <div ref={shellRef} className="relative min-h-screen bg-bg text-fg">
        {/* Floating Gradient Sidebar Card (NO white strip — clean 28px rounded card) */}
        <aside
          ref={sidebarRef}
          aria-label={meta.mode === "admin" ? "Super admin navigation" : "Owner navigation"}
          className="fixed top-[20px] bottom-[20px] left-[20px] z-30 hidden flex-col justify-between overflow-hidden rounded-sidebar shadow-sidebar md:flex"
          style={{
            width: collapsed ? 74 : 268,
            background: "linear-gradient(180deg, #D9587C 0%, #8E3050 48%, #1E1216 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.22), 0 30px 60px -30px rgba(42,20,27,0.55)",
          }}
        >
          <div className="sidebar-grain absolute inset-0 rounded-sidebar" aria-hidden="true" />

          {/* Top Brand + Proper Search Bar + Nav Links */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col pt-5">
            <div
              className={cn(
                "flex items-center gap-3 px-4 pb-4",
                collapsed && "justify-center px-2"
              )}
            >
              <Link href="/" className="flex items-center gap-1.5 min-w-0">
                <RizeMark inverted />
                {!collapsed && (
                  <div className="sidebar-label min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[16px] font-semibold tracking-wider text-[#FFFDFC]">
                        RIZE
                      </span>
                      {meta.mode === "admin" && (
                        <span className="rounded-pill bg-white/20 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#FFFDFC]">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-white/75">{meta.shopName}</p>
                  </div>
                )}
              </Link>
            </div>

            {/* Proper Search Bar */}
            <div className={cn("px-3.5 pb-4", collapsed && "px-2.5")}>
              {collapsed ? (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search"
                  title="Search (⌘K)"
                  className="mx-auto flex h-9 w-9 items-center justify-center rounded-control border border-white/20 bg-black/20 text-white/90 transition-colors duration-150 hover:bg-black/35"
                >
                  <Search className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="sidebar-label flex h-9 w-full items-center justify-between rounded-control border border-white/20 bg-black/20 px-3 text-small text-white/85 transition-colors duration-150 hover:border-white/35 hover:bg-black/30"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Search className="h-3.5 w-3.5 shrink-0 text-white/75" aria-hidden="true" />
                    <span className="truncate">Search reviews, shops…</span>
                  </span>
                  <kbd className="shrink-0 rounded-[6px] border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90">
                    ⌘K
                  </kbd>
                </button>
              )}
            </div>

            {/* Navigation Items */}
            <nav className="flex-1 space-y-1 overflow-y-auto px-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                const subItems = item.subItems;
                const showSub = !collapsed && Boolean(subItems?.length) && active;

                return (
                  <div key={item.id}>
                    <Link
                      href={item.href}
                      onClick={() => {
                        if (subItems) setReviewsSubOpen((v) => !v);
                      }}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group flex h-10 items-center justify-between rounded-[14px] text-[14px] font-medium transition-colors duration-150",
                        collapsed ? "justify-center px-0" : "px-3",
                        active
                          ? "bg-[#FFFFFF] text-[#1E1216] shadow-sm"
                          : "text-white/90 hover:bg-white/12"
                      )}
                    >
                      <span className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
                        <Icon
                          className={cn("h-4 w-4 shrink-0", active ? "text-[#1E1216]" : "text-white/85")}
                          aria-hidden="true"
                        />
                        {!collapsed && <span className="sidebar-label truncate">{item.label}</span>}
                      </span>

                      {!collapsed && (
                        <span className="sidebar-label flex items-center gap-1.5">
                          {typeof item.badgeCount === "number" &&
                            item.badgeCount > 0 && (
                              <span
                                className={cn(
                                  "inline-flex h-5 min-w-[20px] items-center justify-center rounded-pill px-1.5 text-[11px] font-semibold tabular-nums",
                                  active ? "bg-[#1E1216] text-white" : "bg-gold text-[#1E1216]"
                                )}
                              >
                                {item.badgeCount}
                              </span>
                            )}
                          {subItems && active && (
                            <ChevronDown
                              className={cn(
                                "h-3.5 w-3.5 text-[#57434A] transition-transform duration-150",
                                reviewsSubOpen ? "rotate-0" : "-rotate-90"
                              )}
                            />
                          )}
                        </span>
                      )}
                    </Link>

                    {showSub && reviewsSubOpen && subItems && (
                      <div className="mt-1 mb-1 ml-6 flex flex-col gap-0.5 border-l border-white/20 pl-3">
                        {subItems.map((sub) => (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            className="rounded-[8px] px-2.5 py-1 text-[12.5px] text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Bottom Workspace, Mode Switch, User & Collapse Toggle at the Bottom */}
          <div className="relative z-10 flex flex-col gap-2 p-3">
            {!collapsed && meta.mode === "owner" && effectiveUnseen > 0 && (
              <Link
                href="/dashboard/feedback"
                className="sidebar-label flex items-center justify-between rounded-[14px] bg-white/10 px-3 py-2 transition-colors duration-150 hover:bg-white/15"
              >
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-white">
                    {effectiveUnseen} {effectiveUnseen === 1 ? "message" : "messages"} waiting
                  </p>
                  <p className="truncate text-[10.5px] text-white/65">
                    {meta.oldestFeedbackLabel}
                  </p>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white/60" />
              </Link>
            )}

            {!collapsed && meta.mode === "owner" && (
              <div className="sidebar-label flex items-center justify-between rounded-[14px] bg-white/10 px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border border-gold/60 text-gold">
                    <CreditCard className="h-3 w-3" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-white">{meta.planLabel}</p>
                    <p className="text-[10.5px] text-white/65 tabular-nums">
                      {meta.daysLeft} days left
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/plan"
                  className="shrink-0 rounded-pill bg-gold px-2.5 py-0.5 text-[11px] font-semibold text-[#1E1216] hover:brightness-105"
                >
                  Renew
                </Link>
              </div>
            )}

            {/* Single-login switcher between Owner & Super Admin */}
            {!collapsed && meta.canAccessAdmin && (
              <Link
                href={meta.mode === "admin" ? "/dashboard" : "/admin"}
                className="sidebar-label flex items-center justify-between rounded-[14px] bg-white/10 px-3 py-2 text-[12px] font-medium text-white/90 transition-colors duration-150 hover:bg-white/15"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                  <span>
                    {meta.mode === "admin" ? "Switch to Owner app" : "Open Super Admin"}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-white/60" />
              </Link>
            )}

            {/* User Row */}
            <div
              className={cn(
                "flex items-center justify-between rounded-[14px] bg-black/25 px-2.5 py-2",
                collapsed && "justify-center px-1"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ShopAvatar name={meta.ownerName} logoUrl={meta.logoUrl} size="sm" />
                {!collapsed && (
                  <div className="sidebar-label min-w-0">
                    <p className="truncate text-[12px] font-medium text-white">
                      {meta.ownerName}
                    </p>
                    <p className="truncate text-[10.5px] text-white/65">
                      {meta.ownerEmail}
                    </p>
                  </div>
                )}
              </div>
              {!collapsed && (
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  title="Log out"
                  className="rounded-pill p-1.5 text-white/70 transition-colors duration-150 hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Bottom Collapse / Expand Control */}
            <div className="flex items-center gap-1.5 border-t border-white/15 pt-2">
              <button
                type="button"
                onClick={handleToggleCollapse}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className={cn(
                  "flex h-8 flex-1 items-center gap-2 rounded-[10px] px-2.5 text-[12px] font-medium text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white",
                  collapsed && "justify-center px-0"
                )}
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <>
                    <PanelLeftClose className="h-4 w-4 shrink-0" />
                    <span className="sidebar-label">Collapse</span>
                  </>
                )}
              </button>

              {!collapsed && (
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  title="Toggle light / dark"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white"
                >
                  {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main Content Container (persistent across route changes!) */}
        <div
          ref={mainRef}
          className="min-h-screen px-4 pt-5 pb-24 md:pl-[316px] md:pr-10 md:pt-7 md:pb-10"
        >
          {children}
        </div>

        {/* Mobile Bottom Navigation (<768px) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-border bg-surface/95 px-2 py-2 md:hidden"
        >
          {navItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            const badge = item.badgeCount ?? 0;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "relative flex min-w-[56px] flex-col items-center gap-0.5 rounded-control px-2 py-1 text-[11px] font-medium",
                  active ? "text-accent" : "text-muted"
                )}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" />
                  {typeof badge === "number" && badge > 0 && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-pill bg-crimson px-1 text-[9px] font-semibold text-white">
                      {badge}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Proper Command Search Dialog */}
        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Search RIZE</DialogTitle>
            </DialogHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages, reviewers, feedback messages, or shops…"
                className="mb-3 h-10 w-full rounded-control border border-border bg-surface-2 pl-9 pr-3.5 text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                autoFocus
              />
            </div>

            <div className="max-h-80 space-y-1 overflow-y-auto">
              {searching && searchResults.length === 0 ? (
                <p className="py-4 text-center text-small text-muted">Searching…</p>
              ) : searchResults.length === 0 ? (
                <p className="py-4 text-center text-small text-muted">
                  No matches found. Try a reviewer name, tag, or page.
                </p>
              ) : (
                searchResults.map((hit) => (
                  <Link
                    key={hit.id}
                    href={hit.href}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between gap-3 rounded-control px-3 py-2 hover:bg-surface-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-small font-medium text-fg">{hit.title}</p>
                      <p className="truncate text-caption text-muted">{hit.subtitle}</p>
                    </div>
                    <span className="shrink-0 rounded-pill border border-border px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                      {hit.kind}
                    </span>
                  </Link>
                ))
              )}

              <Link
                href={`/r/${meta.slug}`}
                target="_blank"
                onClick={() => setSearchOpen(false)}
                className="mt-2 flex items-center justify-between rounded-control border border-border px-3 py-2 text-small text-fg hover:bg-surface-2"
              >
                <span>Open customer counter page</span>
                <span className="font-mono text-caption text-muted">/r/{meta.slug}</span>
              </Link>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </ShellContext.Provider>
  );
}

export function PageTopBar({
  kicker,
  title,
  subtitle,
  actions,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="label-caps text-muted">{kicker}</p>
        <h1 className="mt-1 text-[26px] font-semibold heading-tight text-fg sm:text-[28px]">
          {title}
        </h1>
        <p className="mt-0.5 text-body text-fg-2">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-border bg-surface px-3.5 text-small font-medium text-fg-2 transition-colors duration-150 hover:bg-surface-2 hover:text-fg"
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dark mode</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Light mode</span>
            </>
          )}
        </button>
        {actions}
      </div>
    </header>
  );
}
