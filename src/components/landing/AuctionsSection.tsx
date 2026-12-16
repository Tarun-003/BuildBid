import { Link } from "@tanstack/react-router";
import { BadgeCheck, Droplets, FileCheck2, Gavel, Layers, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { STANDARD_SPECS } from "@/lib/auction";
import { formatINR } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { useRevealOnce } from "@/lib/motion";

export function AuctionsSection() {
  const { ref, visible } = useRevealOnce<HTMLElement>();
  const { dict, tf, translateEnum } = useI18n();

  return (
    <section id="auctions" ref={ref} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Left: Editorial Architectural Copy */}
        <div className={`bb-reveal space-y-5 ${visible ? "is-visible" : ""}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
            {dict.auctionsSection.eyebrow}
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {dict.auctionsSection.heading}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {dict.auctionsSection.subheading}
          </p>

          <ul className="space-y-3 pt-1 text-sm">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-charcoal dark:text-champagne">
                <ShieldCheck className="size-3.5" />
              </span>
              <span>
                <b className="text-foreground">{dict.auctionsSection.bullet1Title}</b>{" "}
                {dict.auctionsSection.bullet1Body}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-charcoal dark:text-champagne">
                <Gavel className="size-3.5" />
              </span>
              <span>
                <b className="text-foreground">{dict.auctionsSection.bullet2Title}</b>{" "}
                {dict.auctionsSection.bullet2Body}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-charcoal dark:text-champagne">
                <FileCheck2 className="size-3.5" />
              </span>
              <span>
                <b className="text-foreground">{dict.auctionsSection.bullet3Title}</b>{" "}
                {dict.auctionsSection.bullet3Body}
              </span>
            </li>
          </ul>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild>
              <Link to="/user/auctions">{dict.auctionsSection.exploreAuctions}</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/user/register">{dict.auctionsSection.createUserAccount}</Link>
            </Button>
          </div>
        </div>

        {/* Right: Passport + Auction Preview Card */}
        <div
          className={`bb-reveal bb-card-interactive group/photo overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-lg ${
            visible ? "is-visible" : ""
          }`}
          style={{ transitionDelay: visible ? "120ms" : "0ms" }}
        >
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border">
            <img
              src="/site/property-skyline.jpg"
              alt="Skyline Residency villa featured in BuildBid Auction and Quality Inspection Room"
              loading="lazy"
              width={1200}
              height={800}
              className={`bb-reveal-image bb-img-zoom h-full w-full object-cover ${
                visible ? "is-visible" : ""
              }`}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-champagne/40 bg-charcoal/85 px-2.5 py-1 text-xs font-medium text-champagne backdrop-blur-md">
              <BadgeCheck className="size-3.5" />
              {dict.auctionsSection.passportLabel}
            </span>
            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
              <div>
                <p className="text-sm font-semibold">Skyline Residency - Villa 03</p>
                <p className="text-xs text-stone-200">
                  Hennur Road, Bengaluru · {dict.auctionsSection.liveOpenBidding}
                </p>
              </div>
              <StatusBadge tone="success">{dict.auctionsSection.reserveProtected}</StatusBadge>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Layers className="size-3.5 text-champagne-ink" />
                {dict.auctionsSection.structuralGrade}
              </p>
              <p className="mt-1 text-xs font-semibold text-foreground">
                {STANDARD_SPECS.concrete}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{STANDARD_SPECS.steel}</p>
            </div>
            <div className="rounded-xl border border-border bg-background/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Droplets className="size-3.5 text-champagne-ink" />
                {dict.auctionsSection.waterproofingAndBase}
              </p>
              <p className="mt-1 text-xs font-semibold text-success">
                {translateEnum(
                  "waterproofingResults",
                  STANDARD_SPECS.waterproofing[0]?.result ?? "",
                )}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {tf(dict.auctionsSection.startingBase, { price: formatINR(12500000) })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
