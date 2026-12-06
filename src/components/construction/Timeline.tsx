import { CheckCircle2, Circle, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { StatusBadge } from "@/components/app/StatusBadge";
import { daysBetween, formatDate, setPhasePercent, type Project } from "@/lib/construction";
import { ProgressBar } from "./ProgressBar";

const today = () => new Date().toISOString().slice(0, 10);

export function Timeline({ p, mode, update }: { p: Project; mode: "builder" | "client"; update: (fn: (p: Project) => Project) => void }) {
  const setDate = (i: number, key: "actualStart" | "actualEnd", v: string) =>
    update((x) => ({ ...x, phases: x.phases.map((ph, j) => (j === i ? { ...ph, [key]: v || null } : ph)) }));
  return (
    <ol className="space-y-3">
      {p.phases.map((ph, i) => {
        const done = ph.percent === 100;
        const late = ph.actualEnd ? daysBetween(ph.plannedEnd, ph.actualEnd) : 0;
        const Icon = done ? CheckCircle2 : ph.percent > 0 ? Loader : Circle;
        return (
          <li key={ph.name} className="relative rounded-xl border bg-card p-4">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
              <Icon className={`mt-0.5 size-5 shrink-0 ${done ? "text-success" : ph.percent > 0 ? "text-warning" : "text-muted-foreground"}`} />
              <div className="min-w-0">
                <p className="font-medium">{i + 1}. {ph.name}</p>
                <p className="text-xs text-muted-foreground">
                  Planned {formatDate(ph.plannedStart)} – {formatDate(ph.plannedEnd)}
                  {ph.actualStart && <> · Actual {formatDate(ph.actualStart)} – {ph.actualEnd ? formatDate(ph.actualEnd) : "in progress"}</>}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-sm font-semibold">{ph.percent}%</span>
                {late > 0 && <StatusBadge tone="warning">{late}d late</StatusBadge>}
                {done && late <= 0 && <StatusBadge tone="success">Complete</StatusBadge>}
              </div>
            </div>
            <ProgressBar value={ph.percent} className="mt-3" />
            {mode === "builder" && (
              <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-end">
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Completion</span>
                  <Slider value={[ph.percent]} step={5} max={100} aria-label={`${ph.name} completion`}
                    onValueChange={([v]) => update((x) => setPhasePercent(x, i, v ?? 0, today()))} />
                </div>
                <label className="space-y-1 text-xs text-muted-foreground">Actual start
                  <Input type="date" value={ph.actualStart ?? ""} onChange={(e) => setDate(i, "actualStart", e.target.value)} aria-label={`${ph.name} actual start`} />
                </label>
                <label className="space-y-1 text-xs text-muted-foreground">Actual end
                  <Input type="date" value={ph.actualEnd ?? ""} onChange={(e) => setDate(i, "actualEnd", e.target.value)} aria-label={`${ph.name} actual end`} />
                </label>
                <Button size="sm" variant={done ? "outline" : "default"} disabled={done}
                  onClick={() => update((x) => setPhasePercent(x, i, 100, today()))}>
                  {done ? "Completed" : "Mark complete"}
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
