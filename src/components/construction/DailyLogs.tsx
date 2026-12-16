import { useMemo, useState, type FormEvent } from "react";
import {
  CloudDrizzle,
  CloudRain,
  CloudSun,
  ExternalLink,
  ImagePlus,
  Layers,
  MapPin,
  Sun,
  Trash2,
  Wind,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/app/StatusBadge";
import {
  PHASE_NAMES,
  PHOTO_AREAS,
  WEATHER,
  type Project,
  type SitePhotoGeo,
  type SitePhotoMeta,
  type Weather,
} from "@/lib/construction";
import { buildGoogleMapsUrl } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";

const ICON: Record<Weather, typeof Sun> = {
  Sunny: Sun,
  Cloudy: CloudSun,
  Rain: CloudDrizzle,
  "Heavy Rain": CloudRain,
  Windy: Wind,
};

function currentActiveStage(p: Project): string {
  const inProgress = p.phases.find((ph) => ph.percent > 0 && ph.percent < 100);
  if (inProgress) return inProgress.name;
  const next = p.phases.find((ph) => ph.percent < 100);
  return next?.name ?? PHASE_NAMES[PHASE_NAMES.length - 1] ?? "Excavation";
}

async function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      if (!raw || typeof Image === "undefined") {
        resolve(raw || URL.createObjectURL(file));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1024;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(raw);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        } catch {
          resolve(raw);
        }
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.onerror = () => resolve(URL.createObjectURL(file));
    reader.readAsDataURL(file);
  });
}

