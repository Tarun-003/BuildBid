import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Client } from "@/lib/clients";
import type { Project } from "@/lib/construction";
import {
  PAYMENT_STATUSES,
  formatCurrencyINR,
  type PaymentInvoice,
  type PaymentStatus,
  type PaymentTransaction,
} from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { PaymentStatusBadge, TestDataBadge } from "./PaymentStatusBadge";

export function InvoicesRequestsPanel({
  invoices,
  payments,
  clients,
  projects,
  onCreateRequest,
  onRecordPayment,
  onSwitchToQrTab,
}: {
  invoices: PaymentInvoice[];
  payments: PaymentTransaction[];
  clients: Client[];
  projects: Project[];
  onCreateRequest: () => void;
  onRecordPayment: (invoice: PaymentInvoice) => void;
  onSwitchToQrTab: () => void;
}) {
  const { generateInvoiceLinkOrQr, updatePaymentTransactionStatus } = useStore();
  const { dict, tf, translateEnum, translateError } = useI18n();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "All">("All");
  const [busyId, setBusyId] = useState<string | null>(null);

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.clientId, c.name])), [clients]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "All" && inv.status !== statusFilter) return false;
      if (!q) return true;
      const cName = clientMap.get(inv.clientId) ?? "";
      const pName = projectMap.get(inv.projectId) ?? "";
      return `${inv.invoiceNumber} ${inv.title} ${cName} ${pName}`.toLowerCase().includes(q);
    });
  }, [invoices, statusFilter, search, clientMap, projectMap]);

  const handleQuickQr = async (inv: PaymentInvoice) => {
    setBusyId(inv.id);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : undefined;
      await generateInvoiceLinkOrQr({
        invoiceId: inv.id,
        kind: "both",
        ...(origin ? { portalOrigin: origin } : {}),
      });
      toast.success(tf(dict.payments.linkQrReadyToast, { invoice: inv.invoiceNumber }));
      onSwitchToQrTab();
    } catch (err) {
      toast.error(
        translateError(err instanceof Error ? err.message : "Could not generate link & QR"),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (inv: PaymentInvoice) => {
    const linkedPmt = payments.find(
      (p) => p.invoiceId === inv.id && p.status !== "Paid" && p.status !== "Refunded",
    );
    if (!linkedPmt) return;
    setBusyId(inv.id);
    try {
      await updatePaymentTransactionStatus({
        paymentId: linkedPmt.id,
        status: "Cancelled",
        reason: "Cancelled by builder from Invoices & Requests",
      });
      toast.success(tf(dict.payments.invoiceCancelledToast, { invoice: inv.invoiceNumber }));
    } catch (err) {
      toast.error(translateError(err instanceof Error ? err.message : "Could not cancel invoice"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:max-w-xl">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.payments.searchInvoicesPlaceholder}
              aria-label={dict.payments.searchInvoicesPlaceholder}
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as PaymentStatus | "All")}
          >
            <SelectTrigger aria-label={dict.payments.allStatuses}>
              <SelectValue placeholder={dict.payments.allStatuses} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">{dict.payments.allStatuses}</SelectItem>
              {PAYMENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {translateEnum("paymentStatuses", s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button type="button" onClick={onCreateRequest}>
          <Plus className="size-4" />
          {dict.payments.newPaymentRequest}
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/70 px-6 py-12 text-center">
          <Receipt className="size-9 text-muted-foreground/60" />
          <p className="mt-3 text-sm font-semibold">{dict.payments.noInvoicesTitle}</p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {dict.payments.noInvoicesDesc}
          </p>
          <Button type="button" size="sm" className="mt-4" onClick={onCreateRequest}>
            <Plus className="size-4" />
            {dict.payments.createPaymentRequest}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((inv) => {
            const clientName = clientMap.get(inv.clientId) ?? inv.clientId;
            const projectName = projectMap.get(inv.projectId) ?? inv.projectId;
            const paidTxn = payments.find((p) => p.invoiceId === inv.id && p.status === "Paid");
            const isOpen =
              inv.status === "Pending" || inv.status === "Processing" || inv.status === "Overdue";

            return (
              <div
                key={inv.id}
                className="bb-card-interactive rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-champagne-ink">
                        {inv.invoiceNumber}
                      </span>
                      <PaymentStatusBadge status={inv.status} />
                      <TestDataBadge isTest={inv.isTest} />
                      {inv.clientProofSubmittedAt && isOpen && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[11px] font-medium text-warning-foreground dark:text-gold">
                          <ShieldAlert className="size-3" />
                          {dict.payments.clientProofUploaded}
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-semibold tracking-tight text-foreground">
                      {inv.title}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {clientName} (<span className="font-mono">{inv.clientId}</span>) ·{" "}
                      {projectName} · {tf(dict.payments.duePrefix, { date: inv.dueDate })}
                    </p>
                    {inv.notes && <p className="pt-1 text-xs text-muted-foreground">{inv.notes}</p>}
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-bold tracking-tight text-foreground">
                      {formatCurrencyINR(inv.amount)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {tf(dict.payments.createdOn, { date: inv.createdAt.slice(0, 10) })}
                    </p>
                  </div>
                </div>

                {inv.clientProofSubmittedAt && isOpen && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/35 bg-gold/10 px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-foreground">
                        {dict.payments.proofAwaitingVerification}
                      </p>
                      <p className="text-muted-foreground">
                        {dict.payments.referenceLabel}:{" "}
                        <span className="font-mono font-medium text-foreground">
                          {inv.clientProofReference ?? dict.payments.screenshotAttached}
                        </span>{" "}
                        ·{" "}
                        {tf(dict.payments.submittedOn, {
                          date: inv.clientProofSubmittedAt.slice(0, 10),
                        })}
                      </p>
                    </div>
                    {inv.clientProofDataUrl && (
                      <a
                        href={inv.clientProofDataUrl}
                        download={inv.clientProofName ?? "payment-proof"}
                        className="inline-flex items-center gap-1 font-medium text-champagne-ink underline"
                      >
                        <Download className="size-3.5" />
                        {dict.payments.downloadProof}
                      </a>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {inv.documentDataUrl && (
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={inv.documentDataUrl}
                          download={inv.documentName ?? `${inv.invoiceNumber}.pdf`}
                        >
                          <FileText className="size-3.5" />
                          {inv.documentName ?? dict.payments.invoiceDocument}
                        </a>
                      </Button>
                    )}
                    {paidTxn?.receiptUrl && (
                      <Button asChild size="sm" variant="outline">
                        <a href={`${paidTxn.receiptUrl}&portal=builder`} download>
                          <Download className="size-3.5" />
                          {dict.payments.receiptBtn}
                        </a>
                      </Button>
                    )}
                  </div>

                  {isOpen && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === inv.id}
                        onClick={() => void handleQuickQr(inv)}
                      >
                        <QrCode className="size-3.5" />
                        {dict.payments.linkQrBtn}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyId === inv.id}
                        onClick={() => void handleCancel(inv)}
                      >
                        {dict.common.cancel}
                      </Button>
                      <Button type="button" size="sm" onClick={() => onRecordPayment(inv)}>
                        <CheckCircle2 className="size-3.5" />
                        {dict.payments.recordPayment}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
