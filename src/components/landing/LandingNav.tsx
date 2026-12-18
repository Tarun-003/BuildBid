import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { Logo } from "@/components/app/Logo";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n";
import { useActiveSection } from "@/lib/motion";
import { useStore } from "@/lib/store";

const SECTION_IDS = ["features", "how-it-works", "properties", "auctions", "roles"] as const;

export function LandingNav() {
  const { session } = useStore();
  const { dict, language } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeId = useActiveSection(SECTION_IDS);
  const navRef = useRef<HTMLDivElement | null>(null);
  const [underline, setUnderline] = useState<{ left: number; width: number } | null>(null);

  const sections = [
    { id: "features", label: dict.nav.features },
    { id: "how-it-works", label: dict.nav.howItWorks },
    { id: "properties", label: dict.nav.properties },
    { id: "auctions", label: dict.nav.auctions },
    { id: "roles", label: dict.nav.userRoles },
  ] as const;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const updateUnderline = useCallback(() => {
    const container = navRef.current;
    if (!container) return;
    const btn = container.querySelector<HTMLElement>(`[data-section="${activeId}"]`);
    if (!btn || btn.offsetWidth === 0) {
      setUnderline(null);
      return;
    }
    setUnderline({ left: btn.offsetLeft, width: btn.offsetWidth });
  }, [activeId]);

  useEffect(() => {
    updateUnderline();
    const raf = requestAnimationFrame(updateUnderline);
    window.addEventListener("resize", updateUnderline);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateUnderline);
    };
  }, [updateUnderline, language]);

  const scrollTo = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const portalLink =
    session?.role === "builder"
      ? "/builder/dashboard"
      : session?.role === "client"
        ? "/client/dashboard"
        : session?.role === "user"
          ? "/user/dashboard"
          : "/user/login";

  const darkControlClass =
    "border-[#F4F0E8]/20 bg-[#141518]/45 text-[#F4F0E8] hover:border-[#C6A875]/60 hover:bg-[#141518]/75 hover:text-[#F4F0E8] [&_svg]:text-[#C6A875]";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled
          ? "border-b border-[#C6A875]/20 bg-[#141518]/85 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={dict.common.scrollToTop}
          className="cursor-pointer rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#C6A875]"
        >
          <Logo className="[&_span:last-child]:text-[#F4F0E8] [&_span:last-child_span]:text-[#C6A875]" />
        </button>

        <nav
          ref={navRef}
          aria-label="Landing sections"
          className="relative hidden items-center gap-1 whitespace-nowrap xl:flex"
        >
          {sections.map((s) => {
            const isActive = activeId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-section={s.id}
                onClick={() => scrollTo(s.id)}
                className={`relative cursor-pointer rounded-lg px-3 py-1.5 text-sm transition-colors duration-200 hover:text-[#F4F0E8] ${
                  isActive ? "font-semibold text-[#F4F0E8]" : "text-[#F4F0E8]/75"
                }`}
              >
                {s.label}
              </button>
            );
          })}
          {underline && (
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-1 left-0 h-0.5 rounded-full bg-[#C6A875] transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: underline.width - 16,
                transform: `translate3d(${underline.left + 8}px, 0, 0)`,
              }}
            />
          )}
        </nav>

        <div className="hidden items-center gap-2 whitespace-nowrap xl:flex">
          <LanguageSelector className={darkControlClass} />
          <ThemeToggle className={darkControlClass} />
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="text-[#F4F0E8]/85 hover:bg-white/10 hover:text-[#F4F0E8]"
          >
            <Link to="/properties">{dict.nav.browseProperties}</Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-[#F4F0E8]/80 hover:bg-white/10 hover:text-[#F4F0E8]"
              >
                {dict.nav.portals}
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <Link to="/properties" className="cursor-pointer">
                  {dict.nav.userPortalMarketplace}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/user/login" className="cursor-pointer">
                  {dict.nav.userSignIn}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/user/register" className="cursor-pointer">
                  {dict.nav.createUserAccount}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/login" className="cursor-pointer">
                  {dict.nav.builderClientSignIn}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/register" className="cursor-pointer">
                  {dict.nav.createBuilderWorkspace}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/activate" className="cursor-pointer">
                  {dict.nav.activateClientId}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/demo" className="cursor-pointer font-medium text-champagne-ink">
                  {dict.nav.trySampleDemo}
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {session ? (
            <Button size="sm" asChild className="bg-[#C6A875] text-[#18191c] hover:bg-[#d2b583]">
              <Link to={portalLink}>{dict.nav.openWorkspace}</Link>
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="border-[#F4F0E8]/30 bg-[#141518]/45 text-[#F4F0E8] backdrop-blur-md hover:border-[#C6A875]/75 hover:bg-[#141518]/75 hover:text-[#F4F0E8]"
              >
                <Link to="/user/login">{dict.nav.userSignIn}</Link>
              </Button>
              <Button size="sm" asChild className="bg-[#C6A875] text-[#18191c] hover:bg-[#d2b583]">
                <Link to="/login">{dict.nav.builderClient}</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 xl:hidden">
          <LanguageSelector className="border-[#F4F0E8]/20 bg-[#141518]/55 text-[#F4F0E8] hover:border-[#C6A875]/60 hover:bg-[#141518]/80 hover:text-[#F4F0E8] [&_svg]:text-[#C6A875]" />
          <ThemeToggle className="border-[#F4F0E8]/20 bg-[#141518]/55 text-[#F4F0E8] hover:border-[#C6A875]/60 hover:bg-[#141518]/80 hover:text-[#F4F0E8] [&_svg]:text-[#C6A875]" />
          <button
            type="button"
            aria-label={mobileOpen ? dict.common.closeMenu : dict.common.openMenu}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="bb-btn inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-[#F4F0E8]/25 bg-[#141518]/55 text-[#F4F0E8] backdrop-blur-md hover:border-[#C6A875]/65 hover:bg-[#141518]/80"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile & Tablet Navigation Drawer */}
      <div
        className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] xl:hidden ${
          mobileOpen
            ? "grid-rows-[1fr] border-t border-[#C6A875]/20 opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 bg-[#141518]/92 px-4 backdrop-blur-xl">
          <div className="space-y-1 py-4">
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollTo(s.id)}
                className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition-colors duration-200 hover:bg-white/10 hover:text-[#F4F0E8] ${
                  activeId === s.id
                    ? "bg-white/10 font-semibold text-[#F4F0E8]"
                    : "text-[#F4F0E8]/75"
                }`}
              >
                {s.label}
              </button>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/15 pt-3">
              <Button
                variant="outline"
                size="sm"
                className="col-span-2 border-[#F4F0E8]/25 bg-white/5 text-[#F4F0E8] hover:bg-white/10 hover:text-[#F4F0E8]"
                asChild
              >
                <Link to="/properties" onClick={() => setMobileOpen(false)}>
                  {dict.nav.browseProperties}
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="col-span-2 border-[#C6A875]/40 bg-[#C6A875]/15 text-[#F4F0E8] hover:bg-[#C6A875]/25 hover:text-[#F4F0E8]"
                asChild
              >
                <Link to="/demo" onClick={() => setMobileOpen(false)}>
                  {dict.nav.trySampleDemo}
                </Link>
              </Button>
              {session ? (
                <Button
                  size="sm"
                  className="col-span-2 bg-[#C6A875] text-[#18191c] hover:bg-[#d2b583]"
                  asChild
                >
                  <Link to={portalLink} onClick={() => setMobileOpen(false)}>
                    {dict.nav.openWorkspace}
                  </Link>
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="border-[#F4F0E8]/25 bg-white/5 text-[#F4F0E8] hover:bg-white/10 hover:text-[#F4F0E8]"
                  >
                    <Link to="/user/login" onClick={() => setMobileOpen(false)}>
                      {dict.nav.userSignIn}
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    asChild
                    className="bg-[#C6A875] text-[#18191c] hover:bg-[#d2b583]"
                  >
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      {dict.nav.builderClient}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
