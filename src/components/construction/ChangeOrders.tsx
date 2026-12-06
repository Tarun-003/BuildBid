import { useState, type FormEvent } from "react";
import { FileSignature, PenLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/app/StatusBadge";
import { formatDate, formatINR, type ChangeOrder, type Project } from "@/lib/construction";

export function PendingBanner({ p, onReview }: { p: Project; onReview: () => void }) {
  const n = p.changeOrders.filter((c) => c.status === "Pending").length;
  if (!n) return null;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-warning/50 bg-warning/10 p-4">
      <FileSignature className="size-5 text-warning" />
      <p className="text-sm"><b>{n} change order{n > 1 ? "s" : ""}</b> awaiting your approval.</p>
      <Button size="sm" onClick={onReview}>Review</Button>
    </div>
  );
}

export function ChangeOrders({ p, mode, update, clientId }: { p: Project; mode: "builder" | "client"; update: (fn: (p: Project) => Project) => void; clientId?: string }) {
  const [signing, setSigning] = useState<ChangeOrder | null>(null);
  const [typed, setTyped] = useState("");
  const [agree, setAgree] = useState(false);

  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget; const f = new FormData(form);
    const co: ChangeOrder = { id: crypto.randomUUID(), title: String(f.get("title")), description: String(f.get("desc")), cost: Number(f.get("cost")), days: Number(f.get("days")), status: "Pending", createdAt: new Date().toISOString().slice(0, 10) };
    update((x) => ({ ...x, changeOrders: [co, ...x.changeOrders] }));
    form.reset(); toast.success("Change order sent to client");
  };
  const sign = () => {
    if (!signing || !clientId) return;
    update((x) => ({ ...x, changeOrders: x.changeOrders.map((c) => (c.id === signing.id ? { ...c, status: "Approved", signedBy: clientId, signedAt: new Date().toISOString().slice(0, 10) } : c)) }));
    toast.success("Change order approved & e-signed");
    setSigning(null);
  };
  const idOk = typed.trim().toUpperCase() === clientId;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      {mode === "builder" && (
        <form onSubmit={create} className="h-fit space-y-4 rounded-xl border bg-card p-5">
          <h3 className="font-semibold">New change order</h3>
          <div className="space-y-1.5"><Label htmlFor="ct">Title</Label><Input id="ct" name="title" required /></div>
          <div className="space-y-1.5"><Label htmlFor="cd">Scope description</Label><Textarea id="cd" name="desc" required rows={3} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="cc">Cost impact (₹)</Label><Input id="cc" name="cost" type="number" min={0} required /></div>
            <div className="space-y-1.5"><Label htmlFor="cy">Days added</Label><Input id="cy" name="days" type="number" min={0} required /></div>
          </div>
          <Button type="submit" className="w-full">Send for client approval</Button>
        </form>
      )}
      <div className={`space-y-3 ${mode === "client" ? "lg:col-span-2" : ""}`}>
        {p.changeOrders.map((c) => (
          <div key={c.id} className={`rounded-xl border bg-card p-4 ${c.status === "Pending" ? "border-warning/50" : ""}`}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0"><p className="font-medium">{c.title}</p><p className="text-sm text-muted-foreground">{c.description}</p></div>
              {c.status === "Approved" ? <StatusBadge tone="success">Approved</StatusBadge> : <StatusBadge tone="warning">Pending approval</StatusBadge>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span>Cost: <b>+{formatINR(c.cost)}</b></span>
              <span>Timeline: <b>+{c.days} days</b></span>
              {c.signedAt && <span className="text-xs text-muted-foreground">E-signed by {c.signedBy} on {formatDate(c.signedAt)}</span>}
              {mode === "client" && c.status === "Pending" && (
                <Button size="sm" className="ml-auto" onClick={() => { setSigning(c); setTyped(""); setAgree(false); }}><PenLine className="size-4" />Approve & E-Sign with Client ID</Button>
              )}
            </div>
          </div>
        ))}
        {p.changeOrders.length === 0 && <p className="text-sm text-muted-foreground">No change orders.</p>}
      </div>
      <Dialog open={!!signing} onOpenChange={(o) => !o && setSigning(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve & E-Sign</DialogTitle><DialogDescription>{signing?.title}: +{formatINR(signing?.cost ?? 0)} and +{signing?.days} days.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="sig">Type your Client ID to sign</Label><Input id="sig" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={clientId} className="font-mono uppercase" /></div>
            <label className="flex items-start gap-2 text-sm"><Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} className="mt-0.5" />I approve this scope change, its cost and timeline impact.</label>
            <Button className="w-full" disabled={!idOk || !agree} onClick={sign}>Sign & approve</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
