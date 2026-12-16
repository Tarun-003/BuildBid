import { CalendarClock, IndianRupee, TrendingUp } from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import { StatusBadge } from "@/components/app/StatusBadge";
import {
  formatINR,
  overallProgress,
  projectedHandover,
  scheduleSlip,
  approvedDays,
  totalBudget,
  type Project,
} from "@/lib/construction";
import { useI18n } from "@/lib/i18n";

export function Summary({ p }: { p: Project }) {
  const { dict, tf, formatDate } = useI18n();
  const pct = overallProgress(p);
  const slip = scheduleSlip(p) + approvedDays(p);
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="bb-card-interactive rounded-xl border border-border bg-card p-5 md:col-span-1">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <TrendingUp className="size-4 text-champagne-ink" />
          {dict.construction.overallProgress}
        </p>
        <p className="mt-2 text-3xl font-semibold">{pct}%</p>
        <ProgressBar value={pct} className="mt-3" />
      </div>
      <div className="bb-card-interactive rounded-xl border border-border bg-card p-5">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarClock className="size-4 text-champagne-ink" />
          {dict.construction.projectedHandover}
        </p>
        <p className="mt-2 text-2xl font-semibold">{formatDate(projectedHandover(p))}</p>
        <div className="mt-2">
          {slip > 0 ? (
            <StatusBadge tone="warning">
              {tf(dict.construction.daysVsPlan, {
                days: slip,
                date: formatDate(p.plannedHandover),
              })}
            </StatusBadge>
          ) : (
            <StatusBadge tone="success">{dict.construction.onSchedule}</StatusBadge>
          )}
        </div>
      </div>
      <div className="bb-card-interactive rounded-xl border border-border bg-card p-5">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <IndianRupee className="size-4 text-champagne-ink" />
          {dict.construction.projectBudget}
        </p>
        <p className="mt-2 text-2xl font-semibold">{formatINR(totalBudget(p))}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {tf(dict.construction.budgetBreakdown, { base: formatINR(p.baseBudget) })}
        </p>
      </div>
    </div>
  );
}
