import { useState, type FormEvent } from "react";
import { CalendarClock, Check, Clock, MapPin, Navigation, RefreshCw, X } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/app/StatusBadge";
import { GoogleMapCanvas } from "@/components/maps/GoogleMapCanvas";
import { buildGoogleDirectionsUrl, displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import type { SiteVisit } from "@/lib/site-visits";
import { useStore } from "@/lib/store";

function visitTone(status: SiteVisit["status"]) {
  if (status === "Accepted") return "success" as const;
  if (status === "Rejected") return "muted" as const;
  return "warning" as const;
}

export function SiteVisitsPanel({
  mode,
  projectId,
}: {
  mode: "builder" | "client";
  projectId?: string;
}) {
  const { siteVisits, respondSiteVisit } = useStore();
  const { dict, tf, translateEnum, translateError, formatVisitSlot } = useI18n();
  const [selectedMapVisit, setSelectedMapVisit] = useState<SiteVisit | null>(null);
  const [rescheduling, setRescheduling] = useState<SiteVisit | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [builderNote, setBuilderNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleVisits = projectId
    ? siteVisits.filter((v) => v.projectId === projectId)
    : siteVisits;

  const handleAction = async (visit: SiteVisit, action: "accept" | "reject") => {
    setBusyId(visit.id);
    try {
      await respondSiteVisit({ visitId: visit.id, action });
      toast.success(
        action === "accept" ? dict.visits.visitAcceptedToast : dict.visits.visitDeclinedToast,
      );
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusyId(null);
    }
  };

  const openReschedule = (visit: SiteVisit) => {
    setRescheduling(visit);
    setNewDate(visit.scheduledDate);
    setNewTime(visit.scheduledTime);
    setBuilderNote(visit.builderNote ?? "");
  };

  const handleRescheduleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rescheduling) return;
    setBusyId(rescheduling.id);
    try {
      await respondSiteVisit({
        visitId: rescheduling.id,
        action: "reschedule",
        scheduledDate: newDate,
        scheduledTime: newTime,
        builderNote,
      });
      toast.success(dict.visits.visitRescheduledToast, {
        description: formatVisitSlot(newDate, newTime),
      });
      setRescheduling(null);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusyId(null);
    }
  };

  if (visibleVisits.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/70 p-8 text-center">
        <CalendarClock className="mx-auto size-8 text-champagne-ink/80" />
        <p className="mt-2 font-medium text-foreground">{dict.visits.noVisitsTitle}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "client" ? dict.visits.noVisitsClientDesc : dict.visits.noVisitsBuilderDesc}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visibleVisits.map((v) => {
        const addr = displayAddress(v);
        const directionsUrl = buildGoogleDirectionsUrl(v);
        const busy = busyId === v.id;
        return (
          <article
            key={v.id}
            className="bb-card-interactive rounded-2xl border border-border bg-card p-4 sm:p-5"
          >
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
              <div className="min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-foreground">{v.projectName}</h4>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3.5 text-champagne-ink" />
                      {addr}
                    </p>
                  </div>
                  <StatusBadge tone={visitTone(v.status)}>
                    {translateEnum("visitStatuses", v.status)}
                  </StatusBadge>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Clock className="size-3.5 text-champagne-ink" />
                    {formatVisitSlot(v.scheduledDate, v.scheduledTime)}
                  </span>
                  <span className="text-muted-foreground">
                    {translateEnum("visitPurposes", v.purpose)}
                  </span>
                  {mode === "builder" && (
                    <span className="text-xs text-muted-foreground">
                      {dict.visits.requestedBy} <b className="text-foreground">{v.clientName}</b> (
                      {v.clientId})
                    </span>
                  )}
                </div>

                {v.notes && (
                  <p className="text-xs text-muted-foreground">
                    {tf(dict.visits.visitorNote, { note: v.notes })}
                  </p>
                )}
                {v.builderNote && (
                  <p className="text-xs text-champagne-ink">
                    {tf(dict.visits.scheduleNote, { note: v.builderNote })}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedMapVisit(v)}
                  >
                    <MapPin className="size-3.5" />
                    {dict.visits.viewVisitMap}
                  </Button>
                  <Button type="button" size="sm" variant="outline" asChild>
                    <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
                      <Navigation className="size-3.5" />
                      {dict.visits.getDirections}
                    </a>
                  </Button>

                  {mode === "builder" && (
                    <div className="ml-auto flex flex-wrap gap-2">
                      {v.status !== "Accepted" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleAction(v, "accept")}
                        >
                          <Check className="size-3.5" />
                          {dict.visits.accept}
                        </Button>
                      )}
                      {v.status !== "Rejected" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => openReschedule(v)}
                        >
                          <RefreshCw className="size-3.5" />
                          {dict.visits.reschedule}
                        </Button>
                      )}
                      {v.status !== "Rejected" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => void handleAction(v, "reject")}
                        >
                          <X className="size-3.5" />
                          {dict.visits.reject}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <GoogleMapCanvas
                lat={v.lat}
                lng={v.lng}
                address={v.location}
                formattedAddress={v.formattedAddress}
                placeId={v.placeId}
                title={v.projectName}
                heightClass="h-36"
              />
            </div>
          </article>
        );
      })}

      <Dialog open={!!selectedMapVisit} onOpenChange={(o) => !o && setSelectedMapVisit(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedMapVisit?.projectName}</DialogTitle>
            <DialogDescription>
              {selectedMapVisit && (
                <>
                  {displayAddress(selectedMapVisit)} ·{" "}
                  {formatVisitSlot(selectedMapVisit.scheduledDate, selectedMapVisit.scheduledTime)}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          {selectedMapVisit && (
            <GoogleMapCanvas
              lat={selectedMapVisit.lat}
              lng={selectedMapVisit.lng}
              address={selectedMapVisit.location}
              formattedAddress={selectedMapVisit.formattedAddress}
              placeId={selectedMapVisit.placeId}
              title={selectedMapVisit.projectName}
              heightClass="h-80"
              showLandmarks
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!rescheduling} onOpenChange={(o) => !o && setRescheduling(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dict.visits.rescheduleTitle}</DialogTitle>
            <DialogDescription>
              {tf(dict.visits.rescheduleDesc, { project: rescheduling?.projectName ?? "" })}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleRescheduleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="resched-date">{dict.visits.newDate}</Label>
                <Input
                  id="resched-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="resched-time">{dict.visits.newTime}</Label>
                <Input
                  id="resched-time"
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resched-note">{dict.visits.messageToVisitor}</Label>
              <Textarea
                id="resched-note"
                rows={3}
                value={builderNote}
                onChange={(e) => setBuilderNote(e.target.value)}
                placeholder={dict.visits.reschedulePlaceholder}
              />
            </div>
            <Button type="submit" className="w-full" disabled={busyId !== null}>
              {dict.visits.confirmReschedule}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
