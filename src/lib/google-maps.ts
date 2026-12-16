export interface Coordinates {
  lat: number;
  lng: number;
}

export interface SiteLocationLike {
  location?: string | null | undefined;
  formattedAddress?: string | null | undefined;
  lat?: number | null | undefined;
  lng?: number | null | undefined;
  placeId?: string | null | undefined;
}

export interface NearbyLandmark {
  id: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

export interface ResolvedLocation {
  location: string;
  formattedAddress: string;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
}

export function hasValidCoordinates(
  loc?: { lat?: number | null | undefined; lng?: number | null | undefined } | null,
): loc is Coordinates {
  return (
    typeof loc?.lat === "number" &&
    typeof loc?.lng === "number" &&
    Number.isFinite(loc.lat) &&
    Number.isFinite(loc.lng) &&
    loc.lat >= -90 &&
    loc.lat <= 90 &&
    loc.lng >= -180 &&
    loc.lng <= 180
  );
}

export function displayAddress(loc?: SiteLocationLike | null): string {
  const formatted = loc?.formattedAddress?.trim();
  if (formatted) return formatted;
  return loc?.location?.trim() || "Location not specified";
}

export function buildGoogleMapsUrl(loc?: SiteLocationLike | null): string {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  if (hasValidCoordinates(loc)) {
    url.searchParams.set("query", `${loc.lat},${loc.lng}`);
  } else {
    url.searchParams.set("query", displayAddress(loc));
  }
  if (loc?.placeId?.trim()) {
    url.searchParams.set("query_place_id", loc.placeId.trim());
  }
  return url.toString();
}

export function buildGoogleDirectionsUrl(loc?: SiteLocationLike | null): string {
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  if (hasValidCoordinates(loc)) {
    url.searchParams.set("destination", `${loc.lat},${loc.lng}`);
  } else {
    url.searchParams.set("destination", displayAddress(loc));
  }
  if (loc?.placeId?.trim()) {
    url.searchParams.set("destination_place_id", loc.placeId.trim());
  }
  return url.toString();
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function filterListingsByLocation<
  T extends {
    title: string;
    location: string;
    formattedAddress?: string | null;
    lat?: number | null;
    lng?: number | null;
  },
>(
  items: T[],
  options: { query?: string; center?: Coordinates | null; radiusKm?: number | null },
): Array<{ item: T; distanceKm: number | null }> {
  const q = options.query?.trim().toLowerCase() ?? "";
  const center = hasValidCoordinates(options.center) ? options.center : null;
  const radiusKm =
    typeof options.radiusKm === "number" &&
    Number.isFinite(options.radiusKm) &&
    options.radiusKm > 0
      ? options.radiusKm
      : null;

  const out: Array<{ item: T; distanceKm: number | null }> = [];
  for (const item of items) {
    const distanceKm =
      center && hasValidCoordinates(item)
        ? haversineDistanceKm(center, { lat: item.lat, lng: item.lng })
        : null;

    if (center && radiusKm !== null) {
      if (distanceKm === null || distanceKm > radiusKm) continue;
    } else if (q) {
      const haystack =
        `${item.title} ${item.location} ${item.formattedAddress ?? ""}`.toLowerCase();
      if (!haystack.includes(q)) continue;
    }
    out.push({ item, distanceKm });
  }

  if (center) {
    out.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }
  return out;
}

export function getGoogleMapsApiKey(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return env?.["VITE_GOOGLE_MAPS_API_KEY"]?.trim() ?? "";
}

export function constructionMarkerSvgDataUrl(
  variant: "champagne" | "graphite" = "champagne",
): string {
  const bg = variant === "champagne" ? "#202124" : "#414247";
  const ring = variant === "champagne" ? "#C6A875" : "#F4F0E8";
  const inner = variant === "champagne" ? "#C6A875" : "#F4F0E8";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="48" viewBox="0 0 40 48" fill="none">
    <path d="M20 2C10.611 2 3 9.611 3 19c0 11.4 13.7 23.8 16.1 25.9a1.35 1.35 0 0 0 1.8 0C23.3 42.8 37 30.4 37 19 37 9.611 29.389 2 20 2Z" fill="${bg}" stroke="${ring}" stroke-width="2.5"/>
    <path d="M20 11.5L12.5 17.5V26H17.5V20.5H22.5V26H27.5V17.5L20 11.5Z" fill="${inner}"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const BUILDBID_DARK_MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#202124" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#191a1d" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#ddd2be" }] },
  {
    featureType: "administrative",
    elementType: "geometry.stroke",
    stylers: [{ color: "#414247" }],
  },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#2b2c30" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#27292d" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#34353a" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#202124" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#7a5f32" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#414247" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#2b2c30" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#16171a" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#77756f" }] },
];

export const BUILDBID_LIGHT_MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#f4f0e8" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#414247" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#e8dfd0" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#ebe6dd" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#ddd2be" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#ded9cf" }] },
];

export interface PlaceSuggestionItem {
  id: string;
  primaryText: string;
  secondaryText: string;
  fullText: string;
  select: () => Promise<{
    formattedAddress: string;
    lat: number | null;
    lng: number | null;
    placeId: string | null;
  }>;
}

// Minimal runtime Google Maps JS API types so the app stays dependency-free and SSR-safe.
export interface GoogleMapsApi {
  maps: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => GoogleMapInstance;
    Marker: new (opts: Record<string, unknown>) => GoogleMarkerInstance;
    InfoWindow: new (opts?: Record<string, unknown>) => {
      setContent: (html: string | HTMLElement) => void;
      open: (opts: { map: GoogleMapInstance; anchor: GoogleMarkerInstance }) => void;
    };
    LatLngBounds: new () => {
      extend: (pos: Coordinates) => void;
    };
    Geocoder: new () => {
      geocode: (
        req: { address?: string; location?: Coordinates; placeId?: string },
        cb: (results: GoogleGeocoderResult[] | null, status: string) => void,
      ) => void;
    };
    event: {
      removeListener: (listener: unknown) => void;
    };
    places?: {
      AutocompleteSessionToken?: new () => unknown;
      AutocompleteSuggestion?: {
        fetchAutocompleteSuggestions: (req: { input: string; sessionToken?: unknown }) => Promise<{
          suggestions?: Array<{
            placePrediction?: {
              placeId?: string;
              text?: { toString: () => string };
              mainText?: { toString: () => string };
              secondaryText?: { toString: () => string };
              toPlace: () => {
                fetchFields: (opts: { fields: string[] }) => Promise<{
                  place?: {
                    id?: string;
                    displayName?: string;
                    formattedAddress?: string;
                    location?: { lat: () => number; lng: () => number };
                  };
                }>;
              };
            };
          }>;
        }>;
      };
      Place?: {
        searchNearby: (req: {
          fields: string[];
          locationRestriction: { center: Coordinates; radius: number };
          includedPrimaryTypes?: string[];
          maxResultCount?: number;
        }) => Promise<{
          places?: Array<{
            id?: string;
            displayName?: string;
            types?: string[];
            location?: { lat: () => number; lng: () => number };
          }>;
        }>;
      };
    };
  };
}

