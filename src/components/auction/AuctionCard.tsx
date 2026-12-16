import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Building2, MapPin } from "lucide-react";
import { formatINR } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { highestBid, type Auction } from "@/lib/auction";
import { Countdown } from "./Countdown";

export function AuctionCard({
  a,
  now,
  to,
}: {
  a: Auction;
  now: number | null;
  to: "builder" | "client" | "user";
}) {
  const { dict, tf, translateEnum } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);
  const lead = highestBid(a);
  const hideSealed = a.mode === "sealed" && to !== "builder";
  const body = (
    <>
      <div className="relative overflow-hidden">
        {imgFailed ? (
          <div className="flex aspect-[16/10] w-full items-center justify-center bg-gradient-to-br from-charcoal/15 via-champagne/10 to-secondary">
            <Building2 className="size-12 text-muted-foreground/40" />
          </div>
        ) : (
          <img
            src={a.image}
            alt={a.title}
            width={1536}
            height={1024}
            onError={() => setImgFailed(true)}
            className="aspect-[16/10] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-champagne/40 bg-charcoal/85 px-2.5 py-1 text-xs font-medium text-champagne backdrop-blur-md">
          <BadgeCheck className="size-3.5" />
          {dict.auction.verifiedPassportBadge}
        </span>
        <span className="absolute bottom-3 right-3">
          <Countdown a={a} now={now} />
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground transition-colors duration-200 group-hover:text-champagne-ink">
            {a.title}
          </p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3 text-champagne-ink" />
            {a.location} · {translateEnum("auctionModes", a.mode)}
          </p>
        </div>
        <div className="flex items-end justify-between border-t border-border pt-3">
          <div>
            <p className="text-xs text-muted-foreground">
              {hideSealed
                ? dict.auction.startingPrice
                : lead
                  ? dict.auction.currentHighestBid
                  : dict.auction.startingPrice}
            </p>
            <p className="text-lg font-bold tracking-tight text-foreground">
              {hideSealed ? formatINR(a.basePrice) : formatINR(lead?.amount ?? a.basePrice)}
            </p>
          </div>
          <p className="rounded-full border border-border bg-secondary/75 px-2.5 py-0.5 text-xs text-muted-foreground">
            {tf(dict.auction.bidsCount, { count: a.bids.length })}
          </p>
        </div>
      </div>
    </>
  );
  const cls =
    "bb-card-interactive group block overflow-hidden rounded-2xl border border-border bg-card";
  return to === "builder" ? (
    <Link to="/builder/auctions/$auctionId" params={{ auctionId: a.id }} className={cls}>
      {body}
    </Link>
  ) : to === "user" ? (
    <Link to="/user/auctions/$auctionId" params={{ auctionId: a.id }} className={cls}>
      {body}
    </Link>
  ) : (
    <Link to="/client/auctions/$auctionId" params={{ auctionId: a.id }} className={cls}>
      {body}
    </Link>
  );
}
