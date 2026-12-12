import { Receipt } from "lucide-react";
import { formatINR } from "@/lib/construction";
import { formatCountdown, TOKEN_RATE, type Auction } from "@/lib/auction";

export function InvoiceCard({ a, now }: { a: Auction; now: number | null }) {
  if (!a.invoice || !a.winner) return null;
  const left = now === null ? null : a.invoice.dueAt - now;
  return (
    <div className="rounded-xl border border-success/40 bg-card p-5">
      <p className="flex items-center gap-2 font-semibold"><Receipt className="size-5 text-success" />Booking Token Invoice</p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Invoice no.</dt><dd className="font-mono">{a.invoice.id}</dd></div>
        <div><dt className="text-muted-foreground">Winning bidder</dt><dd>{a.winner.name} <span className="font-mono text-muted-foreground">{a.winner.clientId}</span></dd></div>
        <div><dt className="text-muted-foreground">Winning bid</dt><dd>{formatINR(a.winner.amount)}</dd></div>
        <div><dt className="text-muted-foreground">Booking token ({TOKEN_RATE * 100}%)</dt><dd className="text-lg font-semibold">{formatINR(a.invoice.amount)}</dd></div>
      </dl>
      <p className="mt-3 rounded-md bg-warning/10 p-2 text-xs">Due {new Date(a.invoice.dueAt).toLocaleString("en-IN")} · Payable within 48 hours{left !== null && left > 0 ? ` · ${formatCountdown(left)} left` : ""}. Home is Reserved. This demo invoice does not collect payment.</p>
    </div>
  );
}
