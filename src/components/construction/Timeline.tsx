import { CheckCircle2, Circle, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { StatusBadge } from "@/components/app/StatusBadge";
import { daysBetween, setPhasePercent, type Project } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { ProgressBar } from "./ProgressBar";

const today = () => new Date().toISOString().slice(0, 10);

export function Timeline({
  p,
  mode,
  update,
}: {
  p: Project;
  mode: "builder" | "client";
  update: (fn: (p: Project) => Project) => void;
}) {
  const { dict, tf, translateEnum, formatDate } = useI18n();
  const setDate = (i: number, key: "actualStart" | "actualEnd", v: string) =>
    update((x) => ({
      ...x,
      phases: x.phases.map((ph, j) => (j === i ? { ...ph, [key]: v || null } : ph)),
    }));
  return (
    <ol className="space-y-3">
      {p.phases.map((ph, i) => {
        const done = ph.percent === 100;
        const late = ph.actualEnd ? daysBetween(ph.plannedEnd, ph.actualEnd) : 0;
        const Icon = done ? CheckCircle2 : ph.percent > 0 ? Loader : Circle;
        const phaseLabel = translateEnum("phaseNames", ph.name);
        return (
          <li
            key={ph.name}
            className="relative rounded-xl border border-border bg-card p-4 transition-colors duration-200 hover:border-primary/35"
          >
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
              <Icon
                className={`mt-0.5 size-5 shrink-0 ${done ? "text-success" : ph.percent > 0 ? "text-warning" : "text-muted-foreground"}`}
              />
              <div className="min-w-0">
                <p className="font-medium">
                  {i + 1}. {phaseLabel}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tf(dict.construction.plannedRange, {
                    start: formatDate(ph.plannedStart),
                    end: formatDate(ph.plannedEnd),
                  })}
                  {ph.actualStart && (
                    <>
                      {" "}
                      ·{" "}
                      {tf(dict.construction.actualRange, {
                        start: formatDate(ph.actualStart),
                        end: ph.actualEnd ? formatDate(ph.actualEnd) : dict.construction.inProgress,
                      })}
                    </>
                  )}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-sm font-semibold">{ph.percent}%</span>
                {late > 0 && (
                  <StatusBadge tone="warning">
                    {tf(dict.construction.lateDays, { days: late })}
                  </StatusBadge>
                )}
                {done && late <= 0 && (
                  <StatusBadge tone="success">{dict.construction.completeBadge}</StatusBadge>
                )}
              </div>
            </div>
            <ProgressBar value={ph.percent} className="mt-3" />
            {mode === "builder" && (
              <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-end">
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">
                    {dict.construction.completionLabel}
                  </span>
                  <Slider
                    value={[ph.percent]}
                    step={5}
                    max={100}
                    aria-label={`${phaseLabel} ${dict.construction.completionLabel}`}
                    onValueChange={([v]) => update((x) => setPhasePercent(x, i, v ?? 0, today()))}
                  />
                </div>
                <label className="space-y-1 text-xs text-muted-foreground">
                  {dict.construction.actualStart}
                  <Input
                    type="date"
                    value={ph.actualStart ?? ""}
                    onChange={(e) => setDate(i, "actualStart", e.target.value)}
                    aria-label={`${phaseLabel} ${dict.construction.actualStart}`}
                  />
                </label>
                <label className="space-y-1 text-xs text-muted-foreground">
                  {dict.construction.actualEnd}
                  <Input
                    type="date"
                    value={ph.actualEnd ?? ""}
                    onChange={(e) => setDate(i, "actualEnd", e.target.value)}
                    aria-label={`${phaseLabel} ${dict.construction.actualEnd}`}
                  />
                </label>
                <Button
                  size="sm"
                  variant={done ? "outline" : "default"}
                  disabled={done}
                  onClick={() => update((x) => setPhasePercent(x, i, 100, today()))}
                >
                  {done ? dict.construction.completedBtn : dict.construction.markCompleteBtn}
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
