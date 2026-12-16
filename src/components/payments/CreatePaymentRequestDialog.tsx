import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, Upload, X } from "lucide-react";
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
import type { Client } from "@/lib/clients";
import type { Project } from "@/lib/construction";
import {
  MAX_DOCUMENT_BYTES,
  formatCurrencyINR,
  isSafeDocumentDataUrl,
  todayIsoDate,
} from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export function CreatePaymentRequestDialog({
  open,
  onOpenChange,
  clients,
  projects,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: Client[];
  projects: Project[];
}) {
  const { createPaymentRequest } = useStore();
  const { dict, tf, translateError } = useI18n();
  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return todayIsoDate(d);
  });
  const [notes, setNotes] = useState("");
  const [docName, setDocName] = useState<string | null>(null);
  const [docMime, setDocMime] = useState<string | null>(null);
  const [docDataUrl, setDocDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (!clientId && clients[0]) {
      const firstClient = clients[0];
      setClientId(firstClient.clientId);
      const owned = projects.find((p) => p.clientId === firstClient.clientId);
      if (owned) setProjectId(owned.id);
      else if (projects[0] && !projects[0].clientId) setProjectId(projects[0].id);
    }
  }, [open, clients, projects, clientId]);

  const compatibleProjects = projects.filter((p) => !p.clientId || p.clientId === clientId);

  const handleClientChange = (nextClientId: string) => {
    setClientId(nextClientId);
    const currentProject = projects.find((p) => p.id === projectId);
    if (currentProject?.clientId && currentProject.clientId !== nextClientId) {
      const matching =
        projects.find((p) => p.clientId === nextClientId) ?? projects.find((p) => !p.clientId);
      setProjectId(matching?.id ?? "");
    } else if (!projectId) {
      const matching = projects.find((p) => p.clientId === nextClientId);
      if (matching) setProjectId(matching.id);
    }
  };

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    const proj = projects.find((p) => p.id === nextProjectId);
    if (proj?.clientId && proj.clientId !== clientId) {
      setClientId(proj.clientId);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast.error(dict.errors["Document size must be 1.5 MB or smaller."] ?? file.name);
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!isSafeDocumentDataUrl(result)) {
        toast.error(dict.errors["Upload a PDF, PNG, JPG, or WEBP file under 1.5 MB."] ?? "");
        return;
      }
      setDocName(file.name);
      setDocMime(file.type || "application/octet-stream");
      setDocDataUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setTitle("");
    setAmount("");
    setNotes("");
    setDocName(null);
    setDocMime(null);
    setDocDataUrl(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(dict.payments.invalidAmountErr);
      return;
    }
    setBusy(true);
    try {
      const created = await createPaymentRequest({
        clientId,
        projectId,
        title: title.trim(),
        amount: Math.round(numericAmount),
        dueDate,
        notes: notes.trim(),
        documentName: docName,
        documentMime: docMime,
        documentDataUrl: docDataUrl,
      });
      toast.success(
        tf(dict.payments.requestCreatedToast, { invoice: created.invoice.invoiceNumber }),
        {
          description: tf(dict.payments.requestCreatedToastDesc, {
            amount: formatCurrencyINR(created.invoice.amount),
            clientId,
          }),
        },
      );
      resetForm();
      onOpenChange(false);
    } catch (err) {
      const msg = translateError(
        err instanceof Error ? err.message : "Could not create payment request.",
      );
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const parsedAmount = Number(amount);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{dict.payments.createPaymentRequest}</DialogTitle>
          <DialogDescription>{dict.payments.createDialogDesc}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pay-client">{dict.payments.clientLabel}</Label>
              <Select value={clientId} onValueChange={handleClientChange}>
                <SelectTrigger id="pay-client" aria-label={dict.payments.clientLabel}>
                  <SelectValue placeholder={dict.payments.chooseClient} />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.clientId} value={c.clientId}>
                      {c.name} ({c.clientId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-project">{dict.payments.projectLabel}</Label>
              <Select value={projectId} onValueChange={handleProjectChange}>
                <SelectTrigger id="pay-project" aria-label={dict.payments.projectLabel}>
                  <SelectValue placeholder={dict.payments.chooseProject} />
                </SelectTrigger>
                <SelectContent>
                  {compatibleProjects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-title">{dict.payments.milestoneDescLabel}</Label>
            <Input
              id="pay-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={dict.payments.milestoneDescPlaceholder}
              required
              minLength={3}
              maxLength={180}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">{dict.payments.amountInrLabel}</Label>
              <Input
                id="pay-amount"
                type="number"
                min={1}
                step={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1250000"
                required
              />
              {Number.isFinite(parsedAmount) && parsedAmount > 0 && (
                <p className="text-xs font-medium text-champagne-ink">
                  {formatCurrencyINR(Math.round(parsedAmount))}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-due">{dict.payments.dueDateLabel}</Label>
              <Input
                id="pay-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-notes">{dict.payments.additionalNotesLabel}</Label>
            <Textarea
              id="pay-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={dict.payments.additionalNotesPlaceholder}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pay-doc">{dict.payments.supportingDocLabel}</Label>
            {docName ? (
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
                <span className="flex min-w-0 items-center gap-2 truncate font-medium">
                  <FileText className="size-4 shrink-0 text-champagne-ink" />
                  <span className="truncate">{docName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDocName(null);
                    setDocMime(null);
                    setDocDataUrl(null);
                  }}
                  aria-label={dict.common.cancel}
                  className="ml-2 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="pay-doc"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/25 px-4 py-3 text-xs text-muted-foreground transition-colors hover:border-champagne/60 hover:text-foreground"
              >
                <Upload className="size-4 text-champagne-ink" />
                <span>{dict.payments.uploadSupportingDoc}</span>
                <input
                  id="pay-doc"
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>

          {error && (
            <p className="bb-error-enter rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" disabled={busy || !clientId || !projectId}>
              {busy ? dict.payments.creatingRequest : dict.payments.sendPaymentRequest}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
