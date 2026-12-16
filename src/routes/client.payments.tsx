import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  IndianRupee,
  Receipt,
  ShieldCheck,
  Upload,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressBar } from "@/components/construction/ProgressBar";
import {
  GatewayStatusPill,
  PaymentStatusBadge,
  TestDataBadge,
} from "@/components/payments/PaymentStatusBadge";
import { PaymentTransactionsTable } from "@/components/payments/PaymentTransactionsTable";
import { SubmitPaymentProofDialog } from "@/components/payments/SubmitPaymentProofDialog";
import { totalBudget } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import {
  computeClientPaymentSummary,
  formatCurrencyINR,
  type PaymentInvoice,
} from "@/lib/payments";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/client/payments")({
  head: () => ({
    meta: [
      { title: "Payments & Invoices — BuildBid" },
      {
        name: "description",
        content: "View your construction payment schedule, invoices, receipts, and balance.",
      },
      { property: "og:title", content: "Payments & Invoices — BuildBid" },
      {
        property: "og:description",
        content: "View your construction payment schedule, invoices, receipts, and balance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientPaymentsPage,
});

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      order_id: string;
      prefill?: { name?: string; email?: string; contact?: string };
      theme?: { color?: string };
      handler: (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => void;
    }) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function ClientPaymentsPage() {
  const {
    session,
    clients,
    projects,
    invoices,
    payments,
    paymentGateway,
    isLoading,
    initiateGatewayCheckout,
    verifyClientGatewayPayment,
  } = useStore();
  const { dict, tf, translateError } = useI18n();
  const [proofInvoice, setProofInvoice] = useState<PaymentInvoice | null>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);

  const me =
    session?.role === "client" ? clients.find((c) => c.clientId === session.clientId) : undefined;

  // Enforce client isolation in UI as well (server bootstrap already scopes strictly to own clientId)
  const ownInvoices = useMemo(
    () => (me ? invoices.filter((i) => i.clientId === me.clientId) : []),
    [invoices, me],
  );
  const ownPayments = useMemo(
    () => (me ? payments.filter((p) => p.clientId === me.clientId) : []),
    [payments, me],
  );
  const ownProjects = useMemo(
    () => (me ? projects.filter((p) => p.clientId === me.clientId) : []),
    [projects, me],
  );
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const totalProjectCost = useMemo(
    () => ownProjects.reduce((sum, p) => sum + totalBudget(p), 0),
    [ownProjects],
  );

  const summary = useMemo(
    () => computeClientPaymentSummary(totalProjectCost, ownInvoices, ownPayments),
    [totalProjectCost, ownInvoices, ownPayments],
  );

  const outstandingInvoices = useMemo(
    () =>
      ownInvoices.filter(
        (i) => i.status === "Pending" || i.status === "Processing" || i.status === "Overdue",
      ),
    [ownInvoices],
  );

  // Handle Stripe checkout return verification
  useEffect(() => {
    if (typeof window === "undefined" || !me) return;
    const params = new URLSearchParams(window.location.search);
    const stripeSessionId = params.get("stripe_session");
    const invoiceId = params.get("invoice");
    if (!stripeSessionId || !invoiceId) return;

    void verifyClientGatewayPayment({
      invoiceId,
      provider: "stripe",
      stripeSessionId,
    })
      .then(() => {
        toast.success(dict.payments.paymentVerifiedToast);
        window.history.replaceState({}, "", window.location.pathname);
      })
      .catch((err: unknown) => {
        toast.error(translateError(err));
      });
  }, [me, verifyClientGatewayPayment, dict.payments.paymentVerifiedToast, translateError]);

  if (!me) return null;

  const handlePayNow = async (inv: PaymentInvoice) => {
    setPayingInvoiceId(inv.id);
    try {
      const checkout = await initiateGatewayCheckout({
        invoiceId: inv.id,
        portalOrigin: window.location.origin,
      });

      if (checkout.provider === "stripe") {
        window.location.assign(checkout.checkoutUrl);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay || !checkout.keyId) {
        toast.error("Could not load payment gateway checkout script.");
        return;
      }

      const rzp = new window.Razorpay({
        key: checkout.keyId,
        amount: checkout.amountPaise,
        currency: checkout.currency,
        name: "BuildBid Payments",
        description: `${checkout.invoiceNumber} — ${checkout.description}`,
        order_id: checkout.orderId,
        prefill: checkout.prefill,
        theme: { color: "#c6a875" },
        handler: (response) => {
          void verifyClientGatewayPayment({
            invoiceId: inv.id,
            provider: "razorpay",
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          })
            .then(() =>
              toast.success(
                tf(dict.payments.paymentVerifiedInvoiceToast, { invoice: inv.invoiceNumber }),
              ),
            )
            .catch((err: unknown) => toast.error(translateError(err)));
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(translateError(err));
    } finally {
      setPayingInvoiceId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Wallet className="size-6 text-champagne-ink" />
              {dict.payments.clientTitle}
            </h1>
            <GatewayStatusPill config={paymentGateway} />
          </div>
          <p className="text-sm text-muted-foreground">{dict.payments.clientSubtitle}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {dict.payments.totalProjectCost}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
              {formatCurrencyINR(summary.totalProjectCost)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {ownProjects[0]?.name ?? dict.payments.invoicedMilestoneTotal}
            </p>
          </div>

          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {dict.payments.amountPaid}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-success">
              {formatCurrencyINR(summary.amountPaid)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {dict.payments.verifiedSettledPayments}
            </p>
          </div>

          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {dict.payments.remainingBalance}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-champagne-ink">
              {formatCurrencyINR(summary.remainingBalance)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {tf(dict.payments.openRequestsSub, { count: summary.outstandingCount })}
              {summary.overdueCount > 0
                ? tf(dict.payments.overdueSuffix, { count: summary.overdueCount })
                : ""}
            </p>
          </div>

          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {dict.payments.paymentProgress}
              </p>
              <span className="font-mono text-sm font-bold text-champagne-ink">
                {summary.paymentProgressPercent}%
              </span>
            </div>
            <ProgressBar value={summary.paymentProgressPercent} className="mt-4" />
            <p className="mt-2 text-xs text-muted-foreground">
              {tf(dict.payments.ofTotal, {
                paid: formatCurrencyINR(summary.amountPaid),
                total: formatCurrencyINR(summary.totalProjectCost),
              })}
            </p>
          </div>
        </div>
      )}

      {/* Outstanding Payment Requests */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              {dict.payments.outstandingRequestsTitle}
            </h2>
            <p className="text-xs text-muted-foreground">{dict.payments.outstandingRequestsDesc}</p>
          </div>
        </div>

        {outstandingInvoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/70 px-6 py-10 text-center">
            <CheckCircle2 className="size-8 text-success" />
            <p className="mt-2.5 text-sm font-semibold">{dict.payments.noOutstandingTitle}</p>
            <p className="mt-1 text-xs text-muted-foreground">{dict.payments.noOutstandingDesc}</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {outstandingInvoices.map((inv) => (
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
                    </div>
                    <h3 className="text-base font-semibold text-foreground">{inv.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      {projectMap.get(inv.projectId) ?? inv.projectId} ·{" "}
                      {tf(dict.payments.duePrefix, { date: inv.dueDate })}
                    </p>
                    {inv.notes && <p className="pt-1 text-xs text-muted-foreground">{inv.notes}</p>}
                    {inv.clientProofSubmittedAt && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1 text-xs font-medium text-warning-foreground dark:text-gold">
                        <ShieldCheck className="size-3.5" />
                        {tf(dict.payments.proofSubmittedBanner, {
                          date: inv.clientProofSubmittedAt.slice(0, 10),
                        })}
                      </p>
                    )}
                  </div>

                  <div className="flex items-start gap-4">
                    {inv.qrSvgDataUrl && (
                      <div className="hidden rounded-xl border border-border bg-white p-1.5 sm:block">
                        <img
                          src={inv.qrSvgDataUrl}
                          alt={`QR ${inv.invoiceNumber}`}
                          className="size-20"
                        />
                      </div>
                    )}
                    <div className="text-right">
                      <p className="flex items-center justify-end gap-0.5 text-xl font-bold text-foreground">
                        <IndianRupee className="size-4 text-champagne-ink" />
                        {formatCurrencyINR(inv.amount).replace(/^₹/, "")}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {tf(dict.payments.duePrefix, { date: inv.dueDate })}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {inv.documentDataUrl && (
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={inv.documentDataUrl}
                          download={inv.documentName ?? `${inv.invoiceNumber}.pdf`}
                        >
                          <FileText className="size-3.5" />
                          {dict.payments.downloadInvoice}
                        </a>
                      </Button>
                    )}
                    {inv.paymentLinkUrl && inv.paymentLinkUrl.startsWith("http") && (
                      <Button asChild size="sm" variant="outline">
                        <a href={inv.paymentLinkUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="size-3.5" />
                          {dict.payments.openPaymentLink}
                        </a>
                      </Button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setProofInvoice(inv)}
                    >
                      <Upload className="size-3.5" />
                      {inv.clientProofSubmittedAt
                        ? dict.payments.updateTransferProof
                        : dict.payments.submitTransferRef}
                    </Button>

                    {paymentGateway.configured ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={payingInvoiceId === inv.id}
                        onClick={() => void handlePayNow(inv)}
                      >
                        <CreditCard className="size-3.5" />
                        {payingInvoiceId === inv.id
                          ? dict.payments.startingCheckout
                          : dict.payments.payOnline}
                      </Button>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">
                        {dict.payments.manualGatewayHint}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Downloadable Invoices Archive */}
      {ownInvoices.some((i) => i.documentDataUrl) && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">
            {dict.payments.downloadableInvoices}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ownInvoices
              .filter((i) => i.documentDataUrl)
              .map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-champagne-ink">
                      {inv.invoiceNumber}
                    </p>
                    <p className="truncate font-medium">{inv.title}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrencyINR(inv.amount)}</p>
                  </div>
                  <Button asChild size="icon" variant="outline" className="shrink-0">
                    <a
                      href={inv.documentDataUrl!}
                      download={inv.documentName ?? `${inv.invoiceNumber}.pdf`}
                      aria-label={`${dict.payments.downloadInvoice} ${inv.invoiceNumber}`}
                    >
                      <Download className="size-4" />
                    </a>
                  </Button>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Payment History */}
      <section className="space-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Receipt className="size-5 text-champagne-ink" />
            {dict.payments.historyReceiptsTitle}
          </h2>
          <p className="text-xs text-muted-foreground">{dict.payments.historyReceiptsDesc}</p>
        </div>
        <PaymentTransactionsTable
          payments={ownPayments}
          clients={[me]}
          projects={ownProjects}
          mode="client"
          isLoading={isLoading}
        />
      </section>

      <SubmitPaymentProofDialog
        invoice={proofInvoice}
        onOpenChange={(open) => {
          if (!open) setProofInvoice(null);
        }}
      />
    </div>
  );
}
