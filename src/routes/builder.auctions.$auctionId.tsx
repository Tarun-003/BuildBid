import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Pause, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Countdown } from "@/components/auction/Countdown";
import { InvoiceCard } from "@/components/auction/InvoiceCard";
import { useNow } from "@/components/auction/useNow";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { displayAddress } from "@/lib/google-maps";
import { formatINR } from "@/lib/construction";
import { effectiveStatus, highestBid, reserveMet } from "@/lib/auction";

export const Route = createFileRoute("/builder/auctions/$auctionId")({
  head: () => ({
    meta: [
      { title: "Auction Control — BuildBid" },
      { name: "description", content: "Live auction controls." },
      { property: "og:title", content: "Auction Control — BuildBid" },
      { property: "og:description", content: "Live auction controls." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuctionControl,
});

function AuctionControl() {
  const { auctionId } = Route.useParams();
  const { auctions, controlAuction } = useStore();
  const { dict, tf, translateEnum, translateError, formatTime } = useI18n();
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const a = auctions.find((x) => x.id === auctionId);
  if (!a)
    return (
      <p>
        {dict.builder.auctionNotFound}{" "}
        <Link to="/builder/auctions" className="underline">
          {dict.common.back}
        </Link>
      </p>
    );
  const lead = highestBid(a);
  const st = now === null ? a.status : effectiveStatus(a, now);
  const sealedHidden = a.mode === "sealed" && st !== "Ended" && st !== "Reserved";

  const runControl = async (
    action: "pause" | "resume" | "extend" | "accept",
    extensionMs = 0,
    onSuccess?: () => void,
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      await controlAuction(a.id, action, extensionMs);
      onSuccess?.();
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/builder/auctions"
        className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
        {dict.builder.allAuctions}
      </Link>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{a.title}</h1>
          <p className="text-sm text-muted-foreground">
            {displayAddress(a)} · {translateEnum("auctionModes", a.mode)}
          </p>
        </div>
        <Countdown a={a} now={now} large />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <div className="bb-card-interactive rounded-xl border border-border bg-card p-4 md:col-span-2">
          <p className="text-xs text-muted-foreground">{dict.builder.liveHighestBid}</p>
          <p className="text-3xl font-semibold">
            {sealedHidden ? dict.builder.sealedUntilClose : lead ? formatINR(lead.amount) : "—"}
          </p>
          <p className="text-sm text-muted-foreground">
            {sealedHidden
              ? tf(dict.builder.tendersSubmitted, { count: a.bids.length })
              : lead
                ? `${lead.name} · ${lead.clientId}`
                : dict.builder.noBidsYet}
          </p>
        </div>
        <div className="bb-card-interactive rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{dict.builder.hiddenReserve}</p>
          <p className="text-lg font-semibold">{formatINR(a.reservePrice)}</p>
          {!sealedHidden && reserveMet(a) ? (
            <StatusBadge tone="success">{dict.builder.reserveMet}</StatusBadge>
          ) : (
            <StatusBadge tone="warning">
              {sealedHidden ? dict.builder.hiddenUntilClose : dict.builder.belowReserve}
            </StatusBadge>
          )}
        </div>
        <div className="bb-card-interactive rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{dict.builder.baseIncrement}</p>
          <p className="text-sm font-semibold">{formatINR(a.basePrice)}</p>
          <p className="text-sm">+{formatINR(a.increment)}</p>
          <p className="text-xs text-muted-foreground">
            {tf(dict.builder.antiSnipeCount, { count: a.extensions })}
          </p>
        </div>
      </div>
      {a.status !== "Reserved" && (
        <div className="flex flex-wrap gap-2">
          {a.status === "Paused" ? (
            <Button variant="outline" disabled={busy} onClick={() => void runControl("resume")}>
              <Play className="size-4" />
              {dict.builder.resumeTimer}
            </Button>
          ) : (
            <Button
              variant="outline"
              disabled={busy || st !== "Live"}
              onClick={() => void runControl("pause")}
            >
              <Pause className="size-4" />
              {dict.builder.pauseTimer}
            </Button>
          )}
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => void runControl("extend", 5 * 60000)}
          >
            <Plus className="size-4" />
            {dict.builder.extend5Min}
          </Button>
          <Button
            className="bg-success text-success-foreground hover:bg-success/90"
            disabled={busy || !lead || !reserveMet(a) || sealedHidden}
            onClick={() =>
              void runControl("accept", 0, () =>
                toast.success(dict.builder.homeReservedToast, {
                  description: dict.builder.homeReservedDesc,
                }),
              )
            }
          >
            <CheckCircle2 className="size-4" />
            {dict.builder.acceptWinningBid}
          </Button>
        </div>
      )}
      {a.status === "Reserved" && (
        <StatusBadge tone="success">{translateEnum("auctionStatuses", "Reserved")}</StatusBadge>
      )}
      <InvoiceCard a={a} now={now} />
      <section className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="p-3.5">{dict.builder.colBidder}</th>
              <th className="p-3.5">{dict.builder.colClientId}</th>
              <th className="p-3.5">{dict.builder.colAmount}</th>
              <th className="p-3.5">{dict.builder.colTime}</th>
            </tr>
          </thead>
          <tbody>
            {[...(sealedHidden ? [] : a.bids)]
              .sort((x, y) => y.amount - x.amount)
              .map((b, i) => (
                <tr
                  key={`${b.clientId}-${b.amount}`}
                  className="border-b border-border/70 transition-colors duration-150 last:border-0 hover:bg-accent/40"
                >
                  <td className="p-3 font-medium">
                    {b.name}
                    {i === 0 && (
                      <span className="ml-2">
                        <StatusBadge tone="success">{dict.builder.highestBadge}</StatusBadge>
                      </span>
                    )}
                    {b.auto && (
                      <span className="ml-2 text-xs text-muted-foreground">{dict.common.auto}</span>
                    )}
                  </td>
                  <td className="p-3 font-mono">{b.clientId}</td>
                  <td className="p-3">{formatINR(b.amount)}</td>
                  <td className="p-3 text-muted-foreground">
                    {now === null ? "" : formatTime(b.at)}
                  </td>
                </tr>
              ))}
            {(sealedHidden || a.bids.length === 0) && (
              <tr>
                <td colSpan={4} className="p-4 text-muted-foreground">
                  {sealedHidden ? dict.builder.tendersHiddenMsg : dict.builder.noBidsYet}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
