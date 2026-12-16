import { useState, type FormEvent } from "react";
import { Gavel } from "lucide-react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { AuctionMode } from "@/lib/auction";
import type { Project } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";

export interface LaunchConfig {
  mode: AuctionMode;
  basePrice: number;
  reservePrice: number;
  increment: number;
  durationMs: number;
  startsAt?: number | null;
}

export function LaunchAuctionDialog({
  p,
  open,
  onOpenChange,
  onLaunch,
}: {
  p: Project;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onLaunch: (config: LaunchConfig) => Promise<void>;
}) {
  const { dict, tf, translateError } = useI18n();
  const [mode, setMode] = useState<AuctionMode>("live");
  const [scheduleLater, setScheduleLater] = useState(false);
  const [startOffsetHours, setStartOffsetHours] = useState("2");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => Number(f.get(k));
    const base = n("base"),
      reserve = n("reserve"),
      inc = n("inc"),
      mins = n("hours") * 60 + n("mins");
    if (reserve < base) return setErr(dict.auction.reservePriceError);
    if (mins <= 0) return setErr(dict.auction.countdownZeroError);
    const offsetHrs = Number(startOffsetHours);
    const startsAt =
      scheduleLater && Number.isFinite(offsetHrs) && offsetHrs > 0
        ? Date.now() + offsetHrs * 3600000
        : null;
    setBusy(true);
    setErr("");
    try {
      await onLaunch({
        mode,
        basePrice: base,
        reservePrice: reserve,
        increment: inc,
        durationMs: mins * 60000,
        startsAt,
      });
    } catch (error) {
      setErr(translateError(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gavel className="size-5" />
            {dict.auction.releaseForBidTitle}
          </DialogTitle>
          <DialogDescription>
            {tf(dict.auction.releaseForBidDesc, { name: p.name })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="base">{dict.auction.startingBasePrice}</Label>
              <Input
                id="base"
                name="base"
                type="number"
                min={1}
                required
                defaultValue={Math.round(p.baseBudget * 1.25)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reserve">{dict.auction.hiddenReservePrice}</Label>
              <Input
                id="reserve"
                name="reserve"
                type="number"
                min={1}
                required
                defaultValue={Math.round(p.baseBudget * 1.4)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inc">{dict.auction.minBidIncrement}</Label>
              <Input id="inc" name="inc" type="number" min={1000} required defaultValue={100000} />
            </div>
            <div className="space-y-1.5">
              <Label>{dict.auction.countdownTimer}</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input aria-label="Hours" name="hours" type="number" min={0} defaultValue={0} />
                <Input
                  aria-label="Minutes"
                  name="mins"
                  type="number"
                  min={0}
                  max={59}
                  defaultValue={30}
                />
              </div>
              <p className="text-xs text-muted-foreground">{dict.auction.hoursMinutesHint}</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label>{dict.auction.auctionModeLabel}</Label>
            <RadioGroup
              value={mode}
              onValueChange={(v) => setMode(v as AuctionMode)}
              className="grid gap-2 sm:grid-cols-2"
            >
              {(
                [
                  ["live", dict.auction.liveModeTitle, dict.auction.liveModeDesc],
                  ["sealed", dict.auction.sealedModeTitle, dict.auction.sealedModeDesc],
                ] as const
              ).map(([v, t, d]) => (
                <label
                  key={v}
                  className={`flex cursor-pointer gap-2 rounded-lg border p-3 transition-all duration-200 hover:border-primary/45 hover:bg-accent/35 ${mode === v ? "border-primary bg-accent/25 ring-2 ring-primary/20" : "border-border"}`}
                >
                  <RadioGroupItem value={v} aria-label={t} className="mt-0.5" />
                  <span>
                    <span className="block text-sm font-medium">{t}</span>
                    <span className="text-xs text-muted-foreground">{d}</span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="schedule-later" className="text-sm font-medium">
                {dict.auction.scheduleLaterLabel}
              </Label>
              <input
                id="schedule-later"
                type="checkbox"
                checked={scheduleLater}
                onChange={(e) => setScheduleLater(e.target.checked)}
                className="size-4 accent-[#c6a875]"
              />
            </div>
            {scheduleLater && (
              <div className="flex items-center gap-2 pt-1">
                <Label
                  htmlFor="start-offset"
                  className="whitespace-nowrap text-xs text-muted-foreground"
                >
                  {dict.auction.startsInHours}
                </Label>
                <Input
                  id="start-offset"
                  type="number"
                  min={1}
                  max={720}
                  value={startOffsetHours}
                  onChange={(e) => setStartOffsetHours(e.target.value)}
                  className="h-8 w-24"
                />
              </div>
            )}
          </div>
          <p className="rounded-md bg-warning/10 p-3 text-xs">{dict.auction.antiSnipingNote}</p>
          {err && (
            <p role="alert" className="text-sm text-destructive">
              {err}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? dict.auction.launching : dict.auction.launchAuctionBtn}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
