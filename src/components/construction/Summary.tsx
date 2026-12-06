import { CalendarClock, IndianRupee, TrendingUp } from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import { StatusBadge } from "@/components/app/StatusBadge";
import { formatDate, formatINR, overallProgress, projectedHandover, scheduleSlip, approvedDays, totalBudget, type Project } from "@/lib/construction";

export function Summary({ p }: { p: Project }) {
  const pct = overallProgress(p);
  const slip = scheduleSlip(p) + approvedDays(p);
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl border bg-card p-5 md:col-span-1">
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><TrendingUp className="size-4" />Overall progress</p>
        <p className="mt-2 text-3xl font-semibold">{pct}%</p>
        <ProgressBar value={pct} className="mt-3" />
      </div>
      <div className="rounded-xl border bg-card p-5">
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarClock className="size-4" />Projected handover</p>
        <p className="mt-2 text-2xl font-semibold">{formatDate(projectedHandover(p))}</p>
        <div className="mt-2">{slip > 0 ? <StatusBadge tone="warning">+{slip} days vs plan ({formatDate(p.plannedHandover)})</StatusBadge> : <StatusBadge tone="success">On schedule</StatusBadge>}</div>
      </div>
      <div className="rounded-xl border bg-card p-5">
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><IndianRupee className="size-4" />Project budget</p>
        <p className="mt-2 text-2xl font-semibold">{formatINR(totalBudget(p))}</p>
        <p className="mt-2 text-xs text-muted-foreground">Base {formatINR(p.baseBudget)} + finishes + approved changes</p>
      </div>
    </div>
  );
}
