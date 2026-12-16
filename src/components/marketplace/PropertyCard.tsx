import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BadgeCheck,
  BedDouble,
  Building2,
  Gavel,
  Heart,
  MapPin,
  Maximize2,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/construction";
import { displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import type { MarketplaceProperty } from "@/lib/marketplace";
import { useStore } from "@/lib/store";

function availabilityTone(a: MarketplaceProperty["availability"]) {
  if (a === "Available" || a === "Auction Live") return "success" as const;
  if (a === "Upcoming Auction") return "warning" as const;
  return "muted" as const;
}

export function PropertyCard({
  property,
  distanceKm = null,
}: {
  property: MarketplaceProperty;
  distanceKm?: number | null;
}) {
  const { session, userProfile, toggleFavoriteProperty } = useStore();
  const { dict, tf, translateEnum, translateError } = useI18n();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);
  const [favBusy, setFavBusy] = useState(false);

  const isUser = session?.role === "user" && Boolean(userProfile);
  const isFavorited = Boolean(userProfile?.favorites.includes(property.id));

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUser) {
      toast.info(dict.marketplace.signInToFavoriteToast, {
        action: {
          label: dict.nav.userSignIn,
          onClick: () => void navigate({ to: "/user/login" }),
        },
      });
      return;
    }
    if (favBusy) return;
    setFavBusy(true);
    try {
      const res = await toggleFavoriteProperty(property.id);
      toast.success(
        res.saved ? dict.marketplace.savedFavoriteToast : dict.marketplace.removedFavoriteToast,
      );
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setFavBusy(false);
    }
  };

  return (
    <article className="bb-card-interactive group flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <Link
          to="/properties/$propertyId"
          params={{ propertyId: property.id }}
          className="block h-full w-full"
        >
          {imgFailed ? (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-charcoal/20 via-champagne/10 to-secondary">
              <Building2 className="size-12 text-muted-foreground/40" />
            </div>
          ) : (
            <img
              src={property.coverImage}
              alt={property.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            />
          )}
        </Link>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <StatusBadge tone={availabilityTone(property.availability)}>
            {translateEnum("propertyAvailabilities", property.availability)}
          </StatusBadge>
          {property.isCompletedBuild && (
            <span className="inline-flex items-center gap-1 rounded-full border border-champagne/40 bg-charcoal/85 px-2.5 py-0.5 text-[11px] font-medium text-champagne backdrop-blur-md">
              <BadgeCheck className="size-3" />
              {dict.marketplace.completedBuild}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => void handleToggleFavorite(e)}
          disabled={favBusy}
          aria-label={
            isFavorited
              ? `${dict.marketplace.removedFavoriteToast}: ${property.title}`
              : `${dict.propertyDetail.saveFavourite}: ${property.title}`
          }
          className={`bb-btn absolute right-3 top-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
            isFavorited
              ? "border-champagne bg-champagne text-charcoal"
              : "border-white/25 bg-charcoal/75 text-white hover:border-champagne/70 hover:text-champagne"
          }`}
        >
          <Heart className={`size-4 ${isFavorited ? "fill-current" : ""}`} />
        </button>

        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-stone-100">
          <span className="rounded-full border border-white/20 bg-black/55 px-2.5 py-0.5 font-medium backdrop-blur-md">
            {translateEnum("propertyTypes", property.propertyType)}
          </span>
          {property.videos.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2 py-0.5 backdrop-blur-md">
              <Video className="size-3 text-champagne" />
              {dict.marketplace.videoBadge}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col space-y-3 p-5">
        <div className="min-w-0">
          <Link
            to="/properties/$propertyId"
            params={{ propertyId: property.id }}
            className="block truncate text-lg font-semibold text-foreground transition-colors group-hover:text-champagne-ink"
          >
            {property.title}
          </Link>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0 text-champagne-ink" />
            <span className="truncate">{displayAddress(property)}</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {dict.marketplace.byBuilder}{" "}
            <span className="font-medium text-foreground/85">{property.builderName}</span>
            {distanceKm !== null &&
              ` · ${tf(dict.marketplace.kmAway, { km: distanceKm.toFixed(1) })}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/50 px-2 py-1">
            <BedDouble className="size-3.5 text-champagne-ink" />
            {tf(dict.marketplace.bhkUnit, { n: property.bhk })}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/50 px-2 py-1">
            <Maximize2 className="size-3.5 text-champagne-ink" />
            {property.areaSqFt.toLocaleString("en-IN")} {dict.marketplace.sqFt}
          </span>
          <span className="rounded-lg border border-border bg-secondary/50 px-2 py-1">
            {translateEnum("propertyFurnishings", property.furnishing)}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-border pt-3.5">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {property.auctionId
                ? dict.marketplace.startingGuidePrice
                : dict.marketplace.sellingPrice}
            </p>
            <p className="text-lg font-bold tracking-tight text-foreground">
              {formatINR(property.price)}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {property.auctionId && (
              <Button size="sm" variant="outline" asChild>
                <Link to="/user/auctions/$auctionId" params={{ auctionId: property.auctionId }}>
                  <Gavel className="size-3.5" />
                  {dict.marketplace.auctionBtn}
                </Link>
              </Button>
            )}
            <Button size="sm" asChild>
              <Link to="/properties/$propertyId" params={{ propertyId: property.id }}>
                {dict.marketplace.inspectBtn}
                <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
