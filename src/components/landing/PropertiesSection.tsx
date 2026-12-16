import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PropertyCard } from "@/components/marketplace/PropertyCard";
import { formatINR } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { useRevealOnce } from "@/lib/motion";
import { useStore } from "@/lib/store";

export function PropertiesSection() {
  const { ref, visible } = useRevealOnce<HTMLElement>();
  const { publicProperties } = useStore();
  const { dict } = useI18n();
  const featured = publicProperties.slice(0, 3);

  return (
    <section
      id="properties"
      ref={ref}
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6"
    >
      <div
        className={`bb-reveal flex flex-wrap items-end justify-between gap-4 ${
          visible ? "is-visible" : ""
        }`}
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
            {dict.propertiesSection.eyebrow}
          </p>
          <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {dict.propertiesSection.heading}
          </h2>
          <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
            {dict.propertiesSection.subheading}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to="/properties">
            {dict.propertiesSection.browseAll}
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>
      </div>

      {featured.length > 0 ? (
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {featured.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              id: "horizon-08",
              title: "Horizon Heights - Villa 08",
              location: "Sarjapur Road, Bengaluru",
              price: 14800000,
              img: "/site/property-horizon.jpg",
              badge: dict.propertiesSection.fallbackBadgeAvailable,
            },
            {
              id: "skyline-03",
              title: "Skyline Residency - Villa 03",
              location: "Hennur Road, Bengaluru",
              price: 12500000,
              img: "/site/property-skyline.jpg",
              badge: dict.propertiesSection.fallbackBadgeLive,
            },
            {
              id: "aurelia-penthouse-12",
              title: "Aurelia Sky Penthouse — Residence 12",
              location: "Sadashivanagar, Bengaluru",
              price: 26500000,
              img: "/site/hero-villa.jpg",
              badge: dict.propertiesSection.fallbackBadgeUpcoming,
            },
          ].map((item) => (
            <article
              key={item.id}
              className="bb-card-interactive overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <img src={item.img} alt={item.title} className="h-full w-full object-cover" />
                <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-charcoal/85 px-2.5 py-0.5 text-xs font-medium text-ivory">
                  {item.badge}
                </span>
              </div>
              <div className="space-y-3 p-5">
                <h3 className="truncate text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3.5 text-champagne-ink" />
                  {item.location}
                </p>
                <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
                  <span className="font-semibold text-foreground">{formatINR(item.price)}</span>
                  <Link
                    to="/properties/$propertyId"
                    params={{ propertyId: item.id }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-champagne-ink hover:underline"
                  >
                    {dict.propertiesSection.inspectResidence}
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
