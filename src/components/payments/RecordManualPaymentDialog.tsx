import { useEffect, useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  MANUAL_PAYMENT_METHODS,
  formatCurrencyINR,
  todayIsoDate,
  type ManualPaymentMethod,
  type PaymentInvoice,
} from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export function RecordManualPaymentDialog({
  invoice,
  onOpenChange,
}: {
  invoice: PaymentInvoice | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { recordManualPayment } = useStore();
  const { dict, tf, translateEnum, translateError } = useI18n();
  const [method, setMethod] = useState<ManualPaymentMethod>("NEFT/RTGS");
  const [transactionId, setTransactionId] = useState("");
  const [paidAt, setPaidAt] = useState(() => todayIsoDate());
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    setMethod("NEFT/RTGS");
    setTransactionId(invoice.clientProofReference ?? "");
    setPaidAt(todayIsoDate());
    setNotes("");
  }, [invoice]);

  if (!invoice) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await recordManualPayment({
        invoiceId: invoice.id,
        amount: invoice.amount,
        paymentMethod: method,
        ...(transactionId.trim() ? { transactionId: transactionId.trim() } : {}),
        paidAt,
        notes: notes.trim(),
      });
      toast.success(tf(dict.payments.recordedSettlementToast, { txn: res.payment.transactionId }), {
        description: tf(dict.payments.markedPaidToastDesc, { invoice: invoice.invoiceNumber }),
      });
      onOpenChange(false);
    } catch (err) {
      toast.error(
        translateError(err instanceof Error ? err.message : "Could not record manual payment."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{dict.payments.recordSettlementTitle}</DialogTitle>
          <DialogDescription>
            {tf(dict.payments.recordSettlementDesc, { invoice: invoice.invoiceNumber })}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-sm">
          <p className="font-medium text-foreground">{invoice.title}</p>
          <p className="mt-1 text-lg font-bold text-champagne-ink">
            {formatCurrencyINR(invoice.amount)}
          </p>
          {invoice.clientProofSubmittedAt && (
            <div className="mt-2.5 rounded-lg border border-gold/40 bg-gold/10 p-2.5 text-xs">
              <p className="font-semibold text-foreground">
                {tf(dict.payments.submittedOn, {
                  date: invoice.clientProofSubmittedAt.slice(0, 10),
                })}
              </p>
              {invoice.clientProofReference && (
                <p className="mt-0.5 font-mono text-muted-foreground">
                  {dict.payments.referenceLabel}: {invoice.clientProofReference}
                </p>
              )}
              {invoice.clientProofDataUrl && (
                <a
                  href={invoice.clientProofDataUrl}
                  download={invoice.clientProofName ?? "payment-proof"}
                  className="mt-1 inline-block font-medium text-champagne-ink underline"
                >
                  {dict.payments.downloadProof} (
                  {invoice.clientProofName ?? dict.payments.screenshotAttached})
                </a>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rec-method">{dict.payments.paymentMethodLabel}</Label>
              <Select value={method} onValueChange={(v) => setMethod(v as ManualPaymentMethod)}>
                <SelectTrigger id="rec-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {translateEnum("paymentMethods", m)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-date">{dict.payments.paymentDateLabel}</Label>
              <Input
                id="rec-date"
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-txn">{dict.payments.utrChequeLabel}</Label>
            <Input
              id="rec-txn"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder={dict.payments.utrPlaceholder}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-notes">{dict.payments.auditNotesLabel}</Label>
            <Textarea
              id="rec-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={dict.payments.auditNotesPlaceholder}
            />
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-champagne-ink" />
            {dict.payments.securityDisclaimer}
          </p>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? dict.common.saving : dict.payments.confirmMarkPaid}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
