import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin } from "lucide-react";
import { formatINR } from "@/lib/construction";
import { highestBid, type Auction } from "@/lib/auction";
import { Countdown } from "./Countdown";

export function AuctionCard({ a, now, to }: { a: Auction; now: number | null; to: "builder" | "client" }) {
  const lead = highestBid(a);
  const body = (
    <>
      <div className="relative">
        <img src={a.image} alt={a.title} width={1536} height={1024} className="aspect-[16/10] w-full object-cover" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-xs font-medium text-success"><BadgeCheck className="size-3.5" />Verified Construction Passport</span>
        <span className="absolute bottom-3 right-3"><Countdown a={a} now={now} /></span>
      </div>
      <div className="space-y-3 p-4">
        <div className="min-w-0"><p className="truncate font-semibold">{a.title}</p><p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{a.location} · {a.mode === "live" ? "Live Open Bidding" : "Sealed Tender"}</p></div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{a.mode === "sealed" && to === "client" ? "Starting price" : "Current highest bid"}</p>
            <p className="text-lg font-semibold">{a.mode === "sealed" && to === "client" ? formatINR(a.basePrice) : formatINR(lead?.amount ?? a.basePrice)}</p>
          </div>
          <p className="text-sm text-muted-foreground">{a.bids.length} bids</p>
        </div>
      </div>
    </>
  );
  const cls = "block overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md";
  return to === "builder"
    ? <Link to="/builder/auctions/$auctionId" params={{ auctionId: a.id }} className={cls}>{body}</Link>
    : <Link to="/client/auctions/$auctionId" params={{ auctionId: a.id }} className={cls}>{body}</Link>;
}
