import { useState } from "react";
import { CalendarPlus, ExternalLink, MapPin, Maximize2, Navigation, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildGoogleDirectionsUrl,
  buildGoogleMapsUrl,
  displayAddress,
  hasValidCoordinates,
  type NearbyLandmark,
  type SiteLocationLike,
} from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { GoogleMapCanvas } from "./GoogleMapCanvas";

interface SiteLocationCardProps {
  title: string;
  location: SiteLocationLike;
  canEdit?: boolean;
  onEditLocation?: (() => void) | undefined;
  onRequestVisit?: (() => void) | undefined;
  showLandmarks?: boolean;
  compact?: boolean;
}

export function SiteLocationCard({
  title,
  location,
  canEdit = false,
  onEditLocation,
  onRequestVisit,
  showLandmarks = false,
  compact = false,
}: SiteLocationCardProps) {
  const { dict, translateEnum } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [landmarks, setLandmarks] = useState<NearbyLandmark[]>([]);

  const address = displayAddress(location);
  const hasCoords = hasValidCoordinates(location);
  const mapsUrl = buildGoogleMapsUrl(location);
  const directionsUrl = buildGoogleDirectionsUrl(location);

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-7 items-center justify-center rounded-lg border border-champagne/45 bg-charcoal text-champagne">
              <MapPin className="size-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-foreground">{dict.maps.siteLocation}</h3>
            {hasCoords && (
              <span className="rounded-full border border-border bg-secondary/75 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                {location.lat!.toFixed(4)}, {location.lng!.toFixed(4)}
              </span>
            )}
          </div>
          <p className="text-sm text-foreground">{address}</p>
          {location.placeId && (
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              Place ID: {location.placeId}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExpanded(true)}
            aria-label={dict.maps.expandMap}
          >
            <Maximize2 className="size-3.5" />
            {dict.maps.expandMap}
          </Button>
          {canEdit && onEditLocation && (
            <Button type="button" variant="outline" size="sm" onClick={onEditLocation}>
              <Pencil className="size-3.5" />
              {dict.maps.editLocation}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <GoogleMapCanvas
          lat={location.lat}
          lng={location.lng}
          address={location.location}
          formattedAddress={location.formattedAddress}
          placeId={location.placeId}
          title={title}
          heightClass={compact ? "h-44" : "h-52"}
          showLandmarks={showLandmarks}
          onLandmarksLoaded={setLandmarks}
          canEdit={canEdit}
          onEditRequest={onEditLocation}
        />
      </div>

      {showLandmarks && landmarks.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {dict.maps.nearbyLandmarks}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {landmarks.map((lm) => (
              <span
                key={lm.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-2.5 py-1 text-xs text-foreground"
              >
                <span className="font-medium text-champagne-ink">
                  {translateEnum("landmarkCategories", lm.category)}
                </span>
                <span className="max-w-[180px] truncate">{lm.name}</span>
                <span className="text-muted-foreground">{lm.distanceKm} km</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
        <Button type="button" variant="outline" size="sm" asChild>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3.5" />
            {dict.maps.openGoogleMaps}
          </a>
        </Button>
        <Button type="button" variant="outline" size="sm" asChild>
          <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
            <Navigation className="size-3.5" />
            {dict.maps.getDirections}
          </a>
        </Button>
        {onRequestVisit && (
          <Button type="button" size="sm" className="ml-auto" onClick={onRequestVisit}>
            <CalendarPlus className="size-3.5" />
            {dict.maps.requestSiteVisit}
          </Button>
        )}
      </div>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{address}</DialogDescription>
          </DialogHeader>
          <GoogleMapCanvas
            lat={location.lat}
            lng={location.lng}
            address={location.location}
            formattedAddress={location.formattedAddress}
            placeId={location.placeId}
            title={title}
            heightClass="h-[60vh] min-h-[340px]"
            showLandmarks={showLandmarks}
            canEdit={canEdit}
            onEditRequest={() => {
              setExpanded(false);
              onEditLocation?.();
            }}
          />
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" asChild>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5" />
                {dict.maps.openGoogleMaps}
              </a>
            </Button>
            <Button type="button" size="sm" asChild>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
                <Navigation className="size-3.5" />
                {dict.maps.getDirections}
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
