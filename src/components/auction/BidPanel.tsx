import { useState } from "react";
import { BadgeCheck, ShieldAlert, Trophy, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatINR } from "@/lib/construction";
import { effectiveStatus, highestBid, minNextBid, placeBid, setAutoBid, type Auction, type BidResult } from "@/lib/auction";
import type { Client } from "@/lib/clients";
import { Countdown } from "./Countdown";

const STEPS = [[100000, "+₹1L"], [250000, "+₹2.5L"], [500000, "+₹5L"]] as const;

export function BidPanel({ a, me, now, update, names }: { a: Auction; me: Client; now: number | null; update: (a: Auction) => void; names: Record<string, string> }) {
  const [custom, setCustom] = useState("");
  const [max, setMax] = useState("");
  const sealed = a.mode === "sealed";
  const lead = highestBid(a);
  const mine = a.bids.filter((b) => b.clientId === me.clientId);
  const myBest = mine.reduce((m, b) => Math.max(m, b.amount), 0);
  const live = now !== null && effectiveStatus(a, now) === "Live";
  const bidder = { clientId: me.clientId, name: me.name, emdVerified: me.emdVerified };
  const base = lead ? lead.amount : a.basePrice - a.increment;

  const apply = (r: BidResult, ok: string) => {
    if (!r.ok) { toast.error(r.error); return; }
    update(r.auction);
    const top = highestBid(r.auction);
    if (sealed || top?.clientId === me.clientId) toast.success(ok);
    else toast.warning("Outbid by an auto-bid", { description: `New highest bid ${formatINR(top?.amount ?? 0)}` });
    if (r.auction.endsAt > a.endsAt) toast.info("Anti-sniping: 3 minutes added");
  };
  const bid = (amount: number) => now !== null && apply(placeBid(a, bidder, amount, now, names), sealed ? "Tender submitted" : "Bid placed");

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        {me.emdVerified
          ? <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success"><BadgeCheck className="size-3.5" />EMD Verified</span>
          : <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/15 px-2.5 py-0.5 text-xs font-medium"><ShieldAlert className="size-3.5" />EMD not verified</span>}
        <Countdown a={a} now={now} />
      </div>

      {a.status === "Reserved" ? (
        <div className={`rounded-lg p-4 text-sm ${a.winner?.clientId === me.clientId ? "bg-success/10 text-success" : "bg-muted"}`}>
          {a.winner?.clientId === me.clientId ? <><Trophy className="mb-1 size-5" /><b>You won this home!</b> Pay the booking token within 48 hours.</> : "This home has been reserved by the winning bidder."}
        </div>
      ) : !sealed && mine.length > 0 && lead && (
        lead.clientId === me.clientId
          ? <div role="status" className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm font-semibold text-success"><Trophy className="size-4" />You are the Highest Bidder</div>
          : <div role="status" className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive"><TriangleAlert className="size-4" />Outbid — highest is now {formatINR(lead.amount)}</div>
      )}

      {sealed ? (
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          <p className="text-muted-foreground">Sealed tender · other bids are hidden</p>
          <p className="mt-1">Starting price <b>{formatINR(a.basePrice)}</b></p>
          {myBest > 0 && <p className="mt-1">Your tender: <b>{formatINR(myBest)}</b></p>}
        </div>
      ) : (
        <div>
          <p className="text-xs text-muted-foreground">Current highest bid</p>
          <p data-testid="highest-bid" className="text-3xl font-semibold tracking-tight">{lead ? formatINR(lead.amount) : "No bids yet"}</p>
          <p className="text-xs text-muted-foreground">{a.bids.length} bids · min next {formatINR(minNextBid(a))}</p>
        </div>
      )}

      {me.emdVerified ? (
        <>
          {!sealed && (
            <div className="grid grid-cols-3 gap-2">
              {STEPS.map(([inc, label]) => (
                <Button key={label} variant="outline" disabled={!live || lead?.clientId === me.clientId} onClick={() => bid(base + Math.max(inc, a.increment))}>{label}</Button>
              ))}
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="custom">{sealed ? "Your tender amount (₹)" : "Custom bid (₹)"}</Label>
            <div className="flex gap-2">
              <Input className="min-w-0" id="custom" type="number" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={String(sealed ? a.basePrice : minNextBid(a))} />
              <Button disabled={!live || !custom} onClick={() => { bid(Number(custom)); setCustom(""); }}>{sealed ? "Submit" : "Bid"}</Button>
            </div>
          </div>
          {!sealed && (
            <div className="space-y-1.5 border-t pt-4">
              <Label htmlFor="max">Max Auto-Bid (optional)</Label>
              <div className="flex gap-2">
                <Input className="min-w-0" id="max" type="number" value={max} onChange={(e) => setMax(e.target.value)} placeholder="e.g. 14500000" />
                <Button variant="secondary" disabled={!live || !max} onClick={() => now !== null && apply(setAutoBid(a, bidder, Number(max), now, names), "Auto-bid set")}>Set</Button>
              </div>
              {a.autoBids[me.clientId] && <p className="text-xs text-muted-foreground">We'll bid for you up to {formatINR(a.autoBids[me.clientId] ?? 0)}.</p>}
            </div>
          )}
        </>
      ) : (
        <p className="rounded-lg bg-warning/10 p-3 text-sm">Your builder must verify your EMD (Earnest Money Deposit) before you can bid.</p>
      )}
    </div>
  );
}
