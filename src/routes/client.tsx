import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { Logo } from "@/components/app/Logo";
import { NotSignedIn, PortalLoading } from "@/components/app/NotSignedIn";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/client")({
  head: () => ({
    meta: [
      { title: "Client Portal — BuildBid" },
      { name: "description", content: "Your builds and auctions." },
      { property: "og:title", content: "Client Portal — BuildBid" },
      { property: "og:description", content: "Your builds and auctions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientPortal,
});

function ClientPortal() {
  const { session, clients, signOut, isLoading } = useStore();
  const { dict, language } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const clientNav = [
    { to: "/client/dashboard", label: dict.nav.dashboard, exact: true },
    { to: "/client/project", label: dict.nav.myConstructionProject, exact: false },
    { to: "/client/payments", label: dict.nav.paymentsInvoices, exact: false },
    { to: "/client/auctions", label: dict.nav.homesOpenForBidding, exact: false },
  ] as const;

  const me =
    session?.role === "client" ? clients.find((c) => c.clientId === session.clientId) : undefined;

  const updateIndicator = useCallback(() => {
    const el = navRef.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>('a[data-status="active"]');
    if (!active || active.offsetWidth === 0) {
      setIndicator(null);
      return;
    }
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  }, []);

  useEffect(() => {
    updateIndicator();
    const raf = requestAnimationFrame(updateIndicator);
    const el = navRef.current;
    let ro: ResizeObserver | undefined;
    if (el && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateIndicator);
      ro.observe(el);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [pathname, updateIndicator, me, language]);

  if (isLoading && !me) return <PortalLoading role="Client" />;
  if (!me) return <NotSignedIn role="Client" />;

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/login", replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-card/80 backdrop-blur-2xl">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5">
          <Logo />
          <div className="flex min-w-0 items-center gap-2">
            <span className="glass-pill hidden min-w-0 truncate rounded-full px-3 py-1 text-right text-xs sm:inline-block sm:text-sm">
              <b className="text-foreground">{me.name}</b>{" "}
              <span className="font-mono text-champagne-ink">{me.clientId}</span>
            </span>
            <LanguageSelector />
            <ThemeToggle />
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  aria-label={dict.common.signOut}
                  className="bb-btn inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <LogOut className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{dict.common.signOut}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </header>
      <nav className="border-b border-border bg-card/55 backdrop-blur-xl">
        <div
          ref={navRef}
          className="relative mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 whitespace-nowrap"
        >
          {clientNav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.exact }}
              className="relative rounded-t-lg px-3.5 py-2.5 text-sm text-muted-foreground transition-colors duration-200 hover:bg-accent/50 hover:text-foreground data-[status=active]:font-semibold data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
          {indicator && (
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-primary transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: indicator.width,
                transform: `translate3d(${indicator.left}px, 0, 0)`,
              }}
            />
          )}
        </div>
      </nav>
      <main className="mx-auto max-w-5xl p-4 md:p-8">
        <div key={pathname} className="bb-page-enter">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
