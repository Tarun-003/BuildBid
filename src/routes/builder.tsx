import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  CalendarCheck,
  Gavel,
  HardHat,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { Logo } from "@/components/app/Logo";
import { NotSignedIn, PortalLoading } from "@/components/app/NotSignedIn";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder")({ component: BuilderLayout });

const SIDEBAR_STORAGE_KEY = "buildbid-sidebar-collapsed";

function BuilderLayout() {
  const { session, signOut, isLoading } = useStore();
  const { dict, tf, language } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const [indicator, setIndicator] = useState<{ top: number; height: number } | null>(null);

  const navItems = [
    { to: "/builder/dashboard", label: dict.nav.overview, icon: LayoutDashboard, exact: true },
    { to: "/builder/clients", label: dict.nav.clientsAccess, icon: Users },
    { to: "/builder/projects", label: dict.nav.projects, icon: HardHat },
    { to: "/builder/properties", label: dict.nav.marketplaceListings, icon: Building2 },
    { to: "/builder/visits", label: dict.nav.siteVisits, icon: CalendarCheck },
    { to: "/builder/auctions", label: dict.nav.auctions, icon: Gavel },
    { to: "/builder/payments", label: dict.nav.payments, icon: Wallet },
  ] as const;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "true") setCollapsed(true);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const updateIndicator = useCallback(() => {
    const navEl = desktopNavRef.current;
    if (!navEl) return;
    const active = navEl.querySelector<HTMLElement>('a[data-status="active"]');
    if (!active || active.offsetHeight === 0) {
      setIndicator(null);
      return;
    }
    setIndicator({ top: active.offsetTop, height: active.offsetHeight });
  }, []);

  useEffect(() => {
    updateIndicator();
    const raf = requestAnimationFrame(updateIndicator);
    const navEl = desktopNavRef.current;
    let ro: ResizeObserver | undefined;
    if (navEl && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateIndicator);
      ro.observe(navEl);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [pathname, collapsed, language, updateIndicator]);

  if (isLoading && session?.role !== "builder") return <PortalLoading role="Builder" />;
  if (session?.role !== "builder") return <NotSignedIn role="Builder" />;

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/login", replace: true });
  };

  const renderNavItems = (isMobile: boolean) =>
    navItems.map((n) => {
      const showCompact = !isMobile && collapsed;
      const link = (
        <Link
          key={n.to}
          to={n.to}
          activeOptions={{ exact: "exact" in n }}
          aria-label={showCompact ? n.label : undefined}
          onClick={() => setOpen(false)}
          className={`group/nav relative z-10 flex items-center rounded-xl border border-transparent py-2.5 text-sm text-sidebar-foreground transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground data-[status=active]:text-sidebar-accent-foreground data-[status=active]:font-semibold ${
            showCompact ? "justify-center px-2" : "gap-3 px-3"
          }`}
        >
          <n.icon className="size-4 shrink-0 text-sidebar-primary transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/nav:scale-110 group-data-[status=active]/nav:scale-105" />
          <span
            className={`overflow-hidden whitespace-nowrap font-medium transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              showCompact ? "w-0 opacity-0" : "flex-1 opacity-100"
            }`}
          >
            {n.label}
          </span>
        </Link>
      );

      if (showCompact) {
        return (
          <Tooltip key={n.to}>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{n.label}</TooltipContent>
          </Tooltip>
        );
      }
      return link;
    });

  return (
    <div className="flex min-h-screen">
      <aside
        className={`hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar backdrop-blur-2xl transition-[width,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:flex ${
          collapsed ? "w-[4.75rem] px-3 py-5" : "w-64 p-5"
        }`}
      >
        <div
          className={`flex items-center ${collapsed ? "flex-col gap-3" : "justify-between gap-2"}`}
        >
          <Logo
            compact={collapsed}
            className="[&_span:last-child]:text-[#F4F0E8] [&_span:last-child_span]:text-[#C6A875]"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? dict.nav.expandSidebar : dict.nav.collapseSidebar}
                aria-expanded={!collapsed}
                className="bb-btn inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-sidebar-border bg-sidebar-accent/80 text-sidebar-foreground hover:border-sidebar-primary/50 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              >
                {collapsed ? (
                  <PanelLeftOpen className="size-4" />
                ) : (
                  <PanelLeftClose className="size-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side={collapsed ? "right" : "bottom"}>
              {collapsed ? dict.nav.expandSidebar : dict.nav.collapseSidebar}
            </TooltipContent>
          </Tooltip>
        </div>

        <nav ref={desktopNavRef} className="relative mt-7 space-y-1.5">
          {indicator && (
            <span
              aria-hidden
              className="pointer-events-none absolute left-0 right-0 rounded-xl border border-sidebar-primary/35 bg-sidebar-accent shadow-xs transition-[transform,height,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                height: indicator.height,
                transform: `translate3d(0, ${indicator.top}px, 0)`,
              }}
            >
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-sidebar-primary transition-all duration-250" />
            </span>
          )}
          {renderNavItems(false)}
        </nav>

        <div
          className={`mt-auto overflow-hidden rounded-2xl border border-sidebar-border bg-[#2B2C30] text-xs text-sidebar-foreground shadow-xs transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            collapsed ? "space-y-2 p-2 text-center" : "space-y-3 p-3.5"
          }`}
        >
          {collapsed ? (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="mx-auto flex size-8 items-center justify-center rounded-lg bg-sidebar-primary/20 font-semibold text-sidebar-primary">
                    {session.name.slice(0, 1).toUpperCase()}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {tf(dict.nav.signedInAs, { name: session.name })}
                </TooltipContent>
              </Tooltip>
              <div className="flex flex-col items-center gap-1.5">
                <LanguageSelector
                  compact
                  side="right"
                  align="end"
                  className="border-sidebar-border bg-sidebar text-[#F4F0E8] hover:border-sidebar-primary/50 hover:bg-sidebar-accent hover:text-[#F4F0E8]"
                />
                <ThemeToggle />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      aria-label={dict.common.signOut}
                      className="bb-btn inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-sidebar-border bg-sidebar text-sidebar-foreground hover:border-destructive/50 hover:bg-destructive/15 hover:text-destructive focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                    >
                      <LogOut className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">{dict.common.signOut}</TooltipContent>
                </Tooltip>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#F4F0E8]">{session.name}</p>
                  <p className="font-medium text-sidebar-primary">{dict.nav.builderWorkspace}</p>
                </div>
                <ThemeToggle />
              </div>
              <LanguageSelector
                side="top"
                align="start"
                className="w-full justify-between border-sidebar-border bg-sidebar text-[#F4F0E8] hover:border-sidebar-primary/50 hover:bg-sidebar-accent hover:text-[#F4F0E8]"
              />
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="bb-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-sidebar-border bg-graphite/60 px-3 py-1.5 text-xs font-medium text-[#F4F0E8] hover:border-destructive/45 hover:bg-destructive/20 hover:text-[#F4F0E8] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              >
                <LogOut className="size-3.5" />
                {dict.common.signOut}
              </button>
            </>
          )}
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm animate-in fade-in-0 duration-200 md:hidden"
          onClick={() => setOpen(false)}
        >
          <aside
            className="flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar p-5 text-sidebar-foreground shadow-2xl animate-in slide-in-from-left duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <Logo className="[&_span:last-child]:text-[#F4F0E8] [&_span:last-child_span]:text-[#C6A875]" />
              <button
                type="button"
                aria-label={dict.common.closeMenu}
                onClick={() => setOpen(false)}
                className="bb-btn rounded-lg p-1.5 text-sidebar-foreground hover:bg-sidebar-accent hover:text-[#F4F0E8]"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav className="mt-8 space-y-1.5">{renderNavItems(true)}</nav>
            <div className="mt-auto space-y-3 rounded-2xl border border-sidebar-border bg-[#2B2C30] p-3.5 text-xs text-sidebar-foreground">
              <div>
                <p className="truncate font-semibold text-[#F4F0E8]">{session.name}</p>
                <p className="font-medium text-sidebar-primary">{dict.nav.builderWorkspace}</p>
              </div>
              <LanguageSelector
                side="top"
                align="start"
                className="w-full justify-between border-sidebar-border bg-sidebar text-[#F4F0E8] hover:border-sidebar-primary/50 hover:bg-sidebar-accent hover:text-[#F4F0E8]"
              />
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="bb-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-sidebar-border bg-graphite/60 px-3 py-1.5 text-xs font-medium text-[#F4F0E8] hover:border-destructive/45 hover:bg-destructive/20"
              >
                <LogOut className="size-3.5" />
                {dict.common.signOut}
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b border-border bg-card/80 px-4 py-3 backdrop-blur-xl md:hidden">
          <button
            type="button"
            aria-label={dict.common.openMenu}
            onClick={() => setOpen(true)}
            className="bb-btn rounded-lg border border-border bg-card p-1.5 text-foreground hover:bg-accent"
          >
            <Menu className="size-5" />
          </button>
          <Logo />
          <div className="ml-auto flex items-center gap-2">
            <LanguageSelector />
            <ThemeToggle />
            <button
              type="button"
              aria-label={dict.common.signOut}
              onClick={() => void handleSignOut()}
              className="bb-btn inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">
          <div key={pathname} className="bb-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
