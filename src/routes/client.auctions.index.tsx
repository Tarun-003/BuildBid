import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Map as MapIcon, MapPin, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AuctionCard } from "@/components/auction/AuctionCard";
import { useNow } from "@/components/auction/useNow";
import { GoogleMapCanvas, type MapMarkerItem } from "@/components/maps/GoogleMapCanvas";
import {
  displayAddress,
  fetchPlaceSuggestions,
  filterListingsByLocation,
  geocodeWithBrowserApi,
  hasValidCoordinates,
  type Coordinates,
  type PlaceSuggestionItem,
} from "@/lib/google-maps";
import { formatINR } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/client/auctions/")({
  head: () => ({
    meta: [
      { title: "Homes Open for Bidding — BuildBid" },
      { name: "description", content: "Verified completed homes open for live bidding." },
      { property: "og:title", content: "Homes Open for Bidding — BuildBid" },
      { property: "og:description", content: "Verified completed homes open for live bidding." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OpenHomes,
});

function OpenHomes() {
  const { auctions, geocodeAddress } = useStore();
  const { dict, tf } = useI18n();
  const navigate = useNavigate();
  const now = useNow();

  const radiusOptions = [
    { value: "all", label: dict.marketplace.anyDistance },
    { value: "5", label: tf(dict.marketplace.withinKm, { km: 5 }) },
    { value: "10", label: tf(dict.marketplace.withinKm, { km: 10 }) },
    { value: "25", label: tf(dict.marketplace.withinKm, { km: 25 }) },
    { value: "50", label: tf(dict.marketplace.withinKm, { km: 50 }) },
  ] as const;

  const [query, setQuery] = useState("");
  const [center, setCenter] = useState<Coordinates | null>(null);
  const [radius, setRadius] = useState<string>("all");
  const [showMap, setShowMap] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceSuggestionItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!showSuggestions || trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void fetchPlaceSuggestions(trimmed).then((items) => {
        if (!cancelled) setSuggestions(items);
      });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, showSuggestions]);

  const handleSelectSuggestion = async (item: PlaceSuggestionItem) => {
    setShowSuggestions(false);
    setSuggestions([]);
    try {
      const details = await item.select();
      setQuery(details.formattedAddress);
      if (typeof details.lat === "number" && typeof details.lng === "number") {
        setCenter({ lat: details.lat, lng: details.lng });
        if (radius === "all") setRadius("25");
      }
    } catch {
      setQuery(item.fullText);
    }
  };

  const handleGeocodeSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setCenter(null);
      return;
    }
    const clientRes = await geocodeWithBrowserApi({ address: trimmed });
    if (clientRes) {
      setCenter({ lat: clientRes.lat, lng: clientRes.lng });
      if (radius === "all") setRadius("25");
      return;
    }
    try {
      const serverRes = await geocodeAddress(trimmed);
      if (serverRes.result) {
        setCenter({ lat: serverRes.result.lat, lng: serverRes.result.lng });
        if (radius === "all") setRadius("25");
        return;
      }
    } catch {
      // Fall back to text search cleanly
    }
    setCenter(null);
  };

  const radiusKm = radius === "all" ? null : Number(radius);

  const filtered = useMemo(
    () =>
      filterListingsByLocation(auctions, {
        query,
        center,
        radiusKm,
      }),
    [auctions, query, center, radiusKm],
  );

  const mapMarkers: MapMarkerItem[] = useMemo(
    () =>
      filtered
        .filter(({ item }) => hasValidCoordinates(item))
        .map(({ item }) => ({
          id: item.id,
          title: item.title,
          subtitle: displayAddress(item),
          lat: item.lat!,
          lng: item.lng!,
          active: selectedId === item.id,
          onClick: () => setSelectedId(item.id),
        })),
    [filtered, selectedId],
  );

  const selectedListing = filtered.find(({ item }) => item.id === selectedId)?.item;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{dict.client.openHomesTitle}</h1>
          <p className="text-sm text-muted-foreground">{dict.client.openHomesSubtitle}</p>
        </div>
        <Button
          type="button"
          variant={showMap ? "default" : "outline"}
          onClick={() => setShowMap((v) => !v)}
        >
          <MapIcon className="size-4" />
          {showMap ? dict.marketplace.hideMapView : dict.marketplace.exploreOnMap}
        </Button>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              autoComplete="off"
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setShowSuggestions(true);
                setQuery(e.target.value);
                if (!e.target.value.trim()) setCenter(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setShowSuggestions(false);
                  void handleGeocodeSearch();
                }
              }}
              placeholder={dict.client.searchAreaPlaceholder}
              aria-label={dict.client.searchAreaPlaceholder}
              className="pl-9 pr-8"
            />
            {showSuggestions && suggestions.length > 0 && (
              <ul
                role="listbox"
                aria-label="Location suggestions"
                className="absolute left-0 right-0 top-full z-40 mt-1 max-h-56 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg"
              >
                {suggestions.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        void handleSelectSuggestion(item);
                      }}
                      className="flex w-full cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent"
                    >
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-champagne-ink" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground">
                          {item.primaryText}
                        </span>
                        {item.secondaryText && (
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {item.secondaryText}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {query && (
              <button
                type="button"
                aria-label={dict.common.reset}
                onClick={() => {
                  setQuery("");
                  setCenter(null);
                  setRadius("all");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <Select
            value={radius}
            onValueChange={(v) => {
              if (v !== "all" && !center && query.trim()) {
                void handleGeocodeSearch();
              } else if (v !== "all" && !center && !query.trim()) {
                toast.info(dict.client.enterRefLocationToast);
              }
              setRadius(v);
            }}
          >
            <SelectTrigger aria-label={dict.marketplace.anyDistance}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {radiusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button type="button" variant="outline" onClick={() => void handleGeocodeSearch()}>
            <MapPin className="size-4" />
            {dict.client.searchAreaBtn}
          </Button>
        </div>
        {center && (
          <p className="mt-2 text-xs text-muted-foreground">
            {dict.client.filteringNear}{" "}
            <span className="font-mono text-foreground">
              {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
            </span>{" "}
            {radiusKm
              ? tf(dict.marketplace.withinKm, { km: radiusKm })
              : dict.client.sortedByDistance}
          </p>
        )}
      </section>

      {showMap && (
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-foreground">
              {tf(dict.client.discoveryPinned, { count: mapMarkers.length })}
            </p>
            {selectedListing && (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void navigate({
                    to: "/client/auctions/$auctionId",
                    params: { auctionId: selectedListing.id },
                  })
                }
              >
                {tf(dict.client.openListingBtn, {
                  title: selectedListing.title,
                  price: formatINR(selectedListing.basePrice),
                })}
              </Button>
            )}
          </div>
          <GoogleMapCanvas
            markers={mapMarkers}
            address={query || "Marketplace Properties"}
            heightClass="h-72"
          />
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(({ item, distanceKm }) => (
          <div key={item.id} className="space-y-1.5">
            <AuctionCard a={item} now={now} to="client" />
            {distanceKm !== null && (
              <p className="px-1 text-xs text-muted-foreground">
                {tf(dict.client.distanceFromSearch, { km: distanceKm.toFixed(1) })}
              </p>
            )}
          </div>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {auctions.length === 0 ? dict.client.noOpenHomes : dict.client.noLocationMatch}
        </p>
      )}
    </div>
  );
}
