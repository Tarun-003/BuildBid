import { useMemo, useState } from "react";
import { Download, Eye, FilterX, Receipt, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Client } from "@/lib/clients";
import type { Project } from "@/lib/construction";
import {
  PAYMENT_STATUSES,
  filterTransactions,
  formatCurrencyINR,
  type PaymentStatus,
  type PaymentTransaction,
} from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { PaymentStatusBadge, TestDataBadge } from "./PaymentStatusBadge";
import { TransactionDetailDialog } from "./TransactionDetailDialog";

export function PaymentTransactionsTable({
  payments,
  clients,
  projects,
  mode,
  isLoading = false,
  fixedStatus,
  hideStatusFilter = false,
  onRecordManual,
}: {
  payments: PaymentTransaction[];
  clients: Client[];
  projects: Project[];
  mode: "builder" | "client";
  isLoading?: boolean;
  fixedStatus?: PaymentStatus;
  hideStatusFilter?: boolean;
  onRecordManual?: (invoiceId: string) => void;
}) {
  const { dict, translateEnum } = useI18n();
  const [search, setSearch] = useState("");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "All">(fixedStatus ?? "All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selected, setSelected] = useState<PaymentTransaction | null>(null);

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.clientId, c.name])), [clients]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const filtered = useMemo(
    () =>
      filterTransactions(payments, {
        search,
        clientId: clientFilter,
        projectId: projectFilter,
        status: fixedStatus ?? statusFilter,
        dateFrom,
        dateTo,
      }),
    [payments, search, clientFilter, projectFilter, fixedStatus, statusFilter, dateFrom, dateTo],
  );

  const hasFilters =
    Boolean(search.trim()) ||
    clientFilter !== "ALL" ||
    projectFilter !== "ALL" ||
    (!fixedStatus && statusFilter !== "All") ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const clearFilters = () => {
    setSearch("");
    setClientFilter("ALL");
    setProjectFilter("ALL");
    if (!fixedStatus) setStatusFilter("All");
    setDateFrom("");
    setDateTo("");
  };

  if (isLoading) {
    return (
      <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.payments.searchTxnsPlaceholder}
              aria-label={dict.payments.searchTxnsPlaceholder}
              className="pl-9"
            />
          </div>

          {mode === "builder" && (
            <Select value={clientFilter} onValueChange={setClientFilter}>
              <SelectTrigger aria-label={dict.payments.allClients}>
                <SelectValue placeholder={dict.payments.allClients} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{dict.payments.allClients}</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.clientId} value={c.clientId}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger aria-label={dict.payments.allProjects}>
              <SelectValue placeholder={dict.payments.allProjects} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{dict.payments.allProjects}</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {!hideStatusFilter && (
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
          )}

          <div className="flex items-center gap-2 lg:col-span-1">
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label={dict.payments.colDate}
              title={dict.payments.colDate}
            />
          </div>
          <div className="flex items-center gap-2 lg:col-span-1">
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label={dict.payments.colDate}
              title={dict.payments.colDate}
            />
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={clearFilters}
                aria-label={dict.payments.resetFilters}
                title={dict.payments.resetFilters}
              >
                <FilterX className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/70 px-6 py-12 text-center">
          <Receipt className="size-9 text-muted-foreground/60" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {dict.payments.noMatchingTxns}
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {hasFilters ? dict.payments.adjustFiltersHint : dict.payments.txnsAppearHint}
          </p>
          {hasFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={clearFilters}
            >
              {dict.payments.resetFilters}
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3.5">{dict.payments.colTxnId}</th>
                {mode === "builder" && <th className="p-3.5">{dict.payments.clientLabel}</th>}
                <th className="p-3.5">{dict.payments.projectLabel}</th>
                <th className="p-3.5">{dict.builder.colAmount}</th>
                <th className="p-3.5">{dict.payments.colMethod}</th>
                <th className="p-3.5">{dict.payments.colDate}</th>
                <th className="p-3.5">{dict.builder.colStatus}</th>
                <th className="p-3.5 text-right">{dict.payments.colActions}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((txn) => {
                const cName = clientMap.get(txn.clientId) ?? txn.clientId;
                const pName = projectMap.get(txn.projectId) ?? txn.projectId;
                const displayDate = (txn.paidAt ?? txn.createdAt).slice(0, 10);
                return (
                  <tr
                    key={txn.id}
                    className="border-b border-border/70 transition-colors duration-150 last:border-0 hover:bg-accent/40"
                  >
                    <td className="p-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {txn.transactionId}
                        </span>
                        <TestDataBadge isTest={txn.isTest} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{txn.invoiceNumber}</p>
                    </td>
                    {mode === "builder" && (
                      <td className="p-3.5">
                        <p className="font-medium">{cName}</p>
                        <p className="font-mono text-xs text-muted-foreground">{txn.clientId}</p>
                      </td>
                    )}
                    <td className="p-3.5">
                      <p className="font-medium">{pName}</p>
                      <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                        {txn.description}
                      </p>
                    </td>
                    <td className="p-3.5 font-semibold whitespace-nowrap">
                      {formatCurrencyINR(txn.amount)}
                    </td>
                    <td className="p-3.5 text-xs text-muted-foreground">
                      {translateEnum("paymentMethods", txn.paymentMethod)}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {displayDate}
                    </td>
                    <td className="p-3.5">
                      <PaymentStatusBadge status={txn.status} />
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setSelected(txn)}
                          aria-label={`${dict.common.details} ${txn.transactionId}`}
                        >
                          <Eye className="size-3.5" />
                          {dict.common.details}
                        </Button>
                        {txn.receiptUrl && (
                          <Button asChild size="icon" variant="outline" className="size-8">
                            <a
                              href={`${txn.receiptUrl}&portal=${mode}`}
                              download
                              aria-label={`${dict.payments.downloadReceipt} ${txn.transactionId}`}
                              title={dict.payments.downloadReceipt}
                            >
                              <Download className="size-3.5" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <TransactionDetailDialog
        payment={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        mode={mode}
        clientName={selected ? (clientMap.get(selected.clientId) ?? selected.clientId) : ""}
        projectName={selected ? (projectMap.get(selected.projectId) ?? selected.projectId) : ""}
        {...(onRecordManual ? { onRecordManual } : {})}
      />
    </div>
  );
}
