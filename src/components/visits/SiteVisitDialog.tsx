import { useEffect, useState, type FormEvent } from "react";
import { CalendarPlus, MapPin } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { GoogleMapCanvas } from "@/components/maps/GoogleMapCanvas";
import { displayAddress, type SiteLocationLike } from "@/lib/google-maps";
import { addDays } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { SITE_VISIT_PURPOSES } from "@/lib/site-visits";
import { useStore } from "@/lib/store";

interface SiteVisitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectName: string;
  auctionId?: string | null;
  location: SiteLocationLike;
  defaultPurpose?: string;
}

export function SiteVisitDialog({
  open,
  onOpenChange,
  projectId,
  projectName,
  auctionId = null,
  location,
  defaultPurpose,
}: SiteVisitDialogProps) {
  const { requestSiteVisit } = useStore();
  const { dict, translateEnum, translateError, formatVisitSlot } = useI18n();
  const minDate = addDays(new Date().toISOString().slice(0, 10), 1);
  const [date, setDate] = useState(minDate);
  const [time, setTime] = useState("11:00");
  const [purpose, setPurpose] = useState<string>(defaultPurpose ?? SITE_VISIT_PURPOSES[0]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDate(addDays(new Date().toISOString().slice(0, 10), 1));
      setTime("11:00");
      setPurpose(defaultPurpose ?? SITE_VISIT_PURPOSES[0]);
      setNotes("");
    }
  }, [open, defaultPurpose]);

  const address = displayAddress(location);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await requestSiteVisit({
        projectId,
        auctionId,
        requestedDate: date,
        requestedTime: time,
        purpose,
        notes,
      });
      toast.success(dict.visits.visitRequestedToast, {
        description: `${projectName} · ${formatVisitSlot(date, time)}`,
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="size-4 text-champagne-ink" />
            {dict.visits.requestTitle}
          </DialogTitle>
          <DialogDescription>{projectName}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 rounded-xl border border-border bg-secondary/45 p-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <MapPin className="size-3.5 text-champagne-ink" />
              {address}
            </p>
            <GoogleMapCanvas
              lat={location.lat}
              lng={location.lng}
              address={location.location}
              formattedAddress={location.formattedAddress}
              placeId={location.placeId}
              title={projectName}
              heightClass="h-36"
            />
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="visit-date">{dict.visits.preferredDate}</Label>
                <Input
                  id="visit-date"
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="visit-time">{dict.visits.preferredTime}</Label>
                <Input
                  id="visit-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{dict.visits.visitPurpose}</Label>
              <Select value={purpose} onValueChange={setPurpose}>
                <SelectTrigger aria-label={dict.visits.visitPurpose}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SITE_VISIT_PURPOSES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {translateEnum("visitPurposes", p)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="visit-notes">{dict.visits.notesOptional}</Label>
              <Textarea
                id="visit-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={dict.visits.notesPlaceholder}
              />
            </div>

            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? dict.visits.sendingRequest : dict.visits.submitVisitRequest}
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
