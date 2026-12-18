import { useState } from "react";
import { Download, ExternalLink, History, RotateCcw, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrencyINR, type PaymentTransaction } from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { PaymentStatusBadge, TestDataBadge } from "./PaymentStatusBadge";

export function TransactionDetailDialog({
  payment,
  onOpenChange,
  mode,
  clientName,
  projectName,
  onRecordManual,
}: {
  payment: PaymentTransaction | null;
  onOpenChange: (open: boolean) => void;
  mode: "builder" | "client";
  clientName: string;
  projectName: string;
  onRecordManual?: (invoiceId: string) => void;
}) {
  const { updatePaymentTransactionStatus } = useStore();
  const { dict, tf, translateEnum, translateError } = useI18n();
  const [busy, setBusy] = useState(false);

  if (!payment) return null;

  const handleStatusChange = async (status: "Failed" | "Refunded" | "Cancelled") => {
    setBusy(true);
    try {
      await updatePaymentTransactionStatus({ paymentId: payment.id, status });
      toast.success(
        tf(dict.payments.txnMarkedStatusToast, {
          status: translateEnum("paymentStatuses", status),
        }),
      );
      onOpenChange(false);
    } catch (err) {
      toast.error(
        translateError(err instanceof Error ? err.message : "Could not update transaction status"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(payment)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>{dict.payments.txnDetailsTitle}</span>
            <PaymentStatusBadge status={payment.status} />
            <TestDataBadge isTest={payment.isTest} />
          </DialogTitle>
          <DialogDescription>
            <span className="font-mono">{payment.transactionId}</span> ·{" "}
            {dict.payments.invoiceLabel} <span className="font-mono">{payment.invoiceNumber}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-charcoal p-4 text-ivory">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-champagne">
                {dict.builder.colAmount}
              </p>
              <p className="mt-0.5 text-2xl font-bold">{formatCurrencyINR(payment.amount)}</p>
            </div>
            <div className="text-right text-xs">
              <p className="text-warm-beige/80">{dict.payments.colMethod}</p>
              <p className="mt-0.5 font-semibold text-ivory">
                {translateEnum("paymentMethods", payment.paymentMethod)}
              </p>
            </div>
          </div>

          <dl className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">{dict.payments.clientLabel}</dt>
              <dd className="font-medium">
                {clientName}{" "}
                <span className="font-mono text-xs text-muted-foreground">{payment.clientId}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{dict.payments.projectLabel}</dt>
              <dd className="font-medium">{projectName}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{dict.payments.milestoneDescLabel}</dt>
              <dd className="font-medium">{payment.description}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{dict.payments.dueDateLabel}</dt>
              <dd className="font-mono">{payment.dueDate}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{dict.payments.paidDateLabel}</dt>
              <dd className="font-mono">
                {payment.paidAt ? payment.paidAt.slice(0, 10) : dict.payments.notSettledYet}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{dict.payments.verificationLabel}</dt>
              <dd className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="size-3.5 text-champagne-ink" />
                {payment.gatewaySignatureVerified
                  ? tf(dict.payments.verifiedVia, { provider: payment.gatewayProvider ?? "" })
                  : payment.status === "Paid"
                    ? dict.payments.builderManualAudit
                    : dict.payments.pendingSettlement}
              </dd>
            </div>
          </dl>

          {payment.notes && (
            <div className="rounded-xl border border-border bg-muted/35 p-3 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{dict.payments.notesPrefix}</span>{" "}
              {payment.notes}
            </div>
          )}

          {payment.auditTrail.length > 0 && (
            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <History className="size-3.5 text-champagne-ink" />
                {dict.payments.auditHistory}
              </h4>
              <div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-border bg-muted/25 p-3">
                {payment.auditTrail.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-2 text-xs last:border-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium text-foreground">{entry.note}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {entry.actorLabel} ({entry.actorRole})
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {entry.at.slice(0, 16).replace("T", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap gap-2">
              {payment.receiptUrl && (
                <>
                  <Button asChild size="sm" variant="outline">
                    <a href={`${payment.receiptUrl}&portal=${mode}`} download>
                      <Download className="size-3.5" />
                      {dict.payments.downloadReceipt}
                    </a>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <a
                      href={`${payment.receiptUrl}&portal=${mode}&view=1`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="size-3.5" />
                      {dict.payments.viewReceipt}
                    </a>
                  </Button>
                </>
              )}
            </div>

            {mode === "builder" && (
              <div className="flex flex-wrap gap-2">
                {(payment.status === "Pending" ||
                  payment.status === "Processing" ||
                  payment.status === "Overdue") && (
                  <>
                    {onRecordManual && (
                      <Button
                        size="sm"
                        onClick={() => {
                          onOpenChange(false);
                          onRecordManual(payment.invoiceId);
                        }}
                      >
                        {dict.payments.recordPayment}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleStatusChange("Cancelled")}
                    >
                      <XCircle className="size-3.5" />
                      {dict.payments.cancelRequest}
                    </Button>
                  </>
                )}
                {payment.status === "Paid" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void handleStatusChange("Refunded")}
                  >
                    <RotateCcw className="size-3.5" />
                    {dict.payments.markRefunded}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
