import { useI18n } from "@/lib/i18n";
import { useRevealOnce } from "@/lib/motion";

export function HowItWorksSection() {
  const { ref, visible } = useRevealOnce<HTMLElement>();
  const { dict } = useI18n();

  return (
    <section
      id="how-it-works"
      ref={ref}
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6"
    >
      <div className="rounded-3xl border border-border bg-card/65 p-7 backdrop-blur-xl sm:p-10 lg:p-12">
        <div className={`bb-reveal max-w-2xl ${visible ? "is-visible" : ""}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
            {dict.howItWorks.eyebrow}
          </p>
          <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {dict.howItWorks.heading}
          </h2>
          <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
            {dict.howItWorks.subheading}
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {dict.howItWorks.steps.map((s, i) => (
            <div
              key={s.step}
              className={`bb-reveal relative rounded-2xl border border-border/80 bg-background/60 p-5 ${
                visible ? "is-visible" : ""
              }`}
              style={{ transitionDelay: visible ? `${90 + i * 80}ms` : "0ms" }}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold tracking-widest text-champagne-ink">
                  {dict.howItWorks.stepPrefix} {s.step}
                </span>
                <span className="ml-3 h-px flex-1 bg-gradient-to-r from-gold/45 to-transparent" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
