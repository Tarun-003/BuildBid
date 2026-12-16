import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FilePlus2,
  Receipt,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreatePaymentRequestDialog } from "@/components/payments/CreatePaymentRequestDialog";
import { InvoicesRequestsPanel } from "@/components/payments/InvoicesRequestsPanel";
import { PaymentAnalyticsChart } from "@/components/payments/PaymentAnalyticsChart";
import {
  GatewayStatusPill,
  PaymentStatusBadge,
  TestDataBadge,
} from "@/components/payments/PaymentStatusBadge";
import { PaymentTransactionsTable } from "@/components/payments/PaymentTransactionsTable";
import { QrPaymentLinksPanel } from "@/components/payments/QrPaymentLinksPanel";
import { RecordManualPaymentDialog } from "@/components/payments/RecordManualPaymentDialog";
import { useI18n } from "@/lib/i18n";
import {
  computeBuilderPaymentStats,
  computeMonthlyPaymentAnalytics,
  formatCurrencyINR,
  type PaymentInvoice,
} from "@/lib/payments";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder/payments")({
  head: () => ({
    meta: [
      { title: "Payments — BuildBid" },
      {
        name: "description",
        content:
          "Manage construction payment requests, milestone invoices, QR & payment links, and verified settlements.",
      },
      { property: "og:title", content: "Payments — BuildBid" },
      {
        property: "og:description",
        content:
          "Manage construction payment requests, milestone invoices, QR & payment links, and verified settlements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BuilderPaymentsPage,
});

function BuilderPaymentsPage() {
  const { clients, projects, invoices, payments, paymentGateway, isLoading } = useStore();
  const { dict, tf, translateEnum } = useI18n();
  const [activeTab, setActiveTab] = useState("overview");
  const [createOpen, setCreateOpen] = useState(false);
  const [recordInvoice, setRecordInvoice] = useState<PaymentInvoice | null>(null);

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.clientId, c.name])), [clients]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const stats = useMemo(() => computeBuilderPaymentStats(invoices, payments), [invoices, payments]);
  const monthlyData = useMemo(
    () => computeMonthlyPaymentAnalytics(payments, invoices, 6),
    [payments, invoices],
  );
  const receivedPayments = useMemo(() => payments.filter((p) => p.status === "Paid"), [payments]);

  const openRecordByInvoiceId = (invoiceId: string) => {
    const inv = invoices.find((i) => i.id === invoiceId) ?? null;
    setRecordInvoice(inv);
  };

  const kpiCards = [
    {
      label: dict.payments.totalReceived,
      value: formatCurrencyINR(stats.totalReceived),
      sub: tf(dict.payments.settledTxns, { count: stats.paidCount }),
      icon: CheckCircle2,
      valueCls: "text-success",
      iconCls: "border-success/30 bg-success/12 text-success",
    },
    {
      label: dict.payments.pendingPayments,
      value: formatCurrencyINR(stats.pendingAmount),
      sub: tf(dict.payments.activeRequests, { count: stats.pendingCount }),
      icon: Clock,
      valueCls: "text-warning-foreground dark:text-gold",
      iconCls: "border-gold/40 bg-gold/15 text-champagne-ink",
    },
    {
      label: dict.payments.overduePayments,
      value: formatCurrencyINR(stats.overdueAmount),
      sub: tf(dict.payments.pastDueDate, { count: stats.overdueCount }),
      icon: AlertTriangle,
      valueCls: stats.overdueCount > 0 ? "text-destructive" : "text-foreground",
      iconCls:
        stats.overdueCount > 0
          ? "border-destructive/35 bg-destructive/12 text-destructive"
          : "border-border bg-secondary/70 text-muted-foreground",
    },
    {
      label: dict.payments.totalTransactions,
      value: String(stats.totalTransactions),
      sub: tf(dict.payments.invoicesIssued, { count: invoices.length }),
      icon: Receipt,
      valueCls: "text-foreground",
      iconCls: "border-champagne/40 bg-champagne/15 text-champagne-ink",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Wallet className="size-6 text-champagne-ink" />
              {dict.payments.title}
            </h1>
            <GatewayStatusPill config={paymentGateway} />
          </div>
          <p className="text-sm text-muted-foreground">{dict.payments.builderSubtitle}</p>
        </div>

        <Button type="button" onClick={() => setCreateOpen(true)}>
          <FilePlus2 className="size-4" />
          {dict.payments.createPaymentRequest}
        </Button>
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
          {kpiCards.map((card, index) => (
            <div
              key={card.label}
              className={`bb-card-interactive bb-stagger-${Math.min(index + 1, 4)} rounded-2xl border border-border bg-card p-5`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {card.label}
                </p>
                <span
                  className={`inline-flex size-8 items-center justify-center rounded-xl border ${card.iconCls}`}
                >
                  <card.icon className="size-4" />
                </span>
              </div>
              <p className={`mt-2.5 text-2xl font-bold tracking-tight ${card.valueCls}`}>
                {card.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{card.sub}</p>
            </div>
          ))}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 p-1.5">
          <TabsTrigger value="overview">{dict.payments.tabs.overview}</TabsTrigger>
          <TabsTrigger value="received">{dict.payments.tabs.received}</TabsTrigger>
          <TabsTrigger value="invoices">{dict.payments.tabs.invoices}</TabsTrigger>
          <TabsTrigger value="links">{dict.payments.tabs.links}</TabsTrigger>
          <TabsTrigger value="history">{dict.payments.tabs.history}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <PaymentAnalyticsChart data={monthlyData} />

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Transactions */}
            <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold tracking-tight">
                    {dict.payments.recentTransactions}
                  </h3>
                  <p className="text-xs text-muted-foreground">{dict.payments.latestSettlements}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setActiveTab("history")}
                >
                  {dict.common.viewAll}
                  <ArrowUpRight className="size-3.5" />
                </Button>
              </div>

              {payments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-muted/25 p-8 text-center text-xs text-muted-foreground">
                  {dict.payments.noTransactionsYet}
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {payments.slice(0, 5).map((txn) => (
                    <div
                      key={txn.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {txn.transactionId}
                          </span>
                          <PaymentStatusBadge status={txn.status} />
                          <TestDataBadge isTest={txn.isTest} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {clientMap.get(txn.clientId) ?? txn.clientId} ·{" "}
                          {projectMap.get(txn.projectId) ?? txn.projectId} ·{" "}
                          {translateEnum("paymentMethods", txn.paymentMethod)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">
                          {formatCurrencyINR(txn.amount)}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {(txn.paidAt ?? txn.createdAt).slice(0, 10)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Deadlines */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-base font-semibold tracking-tight">
                    <CalendarClock className="size-4 text-champagne-ink" />
                    {dict.payments.upcomingDeadlines}
                  </h3>
                  <p className="text-xs text-muted-foreground">{dict.payments.scheduledDueDates}</p>
                </div>
              </div>

              {stats.upcomingDeadlines.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-muted/25 p-6 text-center text-xs text-muted-foreground">
                  {dict.payments.noUpcomingDeadlines}
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.upcomingDeadlines.map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-border/80 bg-muted/30 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-champagne-ink">
                          {inv.invoiceNumber}
                        </span>
                        <span className="font-mono text-muted-foreground">
                          {tf(dict.payments.duePrefix, { date: inv.dueDate })}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 font-medium text-foreground">{inv.title}</p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="text-muted-foreground">
                          {clientMap.get(inv.clientId) ?? inv.clientId}
                        </span>
                        <span className="font-semibold text-foreground">
                          {formatCurrencyINR(inv.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Outstanding Invoices */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold tracking-tight">
                  {dict.payments.outstandingInvoices}
                </h3>
                <p className="text-xs text-muted-foreground">{dict.payments.openOverdueSubtitle}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setActiveTab("invoices")}
              >
                {dict.payments.manageAllInvoices}
              </Button>
            </div>

            {stats.outstandingInvoices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/25 p-8 text-center text-xs text-muted-foreground">
                {dict.payments.allSettled}
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {stats.outstandingInvoices.slice(0, 6).map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-champagne-ink">
                          {inv.invoiceNumber}
                        </span>
                        <PaymentStatusBadge status={inv.status} />
                        <TestDataBadge isTest={inv.isTest} />
                      </div>
                      <p className="truncate text-sm font-medium text-foreground">{inv.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {clientMap.get(inv.clientId) ?? inv.clientId} ·{" "}
                        {tf(dict.payments.duePrefix, { date: inv.dueDate })}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="font-bold text-foreground">
                        {formatCurrencyINR(inv.amount)}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setRecordInvoice(inv)}
                      >
                        {dict.payments.recordPayment}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="received" className="space-y-4">
          <PaymentTransactionsTable
            payments={receivedPayments}
            clients={clients}
            projects={projects}
            mode="builder"
            isLoading={isLoading}
            fixedStatus="Paid"
            hideStatusFilter
          />
        </TabsContent>

        <TabsContent value="invoices">
          <InvoicesRequestsPanel
            invoices={invoices}
            payments={payments}
            clients={clients}
            projects={projects}
            onCreateRequest={() => setCreateOpen(true)}
            onRecordPayment={(inv) => setRecordInvoice(inv)}
            onSwitchToQrTab={() => setActiveTab("links")}
          />
        </TabsContent>

        <TabsContent value="links">
          <QrPaymentLinksPanel
            invoices={invoices}
            clients={clients}
            projects={projects}
            gateway={paymentGateway}
          />
        </TabsContent>

        <TabsContent value="history">
          <PaymentTransactionsTable
            payments={payments}
            clients={clients}
            projects={projects}
            mode="builder"
            isLoading={isLoading}
            onRecordManual={openRecordByInvoiceId}
          />
        </TabsContent>
      </Tabs>

      <CreatePaymentRequestDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        clients={clients}
        projects={projects}
      />

      <RecordManualPaymentDialog
        invoice={recordInvoice}
        onOpenChange={(open) => {
          if (!open) setRecordInvoice(null);
        }}
      />
    </div>
  );
}