export interface GoogleMapInstance {
  setCenter: (pos: Coordinates) => void;
  setZoom: (zoom: number) => void;
  setOptions: (opts: Record<string, unknown>) => void;
  fitBounds: (bounds: unknown, padding?: number) => void;
  addListener: (
    event: string,
    cb: (e: { latLng?: { lat: () => number; lng: () => number } }) => void,
  ) => unknown;
}

export interface GoogleMarkerInstance {
  setMap: (map: GoogleMapInstance | null) => void;
  setPosition: (pos: Coordinates) => void;
  addListener: (event: string, cb: () => void) => unknown;
}

interface GoogleGeocoderResult {
  formatted_address?: string;
  place_id?: string;
  geometry?: { location?: { lat: () => number; lng: () => number } };
}

export type MapsLoadResult =
  | { status: "ready"; api: GoogleMapsApi }
  | { status: "missing_key" }
  | { status: "error"; message: string };

let loadPromise: Promise<MapsLoadResult> | null = null;
let authFailed = false;

export function loadGoogleMapsApi(): Promise<MapsLoadResult> {
  if (typeof window === "undefined") {
    return Promise.resolve({ status: "error", message: "Maps can only load in the browser." });
  }
  const key = getGoogleMapsApiKey();
  if (!key) {
    return Promise.resolve({ status: "missing_key" });
  }
  if (authFailed) {
    return Promise.resolve({
      status: "error",
      message:
        "Google Maps API key authentication failed. Check domain restrictions and enabled APIs.",
    });
  }
  const win = window as Window & { google?: GoogleMapsApi; gm_authFailure?: () => void };
  if (win.google?.maps?.Map) {
    return Promise.resolve({ status: "ready", api: win.google });
  }
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<MapsLoadResult>((resolve) => {
    const prevAuthFailure = win.gm_authFailure;
    win.gm_authFailure = () => {
      authFailed = true;
      loadPromise = null;
      prevAuthFailure?.();
      resolve({
        status: "error",
        message: "Google Maps API key authentication failed. Verify key restrictions and billing.",
      });
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-buildbid-gmaps="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => {
        if (win.google?.maps?.Map && !authFailed) resolve({ status: "ready", api: win.google });
        else resolve({ status: "error", message: "Google Maps failed to initialize." });
      });
      existing.addEventListener("error", () => {
        loadPromise = null;
        resolve({ status: "error", message: "Could not load Google Maps JavaScript API." });
      });
      return;
    }

    const script = document.createElement("script");
    script.dataset["buildbidGmaps"] = "true";
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&v=weekly`;
    script.onload = () => {
      if (authFailed) return;
      if (win.google?.maps?.Map) {
        resolve({ status: "ready", api: win.google });
      } else {
        loadPromise = null;
        resolve({ status: "error", message: "Google Maps loaded without Map constructor." });
      }
    };
    script.onerror = () => {
      loadPromise = null;
      resolve({ status: "error", message: "Network error loading Google Maps JavaScript API." });
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

export async function geocodeWithBrowserApi(req: {
  address?: string;
  location?: Coordinates;
  placeId?: string;
}): Promise<{ formattedAddress: string; lat: number; lng: number; placeId: string | null } | null> {
  const loaded = await loadGoogleMapsApi();
  if (loaded.status !== "ready") return null;
  const geocoder = new loaded.api.maps.Geocoder();
  return new Promise((resolve) => {
    geocoder.geocode(req, (results, status) => {
      if (status !== "OK" || !results?.length) {
        resolve(null);
        return;
      }
      const first = results[0];
      const lat = first?.geometry?.location?.lat();
      const lng = first?.geometry?.location?.lng();
      if (typeof lat !== "number" || typeof lng !== "number") {
        resolve(null);
        return;
      }
      resolve({
        formattedAddress:
          first?.formatted_address ?? req.address ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        lat,
        lng,
        placeId: first?.place_id ?? req.placeId ?? null,
      });
    });
  });
}

export async function fetchPlaceSuggestions(input: string): Promise<PlaceSuggestionItem[]> {
  const query = input.trim();
  if (query.length < 2) return [];
  const loaded = await loadGoogleMapsApi();
  if (loaded.status !== "ready" || !loaded.api.maps.places?.AutocompleteSuggestion) {
    return [];
  }
  try {
    const token = loaded.api.maps.places.AutocompleteSessionToken
      ? new loaded.api.maps.places.AutocompleteSessionToken()
      : undefined;
    const { suggestions } =
      await loaded.api.maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: query,
        ...(token ? { sessionToken: token } : {}),
      });

    const items: PlaceSuggestionItem[] = [];
    for (const entry of suggestions ?? []) {
      const pred = entry.placePrediction;
      if (!pred) continue;
      const fullText = pred.text?.toString() ?? "";
      const primaryText = pred.mainText?.toString() || fullText;
      const secondaryText = pred.secondaryText?.toString() ?? "";
      const id = pred.placeId ?? fullText;
      items.push({
        id,
        primaryText,
        secondaryText,
        fullText,
        select: async () => {
          const place = pred.toPlace();
          const result = await place.fetchFields({
            fields: ["displayName", "formattedAddress", "location", "id"],
          });
          const p = result.place;
          return {
            formattedAddress: p?.formattedAddress ?? p?.displayName ?? fullText,
            lat: p?.location?.lat() ?? null,
            lng: p?.location?.lng() ?? null,
            placeId: p?.id ?? pred.placeId ?? null,
          };
        },
      });
    }
    return items;
  } catch {
    return [];
  }
}

const LANDMARK_CATEGORIES: Record<string, string> = {
  transit_station: "Transit",
  subway_station: "Transit",
  train_station: "Transit",
  bus_station: "Transit",
  school: "School",
  hospital: "Hospital",
};

export async function fetchNearbyLandmarks(
  api: GoogleMapsApi,
  _map: GoogleMapInstance,
  center: Coordinates,
): Promise<NearbyLandmark[]> {
  if (!api.maps.places?.Place?.searchNearby) return [];
  try {
    const { places } = await api.maps.places.Place.searchNearby({
      fields: ["displayName", "location", "types", "id"],
      locationRestriction: { center, radius: 2500 },
      includedPrimaryTypes: ["transit_station", "school", "hospital"],
      maxResultCount: 6,
    });

    const items: NearbyLandmark[] = [];
    for (const r of places ?? []) {
      const lat = r.location?.lat();
      const lng = r.location?.lng();
      if (!r.displayName || typeof lat !== "number" || typeof lng !== "number") continue;
      const matchedType = (r.types ?? []).find((t) => t in LANDMARK_CATEGORIES);
      items.push({
        id: r.id ?? `${r.displayName}-${lat}`,
        name: r.displayName,
        category: (matchedType ? LANDMARK_CATEGORIES[matchedType] : undefined) ?? "Landmark",
        lat,
        lng,
        distanceKm: Number(haversineDistanceKm(center, { lat, lng }).toFixed(1)),
      });
    }
    return items.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6);
  } catch {
    return [];
  }
}
