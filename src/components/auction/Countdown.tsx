import { Timer } from "lucide-react";
import { effectiveStatus, formatCountdown, remainingMs, type Auction } from "@/lib/auction";

export function Countdown({ a, now, large = false }: { a: Auction; now: number | null; large?: boolean }) {
  if (now === null) return <span className="text-sm text-muted-foreground">—</span>;
  const st = effectiveStatus(a, now);
  const ms = remainingMs(a, now);
  const urgent = st === "Live" && ms <= 2 * 60000;
  const tone = st === "Reserved" ? "bg-success/10 text-success border-success/30"
    : st === "Live" ? (urgent ? "bg-destructive/10 text-destructive border-destructive/30 animate-pulse" : "bg-warning/15 text-warning-foreground border-warning/40")
    : "bg-muted text-muted-foreground border-border";
  const label = st === "Live" ? formatCountdown(ms) : st === "Paused" ? `Paused · ${formatCountdown(ms)}` : st;
  return (
    <span data-testid="countdown" className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-semibold tabular-nums ${large ? "px-4 py-1.5 text-xl" : "px-2.5 py-0.5 text-xs"} ${tone}`}>
      <Timer className={large ? "size-5" : "size-3.5"} />{label}
    </span>
  );
}
