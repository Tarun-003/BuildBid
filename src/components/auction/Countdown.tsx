import { Timer } from "lucide-react";
import { effectiveStatus, formatCountdown, remainingMs, type Auction } from "@/lib/auction";
import { useI18n } from "@/lib/i18n";

export function Countdown({
  a,
  now,
  large = false,
}: {
  a: Auction;
  now: number | null;
  large?: boolean;
}) {
  const { dict, tf, translateEnum } = useI18n();
  if (now === null) return <span className="text-sm text-muted-foreground">—</span>;
  const st = effectiveStatus(a, now);
  const ms = remainingMs(a, now);
  const urgent = st === "Live" && ms <= 2 * 60000;
  const tone =
    st === "Reserved"
      ? "bg-success/15 text-success border-success/40"
      : st === "Upcoming"
        ? "bg-charcoal/85 text-champagne border-champagne/45"
        : st === "Live"
          ? urgent
            ? "bg-destructive/20 text-destructive border-destructive/45 animate-pulse"
            : "bg-black/65 text-amber-300 border-gold/45"
          : "bg-black/65 text-stone-200 border-white/20";
  const label =
    st === "Live"
      ? formatCountdown(ms)
      : st === "Upcoming"
        ? tf(dict.auction.startsIn, { time: formatCountdown(ms) })
        : st === "Paused"
          ? tf(dict.auction.pausedAt, { time: formatCountdown(ms) })
          : translateEnum("auctionStatuses", st);
  return (
    <span
      data-testid="countdown"
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-semibold tabular-nums shadow-xs backdrop-blur-md transition-colors duration-200 ${
        large ? "px-4 py-1.5 text-xl" : "px-2.5 py-0.5 text-xs"
      } ${tone}`}
    >
      <Timer className={large ? "size-5" : "size-3.5"} />
      {label}
    </span>
  );
}
