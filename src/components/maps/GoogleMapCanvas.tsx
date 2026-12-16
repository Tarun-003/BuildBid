import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Compass, ExternalLink, MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import {
  BUILDBID_DARK_MAP_STYLES,
  BUILDBID_LIGHT_MAP_STYLES,
  buildGoogleDirectionsUrl,
  buildGoogleMapsUrl,
  constructionMarkerSvgDataUrl,
  displayAddress,
  fetchNearbyLandmarks,
  hasValidCoordinates,
  loadGoogleMapsApi,
  type Coordinates,
  type GoogleMapInstance,
  type GoogleMapsApi,
  type GoogleMarkerInstance,
  type NearbyLandmark,
} from "@/lib/google-maps";

export interface MapMarkerItem {
  id: string;
  title: string;
  subtitle?: string;
  lat: number;
  lng: number;
  active?: boolean;
  onClick?: () => void;
}

interface GoogleMapCanvasProps {
  lat?: number | null | undefined;
  lng?: number | null | undefined;
  address?: string | null | undefined;
  formattedAddress?: string | null | undefined;
  placeId?: string | null | undefined;
  title?: string | undefined;
  heightClass?: string;
  clickable?: boolean;
  allowUnpinnedPicker?: boolean;
  onMapClick?: ((coords: Coordinates) => void) | undefined;
  markers?: MapMarkerItem[] | undefined;
  showLandmarks?: boolean;
  onLandmarksLoaded?: ((landmarks: NearbyLandmark[]) => void) | undefined;
  canEdit?: boolean;
  onEditRequest?: (() => void) | undefined;
}

type MapUiState =
  | { kind: "loading" }
  | { kind: "ready"; api: GoogleMapsApi }
  | { kind: "missing_key" }
  | { kind: "error"; message: string };

