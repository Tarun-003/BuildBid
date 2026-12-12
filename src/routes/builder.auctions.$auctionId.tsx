import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Pause, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Countdown } from "@/components/auction/Countdown";
import { InvoiceCard } from "@/components/auction/InvoiceCard";
import { useNow } from "@/components/auction/useNow";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/construction";
import { acceptWinningBid, effectiveStatus, extendAuction, highestBid, pauseAuction, reserveMet, resumeAuction } from "@/lib/auction";

export const Route = createFileRoute("/builder/auctions/$auctionId")({
  head: () => ({ meta: [{ title: "Auction Control — BuildBid" }, { name: "description", content: "Live auction controls." }, { property: "og:title", content: "Auction Control — BuildBid" }, { property: "og:description", content: "Live auction controls." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AuctionControl,
});

function AuctionControl() {
  const { auctionId } = Route.useParams();
  const { auctions, updateAuction, updateProject } = useStore();
  const now = useNow();
  const a = auctions.find((x) => x.id === auctionId);
  if (!a) return <p>Auction not found. <Link to="/builder/auctions" className="underline">Back</Link></p>;
  const lead = highestBid(a);
  const st = now === null ? a.status : effectiveStatus(a, now);
  const sealedHidden = a.mode === "sealed" && st !== "Ended" && st !== "Reserved";
  const t = () => now ?? Date.now();
  return (
    <div className="space-y-6">
      <Link to="/builder/auctions" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />All auctions</Link>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0"><h1 className="text-2xl font-semibold tracking-tight">{a.title}</h1><p className="text-sm text-muted-foreground">{a.location} · {a.mode === "live" ? "Live Open Bidding" : "Sealed Tender"}</p></div>
        <Countdown a={a} now={now} large />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border bg-card p-4 md:col-span-2"><p className="text-xs text-muted-foreground">Live highest bid</p><p className="text-3xl font-semibold">{sealedHidden ? "Sealed until close" : lead ? formatINR(lead.amount) : "—"}</p><p className="text-sm text-muted-foreground">{sealedHidden ? `${a.bids.length} tenders submitted` : lead ? `${lead.name} · ${lead.clientId}` : "No bids yet"}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Hidden reserve</p><p className="text-lg font-semibold">{formatINR(a.reservePrice)}</p>{!sealedHidden && reserveMet(a) ? <StatusBadge tone="success">Reserve met</StatusBadge> : <StatusBadge tone="warning">{sealedHidden ? "Hidden until close" : "Below reserve"}</StatusBadge>}</div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Base · Increment</p><p className="text-sm font-semibold">{formatINR(a.basePrice)}</p><p className="text-sm">+{formatINR(a.increment)}</p><p className="text-xs text-muted-foreground">{a.extensions} anti-snipe extension{a.extensions === 1 ? "" : "s"}</p></div>
      </div>
      {a.status !== "Reserved" && (
        <div className="flex flex-wrap gap-2">
          {a.status === "Paused"
            ? <Button variant="outline" onClick={() => updateAuction(a.id, (x) => resumeAuction(x, t()))}><Play className="size-4" />Resume timer</Button>
            : <Button variant="outline" disabled={st !== "Live"} onClick={() => updateAuction(a.id, (x) => pauseAuction(x, t()))}><Pause className="size-4" />Pause timer</Button>}
          <Button variant="outline" onClick={() => updateAuction(a.id, (x) => extendAuction(x, 5 * 60000, t()))}><Plus className="size-4" />Extend 5 min</Button>
          <Button className="bg-success text-success-foreground hover:bg-success/90" disabled={!lead || !reserveMet(a) || sealedHidden}
            onClick={() => { updateAuction(a.id, (x) => acceptWinningBid(x, t())); updateProject(a.projectId, (p) => ({ ...p, status: "Reserved" })); toast.success("Home reserved", { description: "Booking Token Invoice generated (48 hours)." }); }}>
            <CheckCircle2 className="size-4" />Accept Winning Bid
          </Button>
        </div>
      )}
      {a.status === "Reserved" && <StatusBadge tone="success">Reserved</StatusBadge>}
      <InvoiceCard a={a} now={now} />
      <section className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground"><tr><th className="p-3">Bidder</th><th className="p-3">Client ID</th><th className="p-3">Amount</th><th className="p-3">Time</th></tr></thead>
          <tbody>
            {[...(sealedHidden ? [] : a.bids)].sort((x, y) => y.amount - x.amount).map((b, i) => (
              <tr key={`${b.clientId}-${b.amount}`} className="border-b last:border-0">
                <td className="p-3 font-medium">{b.name}{i === 0 && <span className="ml-2"><StatusBadge tone="success">Highest</StatusBadge></span>}{b.auto && <span className="ml-2 text-xs text-muted-foreground">auto</span>}</td>
                <td className="p-3 font-mono">{b.clientId}</td>
                <td className="p-3">{formatINR(b.amount)}</td>
                <td className="p-3 text-muted-foreground">{now === null ? "" : new Date(b.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
              </tr>
            ))}
            {(sealedHidden || a.bids.length === 0) && <tr><td colSpan={4} className="p-4 text-muted-foreground">{sealedHidden ? "Tenders are hidden until the countdown ends." : "No bids yet."}</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
