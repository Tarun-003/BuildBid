import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Home, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useRevealOnce } from "@/lib/motion";

const ROLE_META = [
  { icon: Building2, to: "/register" as const, variant: "default" as const },
  { icon: Home, to: "/activate" as const, variant: "outline" as const },
  { icon: UserRound, to: "/properties" as const, variant: "outline" as const },
] as const;

export function RolesSection() {
  const { ref, visible } = useRevealOnce<HTMLElement>();
  const { dict } = useI18n();

  return (
    <section id="roles" ref={ref} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
      <div className={`bb-reveal max-w-2xl ${visible ? "is-visible" : ""}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
          {dict.rolesSection.eyebrow}
        </p>
        <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {dict.rolesSection.heading}
        </h2>
        <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
          {dict.rolesSection.subheading}
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {dict.rolesSection.roles.map((r, i) => {
          const meta = ROLE_META[i] ?? ROLE_META[0];
          const Icon = meta.icon;
          return (
            <div
              key={meta.to}
              className={`bb-reveal bb-feature-card flex flex-col rounded-2xl border border-border bg-card p-6 ${
                visible ? "is-visible" : ""
              }`}
              style={{ transitionDelay: visible ? `${80 + i * 80}ms` : "0ms" }}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="bb-feature-icon inline-flex size-11 items-center justify-center rounded-xl border border-border bg-secondary/80 text-charcoal dark:text-champagne">
                  <Icon className="size-5" />
                </span>
                <span className="rounded-full border border-champagne/40 bg-champagne/15 px-2.5 py-0.5 text-[11px] font-medium text-champagne-ink">
                  {r.badge}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-foreground">{r.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {r.description}
              </p>
              <Button variant={meta.variant} className="mt-6 w-full justify-between" asChild>
                <Link to={meta.to}>
                  {r.cta}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
