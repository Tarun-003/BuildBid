import { useEffect, useState } from "react";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchPlaceSuggestions,
  geocodeWithBrowserApi,
  hasValidCoordinates,
  type Coordinates,
  type PlaceSuggestionItem,
} from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { GoogleMapCanvas } from "./GoogleMapCanvas";

export interface LocationDraft {
  location: string;
  formattedAddress: string | null;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
}

interface LocationPickerFieldProps {
  value: LocationDraft;
  onChange: (next: LocationDraft) => void;
  id?: string;
}

export function LocationPickerField({
  value,
  onChange,
  id = "location-search",
}: LocationPickerFieldProps) {
  const { geocodeAddress } = useStore();
  const { dict, translateError } = useI18n();
  const [lookupBusy, setLookupBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestionItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const query = value.location.trim();
    if (!showSuggestions || query.length < 2) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void fetchPlaceSuggestions(query).then((items) => {
        if (!cancelled) setSuggestions(items);
      });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value.location, showSuggestions]);

  const handleSelectSuggestion = async (item: PlaceSuggestionItem) => {
    setShowSuggestions(false);
    setSuggestions([]);
    try {
      const details = await item.select();
      onChange({
        location: details.formattedAddress,
        formattedAddress: details.formattedAddress,
        lat: details.lat,
        lng: details.lng,
        placeId: details.placeId,
      });
    } catch {
      onChange({
        ...value,
        location: item.fullText,
      });
    }
  };

  const handleGeocodeLookup = async () => {
    const query = value.location.trim();
    if (!query) {
      toast.error(dict.maps.enterAddressErr);
      return;
    }
    setLookupBusy(true);
    try {
      const clientRes = await geocodeWithBrowserApi({ address: query });
      if (clientRes) {
        onChange({
          location: query,
          formattedAddress: clientRes.formattedAddress,
          lat: clientRes.lat,
          lng: clientRes.lng,
          placeId: clientRes.placeId,
        });
        toast.success(dict.maps.coordsResolvedToast);
        return;
      }
      const serverRes = await geocodeAddress(query);
      if (serverRes.result) {
        onChange({
          location: query,
          formattedAddress: serverRes.result.formattedAddress,
          lat: serverRes.result.lat,
          lng: serverRes.result.lng,
          placeId: serverRes.result.placeId,
        });
        toast.success(dict.maps.coordsResolvedToast);
        return;
      }
      toast.info(
        serverRes.configured ? dict.maps.noCoordsFoundToast : dict.maps.mapsNotConfiguredToast,
      );
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setLookupBusy(false);
    }
  };

  const handleMapClick = async (coords: Coordinates) => {
    const currentText = value.location.trim();
    onChange({
      location: currentText || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
      formattedAddress: value.formattedAddress,
      lat: Number(coords.lat.toFixed(7)),
      lng: Number(coords.lng.toFixed(7)),
      placeId: value.placeId,
    });
    const rev = await geocodeWithBrowserApi({ location: coords });
    if (rev) {
      onChange({
        location: rev.formattedAddress,
        formattedAddress: rev.formattedAddress,
        lat: Number(rev.lat.toFixed(7)),
        lng: Number(rev.lng.toFixed(7)),
        placeId: rev.placeId,
      });
    }
  };

  const hasCoords = hasValidCoordinates(value);

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor={id}>{dict.maps.siteAddressLabel}</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={id}
              value={value.location}
              autoComplete="off"
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setShowSuggestions(true);
                onChange({
                  ...value,
                  location: e.target.value,
                });
              }}
              required
              placeholder={dict.maps.searchPlacesPlaceholder}
              className="pl-9"
            />
            {showSuggestions && suggestions.length > 0 && (
              <ul
                role="listbox"
                aria-label="Place suggestions"
                className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg"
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
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleGeocodeLookup()}
            disabled={lookupBusy}
          >
            {lookupBusy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <MapPin className="size-4" />
            )}
            {dict.maps.findPin}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{dict.maps.pickerHint}</p>
      </div>

      <GoogleMapCanvas
        lat={value.lat}
        lng={value.lng}
        address={value.location}
        formattedAddress={value.formattedAddress}
        placeId={value.placeId}
        heightClass="h-44"
        clickable
        allowUnpinnedPicker
        onMapClick={(coords) => void handleMapClick(coords)}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/45 px-3 py-2 text-xs">
        <div className="min-w-0">
          {hasCoords ? (
            <p className="truncate font-mono text-foreground">
              Lat {value.lat!.toFixed(6)}, Lng {value.lng!.toFixed(6)}
              {value.placeId ? ` · Place ${value.placeId}` : ""}
            </p>
          ) : (
            <p className="text-muted-foreground">{dict.maps.noCoordsPinned}</p>
          )}
          {value.formattedAddress && value.formattedAddress !== value.location && (
            <p className="truncate text-muted-foreground">{value.formattedAddress}</p>
          )}
        </div>
        {hasCoords && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() =>
              onChange({
                ...value,
                lat: null,
                lng: null,
                placeId: null,
              })
            }
          >
            <X className="size-3" />
            {dict.maps.clearPin}
          </Button>
        )}
      </div>
    </div>
  );
}

interface LocationPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialValue: LocationDraft;
  onSave: (next: LocationDraft) => Promise<void>;
}

export function LocationPickerDialog({
  open,
  onOpenChange,
  title,
  initialValue,
  onSave,
}: LocationPickerDialogProps) {
  const { dict, tf, translateError } = useI18n();
  const [draft, setDraft] = useState<LocationDraft>(initialValue);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setDraft(initialValue);
  }, [open, initialValue]);

  const handleSave = async () => {
    if (!draft.location.trim()) {
      toast.error(translateError("Enter a site address."));
      return;
    }
    setBusy(true);
    try {
      await onSave(draft);
      onOpenChange(false);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{dict.maps.editSiteLocationTitle}</DialogTitle>
          <DialogDescription>{tf(dict.maps.editSiteLocationDesc, { title })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <LocationPickerField value={draft} onChange={setDraft} id="edit-project-location" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="button" disabled={busy} onClick={() => void handleSave()}>
              {busy ? dict.common.saving : dict.maps.saveLocation}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
