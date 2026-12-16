import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  BadgeCheck,
  Building2,
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldAlert,
  UserRound,
  X,
} from "lucide-react";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { Logo } from "@/components/app/Logo";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n";
import { isUserAuctionEligible } from "@/lib/marketplace";
import { useStore } from "@/lib/store";

export function UserPortalShell({ children }: { children: ReactNode }) {
  const { session, userProfile, signOut } = useStore();
  const { dict, tf } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);

  const userNav = [
    { to: "/properties" as const, label: dict.nav.browseProperties, icon: Building2 },
    { to: "/user/auctions" as const, label: dict.nav.propertyAuctions, icon: Gavel },
    { to: "/user/dashboard" as const, label: dict.nav.myDashboard, icon: LayoutDashboard },
  ] as const;

  const isUser = session?.role === "user" && Boolean(userProfile);
  const eligible = isUserAuctionEligible(userProfile);

  const handleSignOut = async () => {
    await signOut();
    setMobileOpen(false);
    void navigate({ to: "/user/login", replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Logo />
            </Link>

            <nav aria-label="User Portal Navigation" className="hidden items-center gap-1 md:flex">
              {userNav.map((item) => {
                const active =
                  item.to === "/properties"
                    ? pathname === "/properties" ||
                      pathname.startsWith("/properties/") ||
                      pathname === "/user"
                    : pathname === item.to || pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors duration-200 ${
                      active
                        ? "bg-champagne/15 font-semibold text-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    }`}
                  >
                    <item.icon
                      className={`size-3.5 ${active ? "text-champagne-ink" : "text-muted-foreground"}`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <LanguageSelector />
            <ThemeToggle />
            {isUser && userProfile ? (
              <>
                <Link
                  to="/user/dashboard"
                  className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs"
                >
                  <span className="font-semibold text-foreground">{userProfile.name}</span>
                  {eligible ? (
                    <span className="inline-flex items-center gap-1 font-medium text-success">
                      <BadgeCheck className="size-3.5" />
                      {dict.nav.auctionVerified}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-champagne-ink">
                      <ShieldAlert className="size-3.5" />
                      {userProfile.kycStatus === "Pending Review"
                        ? dict.nav.verificationPending
                        : dict.nav.verifyToBid}
                    </span>
                  )}
                </Link>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      aria-label={dict.common.signOut}
                      className="bb-btn inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                    >
                      <LogOut className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{dict.common.signOut}</TooltipContent>
                </Tooltip>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/user/login">
                    <UserRound className="size-3.5" />
                    {dict.nav.userSignIn}
                  </Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to="/user/register">{dict.nav.createUserAccount}</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <LanguageSelector />
            <ThemeToggle />
            <button
              type="button"
              aria-label={mobileOpen ? dict.common.closeMenu : dict.common.openMenu}
              onClick={() => setMobileOpen((v) => !v)}
              className="bb-btn inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-foreground"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-card/95 px-4 py-4 backdrop-blur-xl md:hidden">
            <div className="space-y-1">
              {userNav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-accent"
                >
                  <item.icon className="size-4 text-champagne-ink" />
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
              {isUser && userProfile ? (
                <>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/user/dashboard" onClick={() => setMobileOpen(false)}>
                      {tf(dict.nav.profilePossessive, {
                        name: userProfile.name.split(" ")[0] ?? userProfile.name,
                      })}
                    </Link>
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => void handleSignOut()}>
                    {dict.common.signOut}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/user/login" onClick={() => setMobileOpen(false)}>
                      {dict.nav.userSignIn}
                    </Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link to="/user/register" onClick={() => setMobileOpen(false)}>
                      {dict.common.register}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8">
        <div key={pathname} className="bb-page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}
