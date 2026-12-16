import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, ShieldAlert, Trophy, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatINR } from "@/lib/construction";
import {
  effectiveStatus,
  highestBid,
  minNextBid,
  placeBid,
  setAutoBid,
  type Auction,
} from "@/lib/auction";
import { useI18n } from "@/lib/i18n";
import type { BidActionResult } from "@/lib/store";
import { Countdown } from "./Countdown";

const STEPS = [
  [100000, "+₹1L"],
  [250000, "+₹2.5L"],
  [500000, "+₹5L"],
] as const;

export interface BidPanelParticipant {
  clientId: string;
  name: string;
  emdVerified: boolean;
}

export function BidPanel({
  a,
  me,
  now,
  names,
  onPlaceBid,
  onSetAutoBid,
  verificationMessage,
  verificationActionTo,
  verificationActionLabel,
}: {
  a: Auction;
  me: BidPanelParticipant;
  now: number | null;
  names: Record<string, string>;
  onPlaceBid: (amount: number) => Promise<BidActionResult>;
  onSetAutoBid: (max: number) => Promise<BidActionResult>;
  verificationMessage?: string;
  verificationActionTo?: "/user/dashboard";
  verificationActionLabel?: string;
}) {
  const { dict, tf, translateError } = useI18n();
  const [custom, setCustom] = useState("");
  const [max, setMax] = useState("");
  const [busy, setBusy] = useState(false);
  const sealed = a.mode === "sealed";
  const lead = highestBid(a);
  const mine = a.bids.filter((b) => b.clientId === me.clientId);
  const myBest = mine.reduce((m, b) => Math.max(m, b.amount), 0);
  const live = now !== null && effectiveStatus(a, now) === "Live";
  const bidder = { clientId: me.clientId, name: me.name, emdVerified: me.emdVerified };
  const base = lead ? lead.amount : a.basePrice - a.increment;

  const submitBid = async (amount: number) => {
    if (now === null || busy) return;
    const preview = placeBid(a, bidder, amount, now, names);
    if (!preview.ok) {
      toast.error(translateError(preview.error));
      return;
    }
    setBusy(true);
    try {
      const result = await onPlaceBid(amount);
      if (sealed) toast.success(dict.auction.tenderSubmittedToast);
      else if (result.highestClientRef === me.clientId) toast.success(dict.auction.bidPlacedToast);
      else if (result.highestAmount) {
        toast.warning(dict.auction.outbidAutoToast, {
          description: tf(dict.auction.outbidAutoToastDesc, {
            amount: formatINR(result.highestAmount),
          }),
        });
      }
      if ((result.extensions ?? a.extensions) > a.extensions)
        toast.info(dict.auction.antiSnipingToast);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusy(false);
    }
  };

  const submitAutoBid = async (limit: number) => {
    if (now === null || busy) return;
    const preview = setAutoBid(a, bidder, limit, now, names);
    if (!preview.ok) {
      toast.error(translateError(preview.error));
      return;
    }
    setBusy(true);
    try {
      const result = await onSetAutoBid(limit);
      if (result.highestClientRef === me.clientId) toast.success(dict.auction.autoBidSetToast);
      else if (result.highestAmount) {
        toast.warning(dict.auction.outbidAutoToast, {
          description: tf(dict.auction.outbidAutoToastDesc, {
            amount: formatINR(result.highestAmount),
          }),
        });
      }
      if ((result.extensions ?? a.extensions) > a.extensions)
        toast.info(dict.auction.antiSnipingToast);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        {me.emdVerified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/35 bg-success/12 px-2.5 py-0.5 text-xs font-medium text-success backdrop-blur-md">
            <BadgeCheck className="size-3.5" />
            {dict.auction.emdVerified}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 text-xs font-medium text-warning-foreground backdrop-blur-md dark:text-gold">
            <ShieldAlert className="size-3.5" />
            {dict.auction.emdNotVerified}
          </span>
        )}
        <Countdown a={a} now={now} />
      </div>

      {a.status === "Reserved" ? (
        <div
          className={`rounded-lg p-4 text-sm ${a.winner?.clientId === me.clientId ? "bg-success/10 text-success" : "bg-muted"}`}
        >
          {a.winner?.clientId === me.clientId ? (
            <>
              <Trophy className="mb-1 size-5" />
              <b>{dict.auction.youWonTitle}</b> {dict.auction.youWonDesc}
            </>
          ) : (
            dict.auction.reservedByWinner
          )}
        </div>
      ) : (
        !sealed &&
        mine.length > 0 &&
        lead &&
        (lead.clientId === me.clientId ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm font-semibold text-success"
          >
            <Trophy className="size-4" />
            {dict.auction.highestBidderStatus}
          </div>
        ) : (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive"
          >
            <TriangleAlert className="size-4" />
            {tf(dict.auction.outbidStatus, { amount: formatINR(lead.amount) })}
          </div>
        ))
      )}

      {sealed ? (
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          <p className="text-muted-foreground">{dict.auction.sealedOtherHidden}</p>
          <p className="mt-1">
            {dict.auction.startingPrice} <b>{formatINR(a.basePrice)}</b>
          </p>
          {myBest > 0 && (
            <p className="mt-1">
              {dict.client.yourTender} <b>{formatINR(myBest)}</b>
            </p>
          )}
        </div>
      ) : (
        <div>
          <p className="text-xs text-muted-foreground">{dict.auction.currentHighestBid}</p>
          <p data-testid="highest-bid" className="text-3xl font-semibold tracking-tight">
            {lead ? formatINR(lead.amount) : dict.auction.noBidsYet}
          </p>
          <p className="text-xs text-muted-foreground">
            {tf(dict.auction.bidsCount, { count: a.bids.length })} ·{" "}
            {tf(dict.auction.minNext, { amount: formatINR(minNextBid(a)) })}
          </p>
        </div>
      )}

      {me.emdVerified ? (
        <>
          {!sealed && (
            <div className="grid grid-cols-3 gap-2">
              {STEPS.map(([inc, label]) => (
                <Button
                  key={label}
                  variant="outline"
                  disabled={busy || !live || lead?.clientId === me.clientId}
                  onClick={() => void submitBid(base + Math.max(inc, a.increment))}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="custom">
              {sealed ? dict.auction.yourTenderAmount : dict.auction.customBidAmount}
            </Label>
            <div className="flex gap-2">
              <Input
                className="min-w-0"
                id="custom"
                type="number"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder={String(sealed ? a.basePrice : minNextBid(a))}
              />
              <Button
                disabled={busy || !live || !custom}
                onClick={() => {
                  void submitBid(Number(custom));
                  setCustom("");
                }}
              >
                {sealed ? dict.common.submit : dict.marketplace.auctionBtn}
              </Button>
            </div>
          </div>
          {!sealed && (
            <div className="space-y-1.5 border-t pt-4">
              <Label htmlFor="max">{dict.auction.maxAutoBidOptional}</Label>
              <div className="flex gap-2">
                <Input
                  className="min-w-0"
                  id="max"
                  type="number"
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                  placeholder="e.g. 14500000"
                />
                <Button
                  variant="secondary"
                  disabled={busy || !live || !max}
                  onClick={() => {
                    void submitAutoBid(Number(max));
                    setMax("");
                  }}
                >
                  {dict.auction.setBtn}
                </Button>
              </div>
              {a.autoBids[me.clientId] && (
                <p className="text-xs text-muted-foreground">
                  {tf(dict.auction.autoBidHelper, {
                    amount: formatINR(a.autoBids[me.clientId] ?? 0),
                  })}
                </p>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3 rounded-lg bg-warning/10 p-3 text-sm">
          <p>{verificationMessage ?? dict.auction.emdRequiredMessage}</p>
          {verificationActionTo && (
            <Button size="sm" variant="outline" className="w-full" asChild>
              <Link to={verificationActionTo}>
                {verificationActionLabel ?? dict.auction.completeVerification}
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
