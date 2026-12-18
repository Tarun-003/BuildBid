import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Check, Copy, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/construction";
import type { Client, ClientType } from "@/lib/clients";

export const Route = createFileRoute("/builder/clients")({
  head: () => ({
    meta: [
      { title: "Clients & Access — BuildBid" },
      { name: "description", content: "Register clients and manage access." },
      { property: "og:title", content: "Clients & Access — BuildBid" },
      { property: "og:description", content: "Register clients and manage access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientsPage,
});

function buildActivationLink(clientId: string, activationCode: string): string {
  const path = `/activate?clientId=${encodeURIComponent(clientId)}&code=${encodeURIComponent(activationCode)}`;
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const { dict } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-7"
          aria-label={label}
          onClick={() => {
            void navigator.clipboard.writeText(value);
            setDone(true);
            toast.success(dict.common.copied);
            setTimeout(() => setDone(false), 1500);
          }}
        >
          {done ? (
            <Check className="size-3.5 text-success animate-in zoom-in-75 duration-150" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{done ? dict.common.copied : label}</TooltipContent>
    </Tooltip>
  );
}

function ClientsPage() {
  const { clients, registerClient, setClientEmd, marketplaceUsers, setUserEligibility } =
    useStore();
  const { dict, tf, translateEnum, translateError } = useI18n();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<Client | null>(null);
  const [type, setType] = useState<ClientType>("Custom Build Client");
  const [busy, setBusy] = useState(false);

  const toggleEmd = (id: string, v: boolean) => {
    void setClientEmd(id, v).catch((error: unknown) => toast.error(translateError(error)));
  };

  const toggleUserVerify = (userId: string, approved: boolean) => {
    void setUserEligibility(userId, approved)
      .then(() =>
        toast.success(approved ? dict.builder.userVerifiedToast : dict.builder.userRevokedToast),
      )
      .catch((error: unknown) => toast.error(translateError(error)));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const c = await registerClient({
        name: String(f.get("name")),
        phone: String(f.get("phone")),
        email: String(f.get("email")),
        type,
      });
      setCreated(c);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{dict.builder.clientsHeading}</h1>
          <p className="text-sm text-muted-foreground">{dict.builder.clientsSubheading}</p>
        </div>
        <Button
          onClick={() => {
            setCreated(null);
            setType("Custom Build Client");
            setOpen(true);
          }}
        >
          <Plus className="size-4" />
          {dict.builder.registerNewClient}
        </Button>
      </div>

      <Tabs defaultValue="clients">
        <TabsList>
          <TabsTrigger value="clients">
            {tf(dict.builder.customBuildClientsTab, { count: clients.length })}
          </TabsTrigger>
          <TabsTrigger value="users">
            {tf(dict.builder.userEligibilityTab, { count: marketplaceUsers.length })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="clients" className="mt-4">
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3.5">{dict.builder.colClient}</th>
                  <th className="p-3.5">{dict.builder.colClientId}</th>
                  <th className="p-3.5">{dict.builder.colType}</th>
                  <th className="p-3.5">{dict.builder.colStatus}</th>
                  <th className="p-3.5">{dict.builder.colActivationCode}</th>
                  <th className="p-3.5">{dict.builder.colEmdVerification}</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr
                    key={c.clientId}
                    className="border-b border-border/70 transition-colors duration-150 last:border-0 hover:bg-accent/40"
                  >
                    <td className="p-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.email} · {c.phone}
                      </p>
                    </td>
                    <td className="p-3">
                      <span className="flex items-center gap-2 whitespace-nowrap font-mono">
                        {c.clientId}
                        <CopyButton
                          value={c.clientId}
                          label={`${dict.common.copy} ${c.clientId}`}
                        />
                      </span>
                    </td>
                    <td className="p-3">{translateEnum("clientTypes", c.type)}</td>
                    <td className="p-3">
                      {c.status === "Active" ? (
                        <StatusBadge tone="success">
                          {translateEnum("clientStatuses", c.status)}
                        </StatusBadge>
                      ) : (
                        <StatusBadge tone="warning">
                          {translateEnum("clientStatuses", c.status)}
                        </StatusBadge>
                      )}
                    </td>
                    <td className="p-3">
                      {c.status === "Active" ? (
                        <span className="text-muted-foreground">{dict.builder.used}</span>
                      ) : (
                        <span className="flex items-center gap-2 font-mono tracking-widest">
                          {c.activationCode}
                          <CopyButton
                            value={c.activationCode}
                            label={`${dict.common.copy} ${c.name}`}
                          />
                          <CopyButton
                            value={buildActivationLink(c.clientId, c.activationCode)}
                            label={`Copy activation link for ${c.name}`}
                          />
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <label className="flex items-center gap-2">
                        <Switch
                          checked={c.emdVerified}
                          onCheckedChange={(v) => toggleEmd(c.clientId, v)}
                          aria-label={`${dict.builder.colEmdVerification} ${c.name}`}
                        />
                        {c.emdVerified ? (
                          <StatusBadge tone="success">
                            {translateEnum("emdStatuses", "Verified")}
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="muted">
                            {translateEnum("kycStatuses", "Unverified")}
                          </StatusBadge>
                        )}
                      </label>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="users" className="mt-4">
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[780px] text-sm">
              <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3.5">{dict.builder.colUser}</th>
                  <th className="p-3.5">{dict.builder.colBidderRef}</th>
                  <th className="p-3.5">{dict.builder.colKycDetails}</th>
                  <th className="p-3.5">{dict.builder.colEmdDeposit}</th>
                  <th className="p-3.5">{dict.builder.colAuctionEligibility}</th>
                </tr>
              </thead>
              <tbody>
                {marketplaceUsers.map((u) => (
                  <tr
                    key={u.userId}
                    className="border-b border-border/70 transition-colors duration-150 last:border-0 hover:bg-accent/40"
                  >
                    <td className="p-3">
                      <p className="font-medium">{u.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {u.email} · {u.phone}
                      </p>
                    </td>
                    <td className="p-3 font-mono">{u.bidderRef}</td>
                    <td className="p-3">
                      {u.kycDocType && u.kycDocLast4 ? (
                        <div>
                          <p className="font-medium">
                            {translateEnum("kycDocTypes", u.kycDocType)} ••••{u.kycDocLast4}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {u.city || dict.common.notSet} ·{" "}
                            {translateEnum("kycStatuses", u.kycStatus)}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {dict.builder.notSubmitted}
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      {u.emdReference ? (
                        <div>
                          <p className="font-medium">{formatINR(u.emdAmount)}</p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {u.emdReference}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">{dict.common.none}</span>
                      )}
                    </td>
                    <td className="p-3">
                      <label className="flex items-center gap-2">
                        <Switch
                          checked={u.auctionEligible}
                          onCheckedChange={(v) => toggleUserVerify(u.userId, v)}
                          aria-label={`${dict.builder.colAuctionEligibility} ${u.name}`}
                        />
                        {u.auctionEligible ? (
                          <StatusBadge tone="success">
                            {translateEnum("kycStatuses", "Verified")}
                          </StatusBadge>
                        ) : u.kycStatus === "Pending Review" ? (
                          <StatusBadge tone="warning">
                            {translateEnum("kycStatuses", "Pending Review")}
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="muted">
                            {translateEnum("kycStatuses", "Unverified")}
                          </StatusBadge>
                        )}
                      </label>
                    </td>
                  </tr>
                ))}
                {marketplaceUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted-foreground">
                      {dict.builder.noUsersRegistered}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          {created ? (
            <>
              <DialogHeader>
                <DialogTitle>{dict.builder.clientRegisteredTitle}</DialogTitle>
                <DialogDescription>
                  {tf(dict.builder.clientRegisteredDesc, { name: created.name })}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                {[
                  [dict.builder.colClientId, created.clientId],
                  [dict.builder.activationCodeTitle, created.activationCode],
                ].map(([l, v]) => (
                  <div
                    key={l}
                    className="flex items-center justify-between rounded-lg border bg-muted/40 p-3"
                  >
                    <div>
                      <p className="text-xs text-muted-foreground">{l}</p>
                      <p className="font-mono text-lg font-semibold tracking-wider">{v}</p>
                    </div>
                    <CopyButton value={v ?? ""} label={`${dict.common.copy} ${l}`} />
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm">{dict.builder.colEmdVerification}</span>
                  <Switch
                    checked={
                      clients.find((c) => c.clientId === created.clientId)?.emdVerified ?? false
                    }
                    onCheckedChange={(v) => toggleEmd(created.clientId, v)}
                    aria-label={dict.builder.colEmdVerification}
                  />
                </div>
                <Button className="w-full" onClick={() => setOpen(false)}>
                  {dict.common.done}
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{dict.builder.registerClientDialogTitle}</DialogTitle>
                <DialogDescription>{dict.builder.registerClientDialogDesc}</DialogDescription>
              </DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="n">{dict.builder.nameLabel}</Label>
                  <Input id="n" name="name" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p">{dict.builder.phoneLabel}</Label>
                  <Input id="p" name="phone" type="tel" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="e">{dict.auth.email}</Label>
                  <Input id="e" name="email" type="email" required />
                </div>
                <div className="space-y-1.5">
                  <Label>{dict.builder.clientTypeLabel}</Label>
                  <Select value={type} onValueChange={(v) => setType(v as ClientType)}>
                    <SelectTrigger aria-label={dict.builder.clientTypeLabel}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Custom Build Client">
                        {translateEnum("clientTypes", "Custom Build Client")}
                      </SelectItem>
                      <SelectItem value="Auction Bidder">
                        {translateEnum("clientTypes", "Auction Bidder")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? dict.builder.registering : dict.builder.registerClientBtn}
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
