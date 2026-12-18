import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Copy,
  FlaskConical,
  Gavel,
  HardHat,
  KeyRound,
  Layers,
  Loader2,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { Logo } from "@/components/app/Logo";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  SAMPLE_DEMO_PERSONAS,
  SAMPLE_PENDING_CLIENT,
  type DemoPersona,
  type DemoPersonaId,
} from "@/lib/demo";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Sample Demo — BuildBid" },
      {
        name: "description",
        content:
          "Launch interactive BuildBid sample demos across Builder, Custom Build Client, Auction Bidder, and User Portal workspaces.",
      },
    ],
  }),
  component: SampleDemoPage,
});

function SampleDemoPage() {
  const { signIn } = useStore();
  const { dict, translateError } = useI18n();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<DemoPersonaId | null>(null);
  const [copiedId, setCopiedId] = useState<DemoPersonaId | null>(null);

  const cards = [
    {
      persona: SAMPLE_DEMO_PERSONAS.builder,
      copy: dict.demo.personas.builder,
      icon: Building2,
    },
    {
      persona: SAMPLE_DEMO_PERSONAS["client-build"],
      copy: dict.demo.personas.clientBuild,
      icon: HardHat,
    },
    {
      persona: SAMPLE_DEMO_PERSONAS["client-bidder"],
      copy: dict.demo.personas.clientBidder,
      icon: Gavel,
    },
    {
      persona: SAMPLE_DEMO_PERSONAS.user,
      copy: dict.demo.personas.user,
      icon: UserRound,
    },
  ] as const;

  const publicTours = [
    {
      key: "marketplace",
      to: "/properties" as const,
      title: dict.demo.tourMarketplaceTitle,
      desc: dict.demo.tourMarketplaceDesc,
      icon: Building2,
    },
    {
      key: "passport",
      to: "/properties/$propertyId" as const,
      params: { propertyId: "horizon-08" },
      title: dict.demo.tourPassportTitle,
      desc: dict.demo.tourPassportDesc,
      icon: ShieldCheck,
    },
    {
      key: "auctions",
      to: "/user/auctions" as const,
      title: dict.demo.tourAuctionsTitle,
      desc: dict.demo.tourAuctionsDesc,
      icon: Gavel,
    },
    {
      key: "activate",
      to: "/activate" as const,
      search: {
        clientId: SAMPLE_PENDING_CLIENT.clientId,
        code: SAMPLE_PENDING_CLIENT.activationCode,
      },
      title: dict.demo.tourActivateTitle,
      desc: dict.demo.tourActivateDesc,
      icon: KeyRound,
    },
  ];

  const handleLaunch = async (persona: DemoPersona) => {
    setBusyId(persona.id);
    try {
      const options =
        persona.role === "user"
          ? { expectedRole: "user" as const }
          : { disallowRole: "user" as const };
      await signIn(persona.email, persona.password, options);
      void navigate({ to: persona.redirectTo });
    } catch (error) {
      toast.error(translateError(error, dict.errors["Could not sign in."]));
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyCredentials = async (persona: DemoPersona) => {
    const lines = [
      `${persona.name}`,
      ...(persona.refCode ? [`${dict.demo.idLabel}: ${persona.refCode}`] : []),
      `${dict.demo.emailLabel}: ${persona.email}`,
      `${dict.demo.passwordLabel}: ${persona.password}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedId(persona.id);
      toast.success(dict.demo.copiedCredentials);
      setTimeout(() => setCopiedId((prev) => (prev === persona.id ? null : prev)), 1800);
    } catch {
      toast.error(dict.demo.copyCredentials);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Logo />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSelector />
            <ThemeToggle />
            <Button variant="outline" size="sm" asChild>
              <Link to="/">
                <ArrowLeft className="size-3.5" />
                {dict.demo.backToHome}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="bb-fade-up max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/40 bg-champagne/12 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-champagne-ink">
            <FlaskConical className="size-3.5" />
            {dict.demo.eyebrow}
          </span>
          <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {dict.demo.heading}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {dict.demo.subheading}
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {cards.map(({ persona, copy, icon: Icon }) => {
            const isBusy = busyId === persona.id;
            const isCopied = copiedId === persona.id;
            return (
              <article
                key={persona.id}
                className="glass-panel flex flex-col justify-between rounded-2xl border border-border p-6 transition-all duration-200 hover:border-champagne/45"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/80 text-charcoal dark:text-champagne">
                        <Icon className="size-5" />
                      </span>
                      <div>
                        <span className="inline-block rounded-full border border-champagne/35 bg-champagne/12 px-2.5 py-0.5 text-[11px] font-medium text-champagne-ink">
                          {copy.badge}
                        </span>
                        <h2 className="mt-1 text-lg font-semibold text-foreground">{copy.title}</h2>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {copy.description}
                  </p>

                  <ul className="mt-4 space-y-1.5 text-xs text-foreground/85">
                    {copy.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Check className="size-3.5 shrink-0 text-champagne-ink" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 space-y-3 border-t border-border pt-4">
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-foreground">
                        {persona.name}
                        {persona.refCode ? (
                          <span className="ml-2 font-mono text-[11px] font-normal text-champagne-ink">
                            {persona.refCode}
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {dict.demo.emailLabel}: {persona.email}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {dict.demo.passwordLabel}: {persona.password}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={dict.demo.copyCredentials}
                      onClick={() => void handleCopyCredentials(persona)}
                      className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                    >
                      {isCopied ? (
                        <Check className="size-3.5 text-success" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                  </div>

                  <Button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => void handleLaunch(persona)}
                    className="w-full justify-between"
                  >
                    <span>{isBusy ? dict.demo.launching : dict.demo.launchBtn}</span>
                    {isBusy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ArrowRight className="size-4" />
                    )}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-champagne/30 bg-champagne/8 px-5 py-4">
          <Layers className="mt-0.5 size-4 shrink-0 text-champagne-ink" />
          <div className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            <span className="font-semibold text-foreground">{dict.demo.tabTipTitle}: </span>
            {dict.demo.tabTipBody}
          </div>
        </div>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {dict.demo.publicToursHeading}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{dict.demo.publicToursSubheading}</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {publicTours.map((tour) => {
              const Icon = tour.icon;
              const content = (
                <>
                  <div>
                    <span className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-secondary/80 text-champagne-ink">
                      <Icon className="size-4" />
                    </span>
                    <h3 className="mt-3 text-sm font-semibold text-foreground">{tour.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {tour.desc}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-champagne-ink group-hover:underline">
                    {dict.common.details}
                    <ArrowRight className="size-3.5" />
                  </span>
                </>
              );
              const cardClass =
                "bb-card-interactive group flex flex-col justify-between rounded-2xl border border-border bg-card p-5";
              if (tour.to === "/properties/$propertyId") {
                return (
                  <Link key={tour.key} to={tour.to} params={tour.params} className={cardClass}>
                    {content}
                  </Link>
                );
              }
              if (tour.to === "/activate") {
                return (
                  <Link
                    key={tour.key}
                    to={tour.to}
                    search={tour.search as Record<string, string>}
                    className={cardClass}
                  >
                    {content}
                  </Link>
                );
              }
              return (
                <Link key={tour.key} to={tour.to} className={cardClass}>
                  {content}
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