export function GoogleMapCanvas({
  lat,
  lng,
  address,
  formattedAddress,
  placeId,
  title,
  heightClass = "h-48",
  clickable = false,
  allowUnpinnedPicker = false,
  onMapClick,
  markers,
  showLandmarks = false,
  onLandmarksLoaded,
  canEdit = false,
  onEditRequest,
}: GoogleMapCanvasProps) {
  const { theme } = useTheme();
  const { dict } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<GoogleMapInstance | null>(null);
  const markersRef = useRef<GoogleMarkerInstance[]>([]);
  const clickListenerRef = useRef<unknown>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;
  const onLandmarksRef = useRef(onLandmarksLoaded);
  onLandmarksRef.current = onLandmarksLoaded;

  const [state, setState] = useState<MapUiState>({ kind: "loading" });

  const hasCoords = hasValidCoordinates({ lat, lng });
  const multiMarkers = useMemo(
    () => (markers ?? []).filter((m) => hasValidCoordinates(m)),
    [markers],
  );
  const shouldRenderMap =
    hasCoords || multiMarkers.length > 0 || (allowUnpinnedPicker && clickable);
  const resolvedAddress = displayAddress({ location: address, formattedAddress });
  const mapsUrl = buildGoogleMapsUrl({ location: address, formattedAddress, lat, lng, placeId });
  const directionsUrl = buildGoogleDirectionsUrl({
    location: address,
    formattedAddress,
    lat,
    lng,
    placeId,
  });

  useEffect(() => {
    let active = true;
    void loadGoogleMapsApi().then((res) => {
      if (!active) return;
      if (res.status === "ready") {
        setState({ kind: "ready", api: res.api });
      } else if (res.status === "missing_key") {
        setState({ kind: "missing_key" });
      } else {
        setState({ kind: "error", message: res.message });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (state.kind !== "ready" || !shouldRenderMap || !containerRef.current) return;
    const { api } = state;
    const styles = theme === "dark" ? BUILDBID_DARK_MAP_STYLES : BUILDBID_LIGHT_MAP_STYLES;

    const initialCenter: Coordinates = hasCoords
      ? { lat: lat!, lng: lng! }
      : multiMarkers[0]
        ? { lat: multiMarkers[0].lat, lng: multiMarkers[0].lng }
        : { lat: 20.5937, lng: 78.9629 };
    const initialZoom = hasCoords ? 15 : multiMarkers.length > 0 ? 11 : 4;

    if (!mapRef.current) {
      mapRef.current = new api.maps.Map(containerRef.current, {
        center: initialCenter,
        zoom: initialZoom,
        styles,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        clickableIcons: false,
        gestureHandling: "cooperative",
      });
    } else {
      mapRef.current.setOptions({ styles });
      if (hasCoords) {
        mapRef.current.setCenter({ lat: lat!, lng: lng! });
        mapRef.current.setZoom(15);
      }
    }

    const map = mapRef.current;

    for (const m of markersRef.current) m.setMap(null);
    markersRef.current = [];
    if (clickListenerRef.current) {
      api.maps.event.removeListener(clickListenerRef.current);
      clickListenerRef.current = null;
    }

    if (multiMarkers.length > 0) {
      const bounds = new api.maps.LatLngBounds();
      for (const item of multiMarkers) {
        const pos = { lat: item.lat, lng: item.lng };
        bounds.extend(pos);
        const marker = new api.maps.Marker({
          position: pos,
          map,
          title: item.title,
          icon: {
            url: constructionMarkerSvgDataUrl(item.active ? "champagne" : "graphite"),
          },
        });
        if (item.onClick) {
          marker.addListener("click", item.onClick);
        }
        markersRef.current.push(marker);
      }
      if (multiMarkers.length > 1) {
        map.fitBounds(bounds, 48);
      } else if (multiMarkers[0]) {
        map.setCenter({ lat: multiMarkers[0].lat, lng: multiMarkers[0].lng });
        map.setZoom(14);
      }
    } else if (hasCoords) {
      const marker = new api.maps.Marker({
        position: { lat: lat!, lng: lng! },
        map,
        title: title ?? resolvedAddress,
        icon: {
          url: constructionMarkerSvgDataUrl("champagne"),
        },
      });
      markersRef.current.push(marker);
    }

    if (clickable) {
      clickListenerRef.current = map.addListener("click", (e) => {
        const cLat = e.latLng?.lat();
        const cLng = e.latLng?.lng();
        if (typeof cLat === "number" && typeof cLng === "number") {
          onMapClickRef.current?.({ lat: cLat, lng: cLng });
        }
      });
    }

    let cancelled = false;
    if (showLandmarks && hasCoords) {
      void fetchNearbyLandmarks(api, map, { lat: lat!, lng: lng! }).then((list) => {
        if (!cancelled) onLandmarksRef.current?.(list);
      });
    } else if (showLandmarks) {
      onLandmarksRef.current?.([]);
    }

    return () => {
      cancelled = true;
      if (clickListenerRef.current) {
        api.maps.event.removeListener(clickListenerRef.current);
        clickListenerRef.current = null;
      }
    };
  }, [
    state,
    theme,
    shouldRenderMap,
    hasCoords,
    lat,
    lng,
    title,
    resolvedAddress,
    clickable,
    showLandmarks,
    multiMarkers,
  ]);

  if (!shouldRenderMap) {
    return (
      <div
        className={`flex ${heightClass} flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/45 px-4 py-5 text-center`}
      >
        <span className="flex size-10 items-center justify-center rounded-xl border border-champagne/40 bg-charcoal text-champagne">
          <Compass className="size-5" />
        </span>
        <p className="mt-2.5 text-sm font-medium text-foreground">{dict.maps.pinNotSet}</p>
        <p className="mt-0.5 max-w-sm text-xs text-muted-foreground">{resolvedAddress}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {canEdit && onEditRequest && (
            <Button type="button" size="sm" onClick={onEditRequest}>
              <MapPin className="size-3.5" />
              {dict.maps.pinSiteLocation}
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" asChild>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3.5" />
              {dict.maps.searchGoogleMaps}
            </a>
          </Button>
        </div>
      </div>
    );
  }

  if (state.kind === "missing_key" || state.kind === "error") {
    return (
      <div
        className={`flex ${heightClass} flex-col items-center justify-center rounded-xl border border-border bg-gradient-to-br from-charcoal/8 via-card to-champagne/10 px-4 py-5 text-center`}
      >
        <span className="flex size-10 items-center justify-center rounded-xl border border-champagne/45 bg-charcoal text-champagne shadow-xs">
          {state.kind === "error" ? (
            <AlertTriangle className="size-5" />
          ) : (
            <MapPin className="size-5" />
          )}
        </span>
        <p className="mt-2.5 text-sm font-semibold text-foreground">{resolvedAddress}</p>
        {hasCoords && (
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
            {lat!.toFixed(5)}, {lng!.toFixed(5)}
          </p>
        )}
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          {state.kind === "missing_key" ? dict.maps.missingApiKeyHint : state.message}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button type="button" size="sm" variant="outline" asChild>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3.5" />
              {dict.maps.openGoogleMaps}
            </a>
          </Button>
          <Button type="button" size="sm" variant="outline" asChild>
            <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
              <Navigation className="size-3.5" />
              {dict.maps.getDirections}
            </a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-border bg-secondary/40 ${heightClass}`}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label={title ? `${dict.maps.siteLocation}: ${title}` : dict.maps.siteLocation}
      />
      {state.kind === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-card/80 backdrop-blur-xs">
          <p className="text-xs font-medium text-muted-foreground">{dict.maps.loadingMap}</p>
        </div>
      )}
    </div>
  );
}
