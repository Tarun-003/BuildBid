import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { Logo } from "@/components/app/Logo";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useRevealOnce } from "@/lib/motion";

export function FooterSection() {
  const { ref, visible } = useRevealOnce<HTMLElement>();
  const { dict } = useI18n();

  return (
    <>
      <section ref={ref} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div
          className={`bb-reveal relative overflow-hidden rounded-3xl border border-[#C6A875]/30 bg-[#202124] px-6 py-14 text-center shadow-xl sm:px-12 sm:py-16 ${
            visible ? "is-visible" : ""
          }`}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_22rem_at_50%_0%,rgba(198,168,117,0.18),transparent_70%)]"
          />
          <div className="relative z-10 mx-auto max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C6A875]">
              {dict.footer.tagline}
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-tight text-[#F4F0E8] sm:text-4xl">
              {dict.footer.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#F4F0E8]/80 sm:text-base">
              {dict.footer.subheading}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Button size="lg" asChild className="bg-[#C6A875] text-[#202124] hover:bg-[#b89863]">
                <Link to="/properties">
                  {dict.footer.exploreUserPortal}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="border-[#F4F0E8]/30 bg-[#414247]/50 text-[#F4F0E8] hover:border-[#C6A875]/65 hover:bg-[#414247]/85 hover:text-[#F4F0E8]"
              >
                <Link to="/register">{dict.footer.createBuilderWorkspace}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-card/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <Logo />
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              {dict.footer.footerBlurb}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            <Link to="/properties" className="transition-colors hover:text-foreground">
              {dict.footer.browseProperties}
            </Link>
            <Link to="/user/auctions" className="transition-colors hover:text-foreground">
              {dict.footer.propertyAuctions}
            </Link>
            <Link to="/user/login" className="transition-colors hover:text-foreground">
              {dict.footer.userSignIn}
            </Link>
            <Link to="/user/register" className="transition-colors hover:text-foreground">
              {dict.footer.userRegister}
            </Link>
            <Link to="/login" className="transition-colors hover:text-foreground">
              {dict.footer.builderClientSignIn}
            </Link>
            <Link to="/register" className="transition-colors hover:text-foreground">
              {dict.footer.registerBuilder}
            </Link>
            <Link to="/activate" className="transition-colors hover:text-foreground">
              {dict.footer.activateClientId}
            </Link>
            <Link
              to="/demo"
              className="font-semibold text-champagne-ink transition-colors hover:underline"
            >
              {dict.nav.sampleDemo}
            </Link>
            <div className="flex items-center gap-2">
              <LanguageSelector side="top" />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
