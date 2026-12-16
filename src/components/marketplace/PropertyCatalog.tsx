import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Building2,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { GoogleMapCanvas, type MapMarkerItem } from "@/components/maps/GoogleMapCanvas";
import { PropertyCard } from "@/components/marketplace/PropertyCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatINR } from "@/lib/construction";
import {
  displayAddress,
  fetchPlaceSuggestions,
  geocodeWithBrowserApi,
  hasValidCoordinates,
  type Coordinates,
  type PlaceSuggestionItem,
} from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import {
  PROPERTY_TYPES,
  filterProperties,
  type BudgetRangeKey,
  type PropertyCategoryFilter,
  type PropertySortOrder,
} from "@/lib/marketplace";
import { useStore } from "@/lib/store";

export function PropertyCatalog() {
  const { publicProperties, geocodePublicAddress } = useStore();
  const { dict, tf, translateEnum } = useI18n();
  const navigate = useNavigate();

  const budgetOptions: { value: BudgetRangeKey; label: string }[] = [
    { value: "all", label: dict.marketplace.anyBudget },
    { value: "under-1cr", label: dict.marketplace.under1Cr },
    { value: "1cr-1.5cr", label: dict.marketplace.range1to15Cr },
    { value: "1.5cr-2.5cr", label: dict.marketplace.range15to25Cr },
    { value: "above-2.5cr", label: dict.marketplace.above25Cr },
  ];

  const bhkOptions = [
    { value: "all", label: dict.marketplace.anyBhk },
    { value: "2", label: tf(dict.marketplace.bhkUnit, { n: 2 }) },
    { value: "3", label: tf(dict.marketplace.bhkUnit, { n: 3 }) },
    { value: "4", label: tf(dict.marketplace.bhkUnit, { n: 4 }) },
    { value: "5+", label: dict.marketplace.bhk5Plus },
  ];

  const radiusOptions = [
    { value: "all", label: dict.marketplace.anyDistance },
    { value: "5", label: tf(dict.marketplace.withinKm, { km: 5 }) },
    { value: "10", label: tf(dict.marketplace.withinKm, { km: 10 }) },
    { value: "25", label: tf(dict.marketplace.withinKm, { km: 25 }) },
    { value: "50", label: tf(dict.marketplace.withinKm, { km: 50 }) },
  ];

  const categoryTabs: { value: PropertyCategoryFilter; label: string }[] = [
    { value: "all", label: dict.marketplace.categories.all },
    { value: "completed", label: dict.marketplace.categories.completed },
    { value: "for-sale", label: dict.marketplace.categories.forSale },
    { value: "auction", label: dict.marketplace.categories.auction },
  ];

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PropertyCategoryFilter>("all");
  const [budget, setBudget] = useState<BudgetRangeKey>("all");
  const [bhk, setBhk] = useState("all");
  const [propertyType, setPropertyType] = useState("all");
  const [sort, setSort] = useState<PropertySortOrder>("featured");
  const [center, setCenter] = useState<Coordinates | null>(null);
  const [radius, setRadius] = useState("all");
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
      const serverRes = await geocodePublicAddress(trimmed);
      if (serverRes.result) {
        setCenter({ lat: serverRes.result.lat, lng: serverRes.result.lng });
        if (radius === "all") setRadius("25");
        return;
      }
    } catch {
      // Keep text matching
    }
    setCenter(null);
  };

  const radiusKm = radius === "all" ? null : Number(radius);

  const filtered = useMemo(
    () =>
      filterProperties(publicProperties, {
        query,
        category,
        budget,
        bhk,
        propertyType,
        sort,
        center,
        radiusKm,
      }),
    [publicProperties, query, category, budget, bhk, propertyType, sort, center, radiusKm],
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

  const selectedProperty = filtered.find(({ item }) => item.id === selectedId)?.item;

  const hasActiveFilters =
    Boolean(query.trim()) ||
    category !== "all" ||
    budget !== "all" ||
    bhk !== "all" ||
    propertyType !== "all" ||
    center !== null ||
    radius !== "all";

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setBudget("all");
    setBhk("all");
    setPropertyType("all");
    setSort("featured");
    setCenter(null);
    setRadius("all");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
            {dict.marketplace.eyebrow}
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {dict.marketplace.heading}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{dict.marketplace.subheading}</p>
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

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {categoryTabs.map((tab) => {
          const active = category === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setCategory(tab.value)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
                active
                  ? "border-champagne bg-champagne text-charcoal shadow-xs"
                  : "border-border bg-card text-muted-foreground hover:border-champagne/45 hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Multi-Facet Filter Bar */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem_auto]">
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
              placeholder={dict.marketplace.searchPlaceholder}
              aria-label={dict.marketplace.searchPlaceholder}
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
                      className="flex w-full cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-accent"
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
                toast.info(dict.marketplace.enterCityToast);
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
            {dict.marketplace.searchArea}
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={budget} onValueChange={(v) => setBudget(v as BudgetRangeKey)}>
            <SelectTrigger aria-label={dict.marketplace.anyBudget}>
              <SelectValue placeholder={dict.marketplace.anyBudget} />
            </SelectTrigger>
            <SelectContent>
              {budgetOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={bhk} onValueChange={setBhk}>
            <SelectTrigger aria-label={dict.marketplace.anyBhk}>
              <SelectValue placeholder={dict.marketplace.anyBhk} />
            </SelectTrigger>
            <SelectContent>
              {bhkOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={propertyType} onValueChange={setPropertyType}>
            <SelectTrigger aria-label={dict.marketplace.allPropertyTypes}>
              <SelectValue placeholder={dict.marketplace.allPropertyTypes} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{dict.marketplace.allPropertyTypes}</SelectItem>
              {PROPERTY_TYPES.map((pt) => (
                <SelectItem key={pt} value={pt}>
                  {translateEnum("propertyTypes", pt)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(v) => setSort(v as PropertySortOrder)}>
            <SelectTrigger aria-label={dict.marketplace.featuredFirst}>
              <SelectValue placeholder={dict.marketplace.featuredFirst} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">{dict.marketplace.featuredFirst}</SelectItem>
              <SelectItem value="price-asc">{dict.marketplace.priceLowHigh}</SelectItem>
              <SelectItem value="price-desc">{dict.marketplace.priceHighLow}</SelectItem>
              <SelectItem value="area-desc">{dict.marketplace.largestArea}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="size-3.5 text-champagne-ink" />
            {dict.marketplace.showingCount} <b className="text-foreground">{filtered.length}</b>{" "}
            {filtered.length === 1
              ? dict.marketplace.residenceSingular
              : dict.marketplace.residencePlural}
            {center &&
              ` ${tf(dict.marketplace.nearCoords, {
                lat: center.lat.toFixed(3),
                lng: center.lng.toFixed(3),
              })}${radiusKm ? ` ${tf(dict.marketplace.withinKm, { km: radiusKm })}` : ""}`}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-champagne-ink hover:underline"
            >
              <RotateCcw className="size-3" />
              {dict.marketplace.resetFilters}
            </button>
          )}
        </div>
      </section>

      {showMap && (
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-foreground">
              {tf(dict.marketplace.interactiveMap, { count: mapMarkers.length })}
            </p>
            {selectedProperty && (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void navigate({
                    to: "/properties/$propertyId",
                    params: { propertyId: selectedProperty.id },
                  })
                }
              >
                {tf(dict.marketplace.openListing, {
                  title: selectedProperty.title,
                  price: formatINR(selectedProperty.price),
                })}
              </Button>
            )}
          </div>
          <GoogleMapCanvas
            markers={mapMarkers}
            address={query || "Bengaluru Properties"}
            heightClass="h-80"
          />
        </section>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/70 p-12 text-center">
          <Building2 className="mx-auto size-10 text-champagne-ink/80" />
          <h2 className="mt-3 text-lg font-semibold text-foreground">
            {dict.marketplace.noMatchingTitle}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {dict.marketplace.noMatchingDesc}
          </p>
          {hasActiveFilters && (
            <Button variant="outline" className="mt-4" onClick={resetFilters}>
              {dict.marketplace.resetAllFilters}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ item, distanceKm }) => (
            <PropertyCard key={item.id} property={item} distanceKm={distanceKm} />
          ))}
        </div>
      )}
    </div>
  );
}
