import { useState } from "react";
import { Check, Copy, ExternalLink, Link2, QrCode, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Client } from "@/lib/clients";
import type { Project } from "@/lib/construction";
import { formatCurrencyINR, type PaymentGatewayConfig, type PaymentInvoice } from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { PaymentStatusBadge, TestDataBadge } from "./PaymentStatusBadge";

export function QrPaymentLinksPanel({
  invoices,
  clients,
  projects,
  gateway,
}: {
  invoices: PaymentInvoice[];
  clients: Client[];
  projects: Project[];
  gateway: PaymentGatewayConfig;
}) {
  const { generateInvoiceLinkOrQr } = useStore();
  const { dict, tf, translateError } = useI18n();
  const eligible = invoices.filter(
    (inv) => inv.status !== "Paid" && inv.status !== "Cancelled" && inv.status !== "Refunded",
  );
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(eligible[0]?.id ?? "");
  const [busyKind, setBusyKind] = useState<"link" | "qr" | "both" | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const clientMap = new Map(clients.map((c) => [c.clientId, c.name]));
  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  const activeId = eligible.some((i) => i.id === selectedInvoiceId)
    ? selectedInvoiceId
    : (eligible[0]?.id ?? "");

  const handleGenerate = async (kind: "link" | "qr" | "both", invoiceId = activeId) => {
    if (!invoiceId) return;
    setBusyKind(kind);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : undefined;
      await generateInvoiceLinkOrQr({
        invoiceId,
        kind,
        ...(origin ? { portalOrigin: origin } : {}),
      });
      const invNo =
        invoices.find((i) => i.id === invoiceId)?.invoiceNumber ??
        (kind === "qr"
          ? dict.payments.generateQr
          : kind === "link"
            ? dict.payments.generateLink
            : dict.payments.generateBoth);
      toast.success(tf(dict.payments.linkQrReadyToast, { invoice: invNo }));
    } catch (err) {
      toast.error(
        translateError(
          err instanceof Error ? err.message : "Could not generate payment link or QR",
        ),
      );
    } finally {
      setBusyKind(null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(dict.payments.linkCopiedToast);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const withArtifacts = invoices.filter((i) => i.paymentLinkUrl || i.qrSvgDataUrl);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <QrCode className="size-4 text-champagne-ink" />
              {dict.payments.generateLinkQrTitle}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {gateway.configured
                ? tf(dict.payments.gatewayConfiguredDesc, {
                    provider: gateway.provider === "razorpay" ? "Razorpay" : "Stripe",
                    mode: gateway.mode === "live" ? dict.payments.liveMode : dict.payments.testMode,
                  })
                : gateway.upiQrSupported
                  ? dict.payments.upiQrDesc
                  : dict.payments.portalQrDesc}
            </p>
          </div>
        </div>

        {eligible.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-muted/25 p-6 text-center text-xs text-muted-foreground">
            {dict.payments.allInvoicesSettledQr}
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto_auto] md:items-center">
            <Select value={activeId} onValueChange={setSelectedInvoiceId}>
              <SelectTrigger aria-label={dict.payments.chooseOutstandingInvoice}>
                <SelectValue placeholder={dict.payments.chooseOutstandingInvoice} />
              </SelectTrigger>
              <SelectContent>
                {eligible.map((inv) => (
                  <SelectItem key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} · {clientMap.get(inv.clientId) ?? inv.clientId} ·{" "}
                    {formatCurrencyINR(inv.amount)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              disabled={busyKind !== null || !activeId}
              onClick={() => void handleGenerate("link")}
            >
              <Link2 className="size-4" />
              {busyKind === "link" ? dict.payments.generating : dict.payments.generateLink}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busyKind !== null || !activeId}
              onClick={() => void handleGenerate("qr")}
            >
              <QrCode className="size-4" />
              {busyKind === "qr" ? dict.payments.generating : dict.payments.generateQr}
            </Button>
            <Button
              type="button"
              disabled={busyKind !== null || !activeId}
              onClick={() => void handleGenerate("both")}
            >
              <Sparkles className="size-4" />
              {busyKind === "both" ? dict.payments.generating : dict.payments.generateBoth}
            </Button>
          </div>
        )}
      </div>

      {withArtifacts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/70 px-6 py-12 text-center">
          <QrCode className="size-9 text-muted-foreground/60" />
          <p className="mt-3 text-sm font-semibold">{dict.payments.noQrGeneratedTitle}</p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {dict.payments.noQrGeneratedDesc}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {withArtifacts.map((inv) => (
            <div
              key={inv.id}
              className="bb-card-interactive flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-champagne-ink">
                      {inv.invoiceNumber}
                    </span>
                    <PaymentStatusBadge status={inv.status} />
                    <TestDataBadge isTest={inv.isTest} />
                  </div>
                  <h4 className="mt-1.5 font-semibold text-foreground">{inv.title}</h4>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {clientMap.get(inv.clientId) ?? inv.clientId} ·{" "}
                    {projectMap.get(inv.projectId) ?? inv.projectId}
                  </p>
                  <p className="mt-2 text-xl font-bold text-foreground">
                    {formatCurrencyINR(inv.amount)}
                  </p>
                </div>

                {inv.qrSvgDataUrl && (
                  <div className="shrink-0 rounded-xl border border-border bg-white p-2 shadow-xs">
                    <img
                      src={inv.qrSvgDataUrl}
                      alt={`${dict.payments.generateQr} ${inv.invoiceNumber}`}
                      className="size-28"
                    />
                  </div>
                )}
              </div>

              {inv.paymentLinkUrl && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/35 px-3 py-2 text-xs">
                  <span className="truncate font-mono text-muted-foreground">
                    {inv.paymentLinkUrl}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={`${dict.common.copy} ${inv.invoiceNumber}`}
                      onClick={() => handleCopy(inv.id, inv.paymentLinkUrl!)}
                    >
                      {copiedId === inv.id ? (
                        <Check className="size-3.5 text-success" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                    <Button asChild size="icon" variant="ghost" className="size-7">
                      <a
                        href={inv.paymentLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${dict.payments.openPaymentLink} ${inv.invoiceNumber}`}
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                <span>
                  {tf(dict.payments.providerLabel, { provider: inv.qrProvider ?? "portal" })}
                </span>
                <span>{tf(dict.payments.duePrefix, { date: inv.dueDate })}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
