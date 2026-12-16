import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Gavel, Map as MapIcon, ShieldCheck } from "lucide-react";
import { AuctionCard } from "@/components/auction/AuctionCard";
import { useNow } from "@/components/auction/useNow";
import { GoogleMapCanvas, type MapMarkerItem } from "@/components/maps/GoogleMapCanvas";
import { UserPortalShell } from "@/components/marketplace/UserPortalShell";
import { Button } from "@/components/ui/button";
import { effectiveStatus } from "@/lib/auction";
import { displayAddress, hasValidCoordinates } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { isUserAuctionEligible } from "@/lib/marketplace";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/user/auctions/")({
  head: () => ({
    meta: [
      { title: "Property Auctions — BuildBid User Portal" },
      {
        name: "description",
        content: "Explore active and upcoming verified property auctions on BuildBid.",
      },
    ],
  }),
  component: UserAuctionsPage,
});

function UserAuctionsPage() {
  const { publicAuctions, auctions, session, userProfile } = useStore();
  const { dict } = useI18n();
  const now = useNow();
  const [filter, setFilter] = useState<"all" | "Live" | "Upcoming" | "Ended">("all");
  const [showMap, setShowMap] = useState(false);

  const list = auctions.length > 0 && session?.role === "user" ? auctions : publicAuctions;
  const eligible = isUserAuctionEligible(userProfile);

  const filtered = useMemo(() => {
    return list.filter((a) => {
      if (filter === "all") return true;
      const st = now === null ? a.status : effectiveStatus(a, now);
      if (filter === "Ended") return st === "Ended" || st === "Reserved";
      return st === filter;
    });
  }, [list, filter, now]);

  const markers: MapMarkerItem[] = useMemo(
    () =>
      filtered
        .filter((a) => hasValidCoordinates(a))
        .map((a) => ({
          id: a.id,
          title: a.title,
          subtitle: displayAddress(a),
          lat: a.lat!,
          lng: a.lng!,
        })),
    [filtered],
  );

  return (
    <UserPortalShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
              {dict.userAuctions.eyebrow}
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-foreground">
              {dict.userAuctions.heading}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{dict.userAuctions.subheading}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setShowMap((v) => !v)}>
              <MapIcon className="size-4" />
              {showMap ? dict.userAuctions.hideMap : dict.userAuctions.mapView}
            </Button>
            {session?.role === "user" ? (
              <Button variant={eligible ? "outline" : "default"} asChild>
                <Link to="/user/dashboard">
                  {eligible ? (
                    <>
                      <BadgeCheck className="size-4 text-success" />
                      {dict.userAuctions.verifiedToBid}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="size-4" />
                      {dict.userAuctions.verifyAuctionEligibility}
                    </>
                  )}
                </Link>
              </Button>
            ) : (
              <Button asChild>
                <Link to="/user/login">{dict.userAuctions.signInToBid}</Link>
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", dict.userAuctions.allAuctions],
              ["Live", dict.userAuctions.liveNow],
              ["Upcoming", dict.userAuctions.upcoming],
              ["Ended", dict.userAuctions.closedReserved],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                filter === val
                  ? "border-champagne bg-champagne text-charcoal"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {showMap && markers.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-4">
            <GoogleMapCanvas markers={markers} address="Auction Properties" heightClass="h-72" />
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/70 p-12 text-center">
            <Gavel className="mx-auto size-10 text-champagne-ink/80" />
            <h2 className="mt-3 text-lg font-semibold text-foreground">
              {dict.userAuctions.noAuctionsTitle}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{dict.userAuctions.noAuctionsDesc}</p>
            <Button variant="outline" className="mt-4" asChild>
              <Link to="/properties">{dict.userDashboard.browseProperties}</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a) => (
              <AuctionCard key={a.id} a={a} now={now} to="user" />
            ))}
          </div>
        )}
      </div>
    </UserPortalShell>
  );
}
