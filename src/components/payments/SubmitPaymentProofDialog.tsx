import { useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, ShieldAlert, Upload, X } from "lucide-react";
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
  MAX_DOCUMENT_BYTES,
  formatCurrencyINR,
  isSafeDocumentDataUrl,
  type PaymentInvoice,
} from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export function SubmitPaymentProofDialog({
  invoice,
  onOpenChange,
}: {
  invoice: PaymentInvoice | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { submitClientPaymentProof } = useStore();
  const { dict, tf, translateError } = useI18n();
  const [reference, setReference] = useState("");
  const [proofName, setProofName] = useState<string | null>(null);
  const [proofMime, setProofMime] = useState<string | null>(null);
  const [proofDataUrl, setProofDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!invoice) return null;

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast.error(dict.errors["File must be 1.5 MB or smaller."] ?? file.name);
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === "string" ? reader.result : "";
      if (!isSafeDocumentDataUrl(res)) {
        toast.error(dict.errors["Upload a PDF, PNG, JPG, or WEBP file under 1.5 MB."] ?? "");
        return;
      }
      setProofName(file.name);
      setProofMime(file.type || "image/png");
      setProofDataUrl(res);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    try {
      await submitClientPaymentProof({
        invoiceId: invoice.id,
        reference: reference.trim(),
        proofName,
        proofMime,
        proofDataUrl,
      });
      toast.success(dict.payments.proofSubmittedToast, {
        description: dict.payments.proofSubmittedToastDesc,
      });
      setReference("");
      setProofName(null);
      setProofMime(null);
      setProofDataUrl(null);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        translateError(err instanceof Error ? err.message : "Could not submit payment proof"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{dict.payments.submitProofTitle}</DialogTitle>
          <DialogDescription>
            {tf(dict.payments.submitProofDesc, {
              invoice: invoice.invoiceNumber,
              amount: formatCurrencyINR(invoice.amount),
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs text-foreground">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-champagne-ink" />
          <p>{dict.payments.submitProofWarning}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="proof-ref">{dict.payments.utrRefLabel}</Label>
            <Input
              id="proof-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="UTR519204812934"
              required={!proofDataUrl}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="proof-file">{dict.payments.receiptScreenshotLabel}</Label>
            {proofName ? (
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
                <span className="flex min-w-0 items-center gap-2 truncate font-medium">
                  <FileText className="size-4 shrink-0 text-champagne-ink" />
                  <span className="truncate">{proofName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setProofName(null);
                    setProofMime(null);
                    setProofDataUrl(null);
                  }}
                  aria-label={dict.common.cancel}
                  className="ml-2 rounded-md p-1 text-muted-foreground hover:bg-accent"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="proof-file"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/25 px-4 py-3 text-xs text-muted-foreground transition-colors hover:border-champagne/60 hover:text-foreground"
              >
                <Upload className="size-4 text-champagne-ink" />
                <span>{dict.payments.attachProofPrompt}</span>
                <input
                  id="proof-file"
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={handleFile}
                />
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? dict.common.submitting : dict.payments.submitForVerification}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
