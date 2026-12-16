import {
  BadgeCheck,
  CalendarClock,
  FileSignature,
  Gavel,
  Palette,
  ShieldAlert,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useRevealOnce } from "@/lib/motion";

const FEATURE_ICONS = [
  CalendarClock,
  BadgeCheck,
  Gavel,
  ShieldAlert,
  Palette,
  FileSignature,
] as const;

export function FeaturesSection() {
  const { ref, visible } = useRevealOnce<HTMLElement>();
  const { dict } = useI18n();

  return (
    <section id="features" ref={ref} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
      <div className={`bb-reveal max-w-2xl ${visible ? "is-visible" : ""}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
          {dict.features.eyebrow}
        </p>
        <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {dict.features.heading}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {dict.features.subheading}
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {dict.features.items.map((f, i) => {
          const Icon = FEATURE_ICONS[i] ?? BadgeCheck;
          return (
            <article
              key={i}
              className={`bb-reveal bb-feature-card rounded-2xl border border-border bg-card p-6 ${
                visible ? "is-visible" : ""
              }`}
              style={{ transitionDelay: visible ? `${i * 65}ms` : "0ms" }}
            >
              <span className="bb-feature-icon inline-flex size-11 items-center justify-center rounded-xl border border-border bg-secondary/80 text-charcoal dark:text-champagne">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
