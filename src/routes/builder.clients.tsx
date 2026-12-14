import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Check, Copy, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/app/StatusBadge";
import { useStore } from "@/lib/store";
import type { Client, ClientType } from "@/lib/clients";

export const Route = createFileRoute("/builder/clients")({
  head: () => ({ meta: [{ title: "Clients & Access — BuildBid" }, { name: "description", content: "Register clients and manage access." }, { property: "og:title", content: "Clients & Access — BuildBid" }, { property: "og:description", content: "Register clients and manage access." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ClientsPage,
});

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button type="button" variant="outline" size="icon" className="size-7" aria-label={label}
      onClick={() => { void navigator.clipboard.writeText(value); setDone(true); toast.success("Copied"); setTimeout(() => setDone(false), 1500); }}>
      {done ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
    </Button>
  );
}

function ClientsPage() {
  const { clients, registerClient, setClientEmd } = useStore();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<Client | null>(null);
  const [type, setType] = useState<ClientType>("Custom Build Client");
  const [busy, setBusy] = useState(false);

  const toggleEmd = (id: string, v: boolean) => {
    void setClientEmd(id, v).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not update EMD verification"));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const c = await registerClient({ name: String(f.get("name")), phone: String(f.get("phone")), email: String(f.get("email")), type });
      setCreated(c);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not register client");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Clients & Access</h1>
          <p className="text-sm text-muted-foreground">Issue Client IDs, share activation codes and verify bidders.</p>
        </div>
        <Button onClick={() => { setCreated(null); setType("Custom Build Client"); setOpen(true); }}><Plus className="size-4" />Register New Client</Button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="p-3">Client</th><th className="p-3">Client ID</th><th className="p-3">Type</th><th className="p-3">Status</th><th className="p-3">Activation code</th><th className="p-3">EMD Bid Verification</th></tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.clientId} className="border-b last:border-0">
                <td className="p-3"><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.email} · {c.phone}</p></td>
                <td className="p-3"><span className="flex items-center gap-2 whitespace-nowrap font-mono">{c.clientId}<CopyButton value={c.clientId} label={`Copy Client ID ${c.clientId}`} /></span></td>
                <td className="p-3">{c.type}</td>
                <td className="p-3">{c.status === "Active" ? <StatusBadge tone="success">Active</StatusBadge> : <StatusBadge tone="warning">Pending Activation</StatusBadge>}</td>
                <td className="p-3">{c.status === "Active" ? <span className="text-muted-foreground">Used</span> : <span className="flex items-center gap-2 font-mono tracking-widest">{c.activationCode}<CopyButton value={c.activationCode} label={`Copy activation code for ${c.name}`} /></span>}</td>
                <td className="p-3"><label className="flex items-center gap-2"><Switch checked={c.emdVerified} onCheckedChange={(v) => toggleEmd(c.clientId, v)} aria-label={`EMD verification for ${c.name}`} />{c.emdVerified ? <StatusBadge tone="success">Verified</StatusBadge> : <StatusBadge tone="muted">Unverified</StatusBadge>}</label></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          {created ? (
            <>
              <DialogHeader><DialogTitle>Client registered</DialogTitle><DialogDescription>Share these with {created.name} so they can activate their account.</DialogDescription></DialogHeader>
              <div className="space-y-3">
                {[["Client ID", created.clientId], ["Activation Code", created.activationCode]].map(([l, v]) => (
                  <div key={l} className="flex items-center justify-between rounded-lg border bg-muted/40 p-3">
                    <div><p className="text-xs text-muted-foreground">{l}</p><p className="font-mono text-lg font-semibold tracking-wider">{v}</p></div>
                    <CopyButton value={v ?? ""} label={`Copy ${l}`} />
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm">EMD Bid Verification</span>
                  <Switch checked={clients.find((c) => c.clientId === created.clientId)?.emdVerified ?? false} onCheckedChange={(v) => toggleEmd(created.clientId, v)} aria-label="EMD verification" />
                </div>
                <Button className="w-full" onClick={() => setOpen(false)}>Done</Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader><DialogTitle>Register New Client</DialogTitle><DialogDescription>A Client ID and activation code are generated automatically.</DialogDescription></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-1.5"><Label htmlFor="n">Name</Label><Input id="n" name="name" required /></div>
                <div className="space-y-1.5"><Label htmlFor="p">Phone</Label><Input id="p" name="phone" type="tel" required /></div>
                <div className="space-y-1.5"><Label htmlFor="e">Email</Label><Input id="e" name="email" type="email" required /></div>
                <div className="space-y-1.5"><Label>Client Type</Label>
                  <Select value={type} onValueChange={(v) => setType(v as ClientType)}>
                    <SelectTrigger aria-label="Client Type"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="Custom Build Client">Custom Build Client</SelectItem><SelectItem value="Auction Bidder">Auction Bidder</SelectItem></SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>{busy ? "Registering…" : "Register client"}</Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
