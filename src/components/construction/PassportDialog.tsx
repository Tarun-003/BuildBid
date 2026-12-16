import { BadgeCheck, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FINISH_CATALOG, formatINR, totalBudget, type Project } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";

export function PassportDialog({
  p,
  open,
  onOpenChange,
}: {
  p: Project;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { dict, translateEnum, translateFinishOption, formatDate } = useI18n();
  const last = p.phases[p.phases.length - 1];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BadgeCheck className="size-5 text-success" />
            {dict.construction.passportTitle}
          </DialogTitle>
          <DialogDescription>
            {p.passportId} · {p.name}
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">{dict.construction.locationLabel}</dt>
            <dd className="font-medium">{p.location}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{dict.construction.completedLabel}</dt>
            <dd className="font-medium">{last?.actualEnd ? formatDate(last.actualEnd) : "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{dict.construction.buildValueLabel}</dt>
            <dd className="font-medium">{formatINR(totalBudget(p))}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{dict.construction.snagsResolvedLabel}</dt>
            <dd className="font-medium">
              {p.snags.filter((s) => s.resolved).length}/{p.snags.length}
            </dd>
          </div>
        </dl>
        <div className="space-y-1 text-sm">
          <p className="font-medium">{dict.construction.phasesLabel}</p>
          {p.phases.map((ph) => (
            <p key={ph.name} className="flex justify-between text-muted-foreground">
              <span>{translateEnum("phaseNames", ph.name)}</span>
              <span>{ph.actualEnd ? formatDate(ph.actualEnd) : "—"}</span>
            </p>
          ))}
        </div>
        <div className="space-y-1 text-sm">
          <p className="font-medium">{dict.construction.finishesLabel}</p>
          {FINISH_CATALOG.map((c) => {
            const opt = c.options.find((o) => o.id === p.selections[c.id]);
            const tr = opt ? translateFinishOption(opt.id, opt.name, opt.detail) : null;
            return (
              <p key={c.id} className="flex justify-between text-muted-foreground">
                <span>{translateEnum("finishCategories", c.id)}</span>
                <span>{tr?.name ?? "—"}</span>
              </p>
            );
          })}
        </div>
        <p className="flex items-center gap-2 rounded-md bg-success/10 p-3 text-sm text-success">
          <Gavel className="size-4" />
          {dict.construction.releasedForBidClients}
        </p>
        <Button onClick={() => onOpenChange(false)}>{dict.common.close}</Button>
      </DialogContent>
    </Dialog>
  );
}
