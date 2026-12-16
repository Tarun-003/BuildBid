import { useState, type FormEvent } from "react";
import { FileSignature, PenLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/app/StatusBadge";
import { formatINR, type ChangeOrder, type Project } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";

export function PendingBanner({ p, onReview }: { p: Project; onReview: () => void }) {
  const { dict, tf } = useI18n();
  const n = p.changeOrders.filter((c) => c.status === "Pending").length;
  if (!n) return null;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-warning/50 bg-warning/10 p-4">
      <FileSignature className="size-5 text-warning" />
      <p className="text-sm">{tf(dict.construction.pendingChangeOrdersBanner, { count: n })}</p>
      <Button size="sm" onClick={onReview}>
        {dict.construction.reviewBtn}
      </Button>
    </div>
  );
}

export function ChangeOrders({
  p,
  mode,
  update,
  clientId,
}: {
  p: Project;
  mode: "builder" | "client";
  update: (fn: (p: Project) => Project) => void;
  clientId?: string;
}) {
  const { dict, tf, formatDate } = useI18n();
  const [signing, setSigning] = useState<ChangeOrder | null>(null);
  const [typed, setTyped] = useState("");
  const [agree, setAgree] = useState(false);

  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const co: ChangeOrder = {
      id: crypto.randomUUID(),
      title: String(f.get("title")),
      description: String(f.get("desc")),
      cost: Number(f.get("cost")),
      days: Number(f.get("days")),
      status: "Pending",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    update((x) => ({ ...x, changeOrders: [co, ...x.changeOrders] }));
    form.reset();
    toast.success(dict.construction.changeOrderSentToast);
  };
  const sign = () => {
    if (!signing || !clientId) return;
    update((x) => ({
      ...x,
      changeOrders: x.changeOrders.map((c) =>
        c.id === signing.id
          ? {
              ...c,
              status: "Approved",
              signedBy: clientId,
              signedAt: new Date().toISOString().slice(0, 10),
            }
          : c,
      ),
    }));
    toast.success(dict.construction.changeOrderApprovedToast);
    setSigning(null);
  };
  const idOk = typed.trim().toUpperCase() === clientId;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      {mode === "builder" && (
        <form onSubmit={create} className="h-fit space-y-4 rounded-xl border bg-card p-5">
          <h3 className="font-semibold">{dict.construction.newChangeOrder}</h3>
          <div className="space-y-1.5">
            <Label htmlFor="ct">{dict.construction.titleLabel}</Label>
            <Input id="ct" name="title" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cd">{dict.construction.scopeDescLabel}</Label>
            <Textarea id="cd" name="desc" required rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cc">{dict.construction.costImpactLabel}</Label>
              <Input id="cc" name="cost" type="number" min={0} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cy">{dict.construction.daysAddedLabel}</Label>
              <Input id="cy" name="days" type="number" min={0} required />
            </div>
          </div>
          <Button type="submit" className="w-full">
            {dict.construction.sendForApprovalBtn}
          </Button>
        </form>
      )}
      <div className={`space-y-3 ${mode === "client" ? "lg:col-span-2" : ""}`}>
        {p.changeOrders.map((c) => (
          <div
            key={c.id}
            className={`bb-card-interactive rounded-xl border bg-card p-4 ${c.status === "Pending" ? "border-gold/60" : "border-border"}`}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0">
                <p className="font-medium">{c.title}</p>
                <p className="text-sm text-muted-foreground">{c.description}</p>
              </div>
              {c.status === "Approved" ? (
                <StatusBadge tone="success">{dict.visits.accept}</StatusBadge>
              ) : (
                <StatusBadge tone="warning">{dict.construction.pendingApprovalBadge}</StatusBadge>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span>
                {dict.construction.costLabel} <b>+{formatINR(c.cost)}</b>
              </span>
              <span>
                {dict.construction.timelineLabel}{" "}
                <b>{tf(dict.construction.daysUnit, { days: c.days })}</b>
              </span>
              {c.signedAt && (
                <span className="text-xs text-muted-foreground">
                  {tf(dict.construction.eSignedByOn, {
                    by: c.signedBy ?? "",
                    date: formatDate(c.signedAt),
                  })}
                </span>
              )}
              {mode === "client" && c.status === "Pending" && (
                <Button
                  size="sm"
                  className="ml-auto"
                  onClick={() => {
                    setSigning(c);
                    setTyped("");
                    setAgree(false);
                  }}
                >
                  <PenLine className="size-4" />
                  {dict.construction.approveESignBtn}
                </Button>
              )}
            </div>
          </div>
        ))}
        {p.changeOrders.length === 0 && (
          <p className="text-sm text-muted-foreground">{dict.construction.noChangeOrders}</p>
        )}
      </div>
      <Dialog open={!!signing} onOpenChange={(o) => !o && setSigning(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dict.construction.approveESignTitle}</DialogTitle>
            <DialogDescription>
              {signing?.title}: +{formatINR(signing?.cost ?? 0)} ·{" "}
              {tf(dict.construction.daysUnit, { days: signing?.days ?? 0 })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sig">{dict.construction.typeClientIdLabel}</Label>
              <Input
                id="sig"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={clientId}
                className="font-mono uppercase"
              />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={agree}
                onCheckedChange={(v) => setAgree(v === true)}
                className="mt-0.5"
              />
              {dict.construction.approveCheckbox}
            </label>
            <Button className="w-full" disabled={!idOk || !agree} onClick={sign}>
              {dict.construction.signApproveBtn}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
