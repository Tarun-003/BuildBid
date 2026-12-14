import { useState, type FormEvent } from "react";
import { Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { AuctionMode } from "@/lib/auction";
import type { Project } from "@/lib/construction";

export interface LaunchConfig { mode: AuctionMode; basePrice: number; reservePrice: number; increment: number; durationMs: number }

export function LaunchAuctionDialog({ p, open, onOpenChange, onLaunch }: { p: Project; open: boolean; onOpenChange: (o: boolean) => void; onLaunch: (config: LaunchConfig) => Promise<void> }) {
  const [mode, setMode] = useState<AuctionMode>("live");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => Number(f.get(k));
    const base = n("base"), reserve = n("reserve"), inc = n("inc"), mins = n("hours") * 60 + n("mins");
    if (reserve < base) return setErr("Reserve price should be at least the starting price.");
    if (mins <= 0) return setErr("Set a countdown longer than zero.");
    setBusy(true);
    setErr("");
    try {
      await onLaunch({ mode, basePrice: base, reservePrice: reserve, increment: inc, durationMs: mins * 60000 });
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not launch the auction.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Gavel className="size-5" />Release for Bid</DialogTitle>
          <DialogDescription>Generates the Construction Passport and opens {p.name} to EMD-verified bidders.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="base">Starting Base Price (₹)</Label><Input id="base" name="base" type="number" min={1} required defaultValue={Math.round(p.baseBudget * 1.25)} /></div>
            <div className="space-y-1.5"><Label htmlFor="reserve">Hidden Reserve Price (₹)</Label><Input id="reserve" name="reserve" type="number" min={1} required defaultValue={Math.round(p.baseBudget * 1.4)} /></div>
            <div className="space-y-1.5"><Label htmlFor="inc">Minimum Bid Increment (₹)</Label><Input id="inc" name="inc" type="number" min={1000} required defaultValue={100000} /></div>
            <div className="space-y-1.5"><Label>Countdown Timer</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input aria-label="Hours" name="hours" type="number" min={0} defaultValue={0} />
                <Input aria-label="Minutes" name="mins" type="number" min={0} max={59} defaultValue={30} />
              </div>
              <p className="text-xs text-muted-foreground">Hours · Minutes</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Auction Mode</Label>
            <RadioGroup value={mode} onValueChange={(v) => setMode(v as AuctionMode)} className="grid gap-2 sm:grid-cols-2">
              {([["live", "Live Open Bidding", "Bidders see the highest bid in real time."], ["sealed", "Sealed Tender", "Bids stay hidden until the builder reviews."]] as const).map(([v, t, d]) => (
                <label key={v} className={`flex cursor-pointer gap-2 rounded-lg border p-3 ${mode === v ? "border-primary ring-2 ring-primary/20" : ""}`}>
                  <RadioGroupItem value={v} aria-label={t} className="mt-0.5" />
                  <span><span className="block text-sm font-medium">{t}</span><span className="text-xs text-muted-foreground">{d}</span></span>
                </label>
              ))}
            </RadioGroup>
          </div>
          <p className="rounded-md bg-warning/10 p-3 text-xs">Anti-sniping: a bid in the final 2 minutes adds 3 minutes to the countdown.</p>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Launching…" : "Generate Passport & Launch Auction"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