export function DailyLogs({
  p,
  mode,
  update,
}: {
  p: Project;
  mode: "builder" | "client";
  update: (fn: (p: Project) => Project) => void;
}) {
  const { dict, tf, translateEnum, translateError, formatDate } = useI18n();
  const defaultStage = currentActiveStage(p);
  const [weather, setWeather] = useState<Weather>("Sunny");
  const [draftPhotos, setDraftPhotos] = useState<SitePhotoMeta[]>([]);
  const [areaFilter, setAreaFilter] = useState<string>("ALL");
  const [geoBusyId, setGeoBusyId] = useState<string | null>(null);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files?.length) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const items = await Promise.all(
      Array.from(files).map(async (file) => ({
        id: crypto.randomUUID(),
        src: await readImageAsDataUrl(file),
        area: "Exterior",
        stage: defaultStage,
        description: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
        uploadedAt: todayIso,
        geo: null,
      })),
    );
    setDraftPhotos((prev) => [...prev, ...items]);
  };

  const updateDraftPhoto = (id: string, patch: Partial<SitePhotoMeta>) => {
    setDraftPhotos((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleRequestPhotoGeo = (photoId: string) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error(translateError("Browser geolocation is not available on this device."));
      return;
    }
    setGeoBusyId(photoId);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const geo: SitePhotoGeo = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null,
          capturedAt: new Date().toISOString(),
        };
        updateDraftPhoto(photoId, { geo });
        setGeoBusyId(null);
        toast.success(dict.construction.gpsTagged.split(" (")[0]);
      },
      (err) => {
        setGeoBusyId(null);
        toast.error(
          translateError(
            err.code === err.PERMISSION_DENIED
              ? "Location permission denied. Photo will be uploaded without GPS coordinates."
              : "Could not read device location.",
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const logDate = String(f.get("date"));
    const notes = String(f.get("notes"));
    const log = {
      id: crypto.randomUUID(),
      date: logDate,
      weather,
      notes,
      photos: draftPhotos.map((ph) => ph.src),
      photoItems: draftPhotos.map((ph) => ({
        ...ph,
        uploadedAt: ph.uploadedAt || logDate,
      })),
      author: "Builder",
    };
    update((x) => ({
      ...x,
      logs: [log, ...x.logs].sort((a, b) => b.date.localeCompare(a.date)),
    }));
    form.reset();
    setDraftPhotos([]);
    toast.success(dict.construction.logPostedToast);
  };

  const availableAreas = useMemo(() => {
    const set = new Set<string>();
    for (const log of p.logs) {
      for (const item of log.photoItems ?? []) {
        if (item.area) set.add(item.area);
      }
    }
    return Array.from(set);
  }, [p.logs]);

  const filteredLogs = useMemo(() => {
    if (areaFilter === "ALL") return p.logs;
    return p.logs.filter((log) => (log.photoItems ?? []).some((item) => item.area === areaFilter));
  }, [p.logs, areaFilter]);

  return (
    <div className="space-y-4">
      {availableAreas.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {dict.construction.filterByArea}
          </span>
          <Button
            type="button"
            size="sm"
            variant={areaFilter === "ALL" ? "default" : "outline"}
            onClick={() => setAreaFilter("ALL")}
          >
            {dict.construction.allAreas}
          </Button>
          {availableAreas.map((area) => (
            <Button
              key={area}
              type="button"
              size="sm"
              variant={areaFilter === area ? "default" : "outline"}
              onClick={() => setAreaFilter(area)}
            >
              {translateEnum("rooms", area)}
            </Button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {mode === "builder" && (
          <form onSubmit={submit} className="h-fit space-y-4 rounded-xl border bg-card p-5">
            <h3 className="font-semibold">{dict.construction.postTodayLog}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ld">{dict.construction.dateLabel}</Label>
                <Input
                  id="ld"
                  name="date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().slice(0, 10)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{dict.construction.weatherLabel}</Label>
                <Select value={weather} onValueChange={(v) => setWeather(v as Weather)}>
                  <SelectTrigger aria-label={dict.construction.weatherLabel}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WEATHER.map((w) => (
                      <SelectItem key={w} value={w}>
                        {translateEnum("weather", w)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ln">{dict.construction.workNotesLabel}</Label>
              <Textarea
                id="ln"
                name="notes"
                required
                rows={4}
                placeholder={dict.construction.workNotesPlaceholder}
              />
            </div>
            <div className="space-y-2.5">
              <Label
                htmlFor="lp"
                className="bb-btn flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground hover:border-primary/45 hover:bg-accent/40 hover:text-foreground"
              >
                <ImagePlus className="size-4" />
                {dict.construction.addSitePhotosLabel}
              </Label>
              <input
                id="lp"
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  void handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />
              <p className="text-[11px] text-muted-foreground">{dict.construction.gpsNeverAuto}</p>

              {draftPhotos.length > 0 && (
                <div className="space-y-3">
                  {draftPhotos.map((ph) => (
                    <div
                      key={ph.id}
                      className="space-y-2.5 rounded-xl border border-border bg-secondary/40 p-3"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={ph.src}
                          alt={ph.description || dict.construction.photoDescPlaceholder}
                          className="size-16 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1 space-y-2">
                          <Input
                            value={ph.description}
                            onChange={(e) =>
                              updateDraftPhoto(ph.id, { description: e.target.value })
                            }
                            placeholder={dict.construction.photoDescPlaceholder}
                            aria-label={dict.construction.photoDescPlaceholder}
                          />
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Select
                              value={ph.area}
                              onValueChange={(v) => updateDraftPhoto(ph.id, { area: v })}
                            >
                              <SelectTrigger aria-label={dict.construction.filterByArea}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PHOTO_AREAS.map((area) => (
                                  <SelectItem key={area} value={area}>
                                    {translateEnum("rooms", area)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Select
                              value={ph.stage}
                              onValueChange={(v) => updateDraftPhoto(ph.id, { stage: v })}
                            >
                              <SelectTrigger aria-label={dict.construction.tabs.timeline}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PHASE_NAMES.map((stage) => (
                                  <SelectItem key={stage} value={stage}>
                                    {translateEnum("phaseNames", stage)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-destructive"
                          aria-label={dict.common.cancel}
                          onClick={() =>
                            setDraftPhotos((prev) => prev.filter((item) => item.id !== ph.id))
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        {ph.geo ? (
                          <>
                            <span className="inline-flex items-center gap-1 font-mono text-success">
                              <MapPin className="size-3" />
                              {tf(dict.construction.gpsTagged, {
                                lat: ph.geo.lat.toFixed(4),
                                lng: ph.geo.lng.toFixed(4),
                              })}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-xs"
                              onClick={() => updateDraftPhoto(ph.id, { geo: null })}
                            >
                              {dict.construction.removeGps}
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            disabled={geoBusyId === ph.id}
                            onClick={() => handleRequestPhotoGeo(ph.id)}
                          >
                            <MapPin className="size-3" />
                            {geoBusyId === ph.id
                              ? dict.construction.requestingGps
                              : dict.construction.attachGpsOptional}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Button type="submit" className="w-full">
              {dict.construction.postLogBtn}
            </Button>
          </form>
        )}

        <div
          className={mode === "client" ? "grid gap-4 sm:grid-cols-2 lg:col-span-2" : "space-y-4"}
        >
          {filteredLogs.map((l) => {
            const W = ICON[l.weather];
            const items: SitePhotoMeta[] =
              l.photoItems && l.photoItems.length > 0
                ? l.photoItems.filter((item) => areaFilter === "ALL" || item.area === areaFilter)
                : l.photos.map((src, idx) => ({
                    id: `${l.id}-${idx}`,
                    src,
                    area: "Site Overview",
                    stage: currentActiveStage(p),
                    description: l.notes,
                    uploadedAt: l.date,
                    geo: null,
                  }));

            return (
              <article
                key={l.id}
                className="bb-card-interactive overflow-hidden rounded-xl border border-border bg-card"
              >
                {items.length > 0 && (
                  <div
                    className={`grid gap-2 p-2 pb-0 ${items.length > 1 ? "sm:grid-cols-2" : ""}`}
                  >
                    {items.map((item) => (
                      <figure
                        key={item.id}
                        className="overflow-hidden rounded-lg border border-border bg-secondary/35"
                      >
                        <img
                          src={item.src}
                          alt={item.description || formatDate(item.uploadedAt)}
                          loading="lazy"
                          className="aspect-video w-full object-cover"
                        />
                        <figcaption className="space-y-1.5 p-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone="muted">
                              {translateEnum("rooms", item.area)}
                            </StatusBadge>
                            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-champagne-ink">
                              <Layers className="size-3" />
                              {translateEnum("phaseNames", item.stage)}
                            </span>
                          </div>
                          {item.description && (
                            <p className="text-foreground">{item.description}</p>
                          )}
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                            <span>
                              {tf(dict.construction.uploadedOn, {
                                date: formatDate(item.uploadedAt),
                              })}
                            </span>
                            {item.geo && (
                              <a
                                href={buildGoogleMapsUrl({ lat: item.geo.lat, lng: item.geo.lng })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-champagne-ink hover:underline"
                              >
                                <MapPin className="size-3" />
                                {dict.construction.gpsPin}
                                <ExternalLink className="size-2.5" />
                              </a>
                            )}
                          </div>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
                <div className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">{formatDate(l.date)}</span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <W className="size-4" />
                      {translateEnum("weather", l.weather)}
                    </span>
                  </div>
                  <p className="text-sm">{l.notes}</p>
                  <p className="text-xs text-muted-foreground">{l.author}</p>
                </div>
              </article>
            );
          })}
          {filteredLogs.length === 0 && (
            <p className="text-sm text-muted-foreground">{dict.construction.noLogsMatch}</p>
          )}
        </div>
      </div>
    </div>
  );
}
