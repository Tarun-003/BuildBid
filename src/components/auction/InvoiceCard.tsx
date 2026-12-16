import { Receipt } from "lucide-react";
import { formatINR } from "@/lib/construction";
import { formatCountdown, TOKEN_RATE, type Auction } from "@/lib/auction";
import { useI18n } from "@/lib/i18n";

export function InvoiceCard({ a, now }: { a: Auction; now: number | null }) {
  const { dict, tf, formatDateTime } = useI18n();
  if (!a.invoice || !a.winner) return null;
  const left = now === null ? null : a.invoice.dueAt - now;
  const leftStr =
    left !== null && left > 0 ? tf(dict.auction.leftSuffix, { time: formatCountdown(left) }) : "";
  return (
    <div className="rounded-xl border border-success/40 bg-card p-5">
      <p className="flex items-center gap-2 font-semibold">
        <Receipt className="size-5 text-success" />
        {dict.auction.bookingTokenInvoice}
      </p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">{dict.auction.invoiceNo}</dt>
          <dd className="font-mono">{a.invoice.id}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{dict.auction.winningBidder}</dt>
          <dd>
            {a.winner.name}{" "}
            <span className="font-mono text-muted-foreground">{a.winner.clientId}</span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{dict.auction.winningBid}</dt>
          <dd>{formatINR(a.winner.amount)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {tf(dict.auction.bookingTokenRate, { rate: TOKEN_RATE * 100 })}
          </dt>
          <dd className="text-lg font-semibold">{formatINR(a.invoice.amount)}</dd>
        </div>
      </dl>
      <p className="mt-3 rounded-md bg-warning/10 p-2 text-xs">
        {tf(dict.auction.invoiceDueNote, {
          date: formatDateTime(a.invoice.dueAt),
          left: leftStr,
        })}
      </p>
    </div>
  );
}
