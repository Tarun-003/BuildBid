export const PAYMENT_STATUSES = [
  "Pending",
  "Processing",
  "Paid",
  "Failed",
  "Overdue",
  "Refunded",
  "Cancelled",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const MANUAL_PAYMENT_METHODS = [
  "UPI",
  "NEFT/RTGS",
  "Bank Transfer",
  "Cheque",
  "Cash",
] as const;

export type ManualPaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number];

export type PaymentMethod =
  ManualPaymentMethod | "Payment Link" | "Payment QR" | "Card" | "Gateway" | "Pending";

export type GatewayProvider = "none" | "razorpay" | "stripe";

export interface PaymentGatewayConfig {
  configured: boolean;
  provider: GatewayProvider;
  mode: "test" | "live" | "manual";
  publicKey: string | null;
  upiQrSupported: boolean;
}

export interface PaymentAuditEntry {
  id: string;
  action: string;
  actorRole: "builder" | "client" | "system" | "webhook";
  actorLabel: string;
  note: string;
  at: string;
}

export interface PaymentInvoice {
  id: string;
  builderId: string;
  clientId: string;
  projectId: string;
  invoiceNumber: string;
  title: string;
  notes: string;
  amount: number;
  currency: "INR";
  dueDate: string;
  status: PaymentStatus;
  documentName: string | null;
  documentMime: string | null;
  documentDataUrl: string | null;
  paymentLinkId: string | null;
  paymentLinkUrl: string | null;
  qrPayload: string | null;
  qrSvgDataUrl: string | null;
  qrProvider: string | null;
  gatewayOrderId: string | null;
  clientProofName: string | null;
  clientProofMime: string | null;
  clientProofDataUrl: string | null;
  clientProofReference: string | null;
  clientProofSubmittedAt: string | null;
  isTest: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransaction {
  id: string;
  builderId: string;
  clientId: string;
  projectId: string;
  invoiceId: string;
  invoiceNumber: string;
  description: string;
  amount: number;
  currency: "INR";
  paymentMethod: PaymentMethod;
  transactionId: string;
  status: PaymentStatus;
  dueDate: string;
  paidAt: string | null;
  receiptUrl: string | null;
  notes: string;
  recordedByRole: "builder" | "gateway_webhook" | "gateway_verify" | "system";
  gatewayProvider: "razorpay" | "stripe" | "manual" | "none";
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  gatewaySignatureVerified: boolean;
  isTest: boolean;
  auditTrail: PaymentAuditEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentRequestInput {
  clientId: string;
  projectId: string;
  title: string;
  amount: number;
  dueDate: string;
  notes?: string;
  documentName?: string | null;
  documentMime?: string | null;
  documentDataUrl?: string | null;
}

export interface RecordManualPaymentInput {
  invoiceId: string;
  amount: number;
  paymentMethod: ManualPaymentMethod;
  transactionId?: string;
  paidAt: string;
  notes?: string;
}

export interface UpdatePaymentStatusInput {
  paymentId: string;
  status: "Failed" | "Refunded" | "Cancelled";
  reason?: string;
}

export interface SubmitPaymentProofInput {
  invoiceId: string;
  reference: string;
  proofName?: string | null;
  proofMime?: string | null;
  proofDataUrl?: string | null;
}

export interface GeneratePaymentLinkInput {
  invoiceId: string;
  kind: "link" | "qr" | "both";
}

export interface TransactionFilters {
  search?: string;
  clientId?: string;
  projectId?: string;
  status?: PaymentStatus | "All";
  dateFrom?: string;
  dateTo?: string;
}

const ALLOWED_DATA_URL_PREFIXES = [
  "data:application/pdf;base64,",
  "data:image/png;base64,",
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
  "data:image/webp;base64,",
];

export const MAX_DOCUMENT_BYTES = 1_500_000;

export function todayIsoDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isValidPaymentDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function effectivePaymentStatus(
  status: PaymentStatus,
  dueDate: string,
  todayIso = todayIsoDate(),
): PaymentStatus {
  if ((status === "Pending" || status === "Processing") && dueDate && dueDate < todayIso) {
    return "Overdue";
  }
  return status;
}

export function isSafeDocumentDataUrl(dataUrl: string): boolean {
  const lower = dataUrl.toLowerCase();
  if (!ALLOWED_DATA_URL_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return false;
  }
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx < 0) return false;
  const base64 = dataUrl.slice(commaIdx + 1);
  // Rough decoded byte estimate
  const approxBytes = Math.floor((base64.length * 3) / 4);
  return approxBytes > 0 && approxBytes <= MAX_DOCUMENT_BYTES;
}

export function validatePaymentRequestInput(input: CreatePaymentRequestInput): string | null {
  if (!input.clientId.trim()) return "Select a client for this payment request.";
  if (!input.projectId.trim()) return "Select a project for this payment request.";
  const title = input.title.trim();
  if (title.length < 3) return "Enter a milestone or invoice description (at least 3 characters).";
  if (title.length > 180) return "Description must be 180 characters or fewer.";
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return "Enter a valid payment amount in INR greater than 0.";
  }
  if (input.amount > 1_000_000_000) {
    return "Payment amount exceeds maximum single-invoice limit.";
  }
  if (!isValidPaymentDate(input.dueDate)) {
    return "Enter a valid due date (YYYY-MM-DD).";
  }
  if (input.documentDataUrl && !isSafeDocumentDataUrl(input.documentDataUrl)) {
    return "Uploaded invoice document must be a PDF, PNG, JPG, or WEBP file under 1.5 MB.";
  }
  return null;
}

export function validateManualPaymentInput(input: RecordManualPaymentInput): string | null {
  if (!input.invoiceId.trim()) return "Select an invoice to record payment against.";
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return "Payment amount must be greater than 0.";
  }
  if (!MANUAL_PAYMENT_METHODS.includes(input.paymentMethod)) {
    return "Select a valid payment method.";
  }
  if (!isValidPaymentDate(input.paidAt.slice(0, 10))) {
    return "Enter a valid payment date.";
  }
  return null;
}

export function validatePaymentProofInput(input: SubmitPaymentProofInput): string | null {
  if (!input.invoiceId.trim()) return "Select an invoice.";
  const ref = input.reference.trim();
  if (ref.length < 4 && !input.proofDataUrl) {
    return "Provide a transaction reference/UTR or upload a payment screenshot.";
  }
  if (input.proofDataUrl && !isSafeDocumentDataUrl(input.proofDataUrl)) {
    return "Payment proof must be a PDF, PNG, JPG, or WEBP file under 1.5 MB.";
  }
  return null;
}

export function generateInvoiceNumber(
  existingNumbers: string[],
  year = new Date().getFullYear(),
): string {
  const prefix = `INV-${year}-`;
  let maxSeq = 0;
  for (const num of existingNumbers) {
    if (num.startsWith(prefix)) {
      const parsed = Number.parseInt(num.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) maxSeq = parsed;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export function generateTransactionId(prefix = "TXN"): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

export function buildUpiUri(params: {
  vpa: string;
  payeeName: string;
  amount: number;
  invoiceNumber: string;
  note: string;
}): string {
  const search = new URLSearchParams({
    pa: params.vpa,
    pn: params.payeeName.slice(0, 48),
    am: params.amount.toFixed(2),
    cu: "INR",
    tr: params.invoiceNumber,
    tn: params.note.slice(0, 60),
  });
  return `upi://pay?${search.toString()}`;
}

export interface BuilderPaymentStats {
  totalReceived: number;
  pendingAmount: number;
  overdueAmount: number;
  totalTransactions: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  outstandingInvoices: PaymentInvoice[];
  upcomingDeadlines: PaymentInvoice[];
}

export function computeBuilderPaymentStats(
  invoices: PaymentInvoice[],
  payments: PaymentTransaction[],
  todayIso = todayIsoDate(),
): BuilderPaymentStats {
  const paidPayments = payments.filter((p) => p.status === "Paid");
  const totalReceived = paidPayments.reduce((sum, p) => sum + p.amount, 0);

  let pendingAmount = 0;
  let overdueAmount = 0;
  let pendingCount = 0;
  let overdueCount = 0;
  const outstandingInvoices: PaymentInvoice[] = [];

  for (const inv of invoices) {
    const eff = effectivePaymentStatus(inv.status, inv.dueDate, todayIso);
    if (eff === "Pending" || eff === "Processing") {
      pendingAmount += inv.amount;
      pendingCount += 1;
      outstandingInvoices.push({ ...inv, status: eff });
    } else if (eff === "Overdue") {
      overdueAmount += inv.amount;
      overdueCount += 1;
      outstandingInvoices.push({ ...inv, status: "Overdue" });
    }
  }

  outstandingInvoices.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const upcomingDeadlines = outstandingInvoices
    .filter((inv) => inv.dueDate >= todayIso)
    .slice(0, 5);

  return {
    totalReceived,
    pendingAmount,
    overdueAmount,
    totalTransactions: payments.length,
    paidCount: paidPayments.length,
    pendingCount,
    overdueCount,
    outstandingInvoices,
    upcomingDeadlines,
  };
}

export interface MonthlyPaymentPoint {
  month: string;
  label: string;
  received: number;
  requested: number;
  overdue: number;
}

export function computeMonthlyPaymentAnalytics(
  payments: PaymentTransaction[],
  invoices: PaymentInvoice[],
  monthsCount = 6,
  refDate = new Date(),
  todayIso = todayIsoDate(refDate),
): MonthlyPaymentPoint[] {
  const points: MonthlyPaymentPoint[] = [];
  const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" });

  for (let offset = monthsCount - 1; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth() - offset, 1));
    const key = d.toISOString().slice(0, 7);
    points.push({
      month: key,
      label: monthFmt.format(d),
      received: 0,
      requested: 0,
      overdue: 0,
    });
  }

  const byMonth = new Map(points.map((p) => [p.month, p]));

  for (const pmt of payments) {
    if (pmt.status !== "Paid") continue;
    const key = (pmt.paidAt ?? pmt.createdAt).slice(0, 7);
    const point = byMonth.get(key);
    if (point) point.received += pmt.amount;
  }

  for (const inv of invoices) {
    if (inv.status === "Cancelled" || inv.status === "Refunded") continue;
    const reqKey = inv.dueDate.slice(0, 7) || inv.createdAt.slice(0, 7);
    const eff = effectivePaymentStatus(inv.status, inv.dueDate, todayIso);
    const point = byMonth.get(reqKey);
    if (point) {
      point.requested += inv.amount;
      if (eff === "Overdue") point.overdue += inv.amount;
    }
  }

  return points;
}

export interface ClientPaymentSummary {
  totalProjectCost: number;
  totalInvoiced: number;
  amountPaid: number;
  remainingBalance: number;
  paymentProgressPercent: number;
  outstandingCount: number;
  overdueCount: number;
}

export function computeClientPaymentSummary(
  totalProjectCost: number,
  invoices: PaymentInvoice[],
  payments: PaymentTransaction[],
  todayIso = todayIsoDate(),
): ClientPaymentSummary {
  const activeInvoices = invoices.filter(
    (inv) => inv.status !== "Cancelled" && inv.status !== "Refunded",
  );
  const totalInvoiced = activeInvoices.reduce((sum, inv) => sum + inv.amount, 0);
  const amountPaid = payments
    .filter((p) => p.status === "Paid")
    .reduce((sum, p) => sum + p.amount, 0);

  const denominator = Math.max(totalProjectCost, totalInvoiced);
  const remainingBalance = Math.max(0, denominator - amountPaid);
  const paymentProgressPercent =
    denominator > 0 ? Math.min(100, Math.round((amountPaid / denominator) * 100)) : 0;

  let outstandingCount = 0;
  let overdueCount = 0;
  for (const inv of activeInvoices) {
    const eff = effectivePaymentStatus(inv.status, inv.dueDate, todayIso);
    if (eff === "Pending" || eff === "Processing") outstandingCount += 1;
    if (eff === "Overdue") {
      outstandingCount += 1;
      overdueCount += 1;
    }
  }

  return {
    totalProjectCost: denominator,
    totalInvoiced,
    amountPaid,
    remainingBalance,
    paymentProgressPercent,
    outstandingCount,
    overdueCount,
  };
}

export function filterTransactions(
  transactions: PaymentTransaction[],
  filters: TransactionFilters,
  todayIso = todayIsoDate(),
): PaymentTransaction[] {
  const search = (filters.search ?? "").trim().toLowerCase();
  return transactions.filter((txn) => {
    const effStatus = effectivePaymentStatus(txn.status, txn.dueDate, todayIso);
    if (filters.clientId && filters.clientId !== "ALL" && txn.clientId !== filters.clientId) {
      return false;
    }
    if (filters.projectId && filters.projectId !== "ALL" && txn.projectId !== filters.projectId) {
      return false;
    }
    if (filters.status && filters.status !== "All" && effStatus !== filters.status) {
      return false;
    }
    const txnDate = (txn.paidAt ?? txn.createdAt).slice(0, 10);
    if (filters.dateFrom && txnDate < filters.dateFrom) return false;
    if (filters.dateTo && txnDate > filters.dateTo) return false;
    if (search) {
      const hay =
        `${txn.transactionId} ${txn.invoiceNumber} ${txn.description} ${txn.paymentMethod}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildReceiptHtml(
  payment: PaymentTransaction,
  meta: {
    builderName: string;
    clientName: string;
    clientEmail: string;
    projectName: string;
    invoiceTitle: string;
  },
): string {
  const statusBadge = escapeHtml(payment.status);
  const testBanner = payment.isTest
    ? `<div class="banner">TEST / DEMO TRANSACTION — Not a live financial settlement</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>BuildBid Receipt ${escapeHtml(payment.transactionId)}</title>
  <style>
    body { font-family: Inter, system-ui, -apple-system, sans-serif; background: #f4f0e8; color: #202124; margin: 0; padding: 32px; }
    .card { max-width: 720px; margin: 0 auto; background: #ffffff; border: 1px solid #ddd2be; border-radius: 16px; padding: 32px; box-shadow: 0 12px 30px -16px rgba(32,33,36,0.12); }
    .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #ddd2be; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { font-family: Georgia, serif; font-size: 24px; font-weight: 700; color: #202124; }
    .brand span { color: #a88c58; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; background: #f4f0e8; border: 1px solid #c6a875; color: #202124; }
    .banner { margin-bottom: 18px; padding: 10px 14px; border-radius: 8px; background: #fff4df; border: 1px solid #dfb063; color: #6e4914; font-size: 12px; font-weight: 600; }
    .amount-box { background: #202124; color: #f4f0e8; border-radius: 12px; padding: 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    .amount-label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #c6a875; }
    .amount-val { font-size: 28px; font-weight: 700; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 14px; }
    .field dt { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #77756f; }
    .field dd { margin: 4px 0 0; font-weight: 600; color: #202124; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid #ddd2be; font-size: 12px; color: #77756f; display: flex; justify-content: space-between; }
    @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div>
        <div class="brand">Build<span>Bid</span></div>
        <div style="font-size:12px;color:#77756f;margin-top:4px;">Construction Payment Receipt</div>
      </div>
      <div style="text-align:right;">
        <span class="badge">${statusBadge}</span>
        <div class="mono" style="font-size:12px;margin-top:8px;color:#414247;">${escapeHtml(payment.invoiceNumber)}</div>
      </div>
    </div>
    ${testBanner}
    <div class="amount-box">
      <div>
        <div class="amount-label">Payment Amount (${escapeHtml(payment.currency)})</div>
        <div class="amount-val">${escapeHtml(formatCurrencyINR(payment.amount))}</div>
      </div>
      <div style="text-align:right;">
        <div class="amount-label">Transaction ID</div>
        <div class="mono" style="font-size:14px;margin-top:4px;color:#f4f0e8;">${escapeHtml(payment.transactionId)}</div>
      </div>
    </div>
    <dl class="grid">
      <div class="field"><dt>Builder</dt><dd>${escapeHtml(meta.builderName)}</dd></div>
      <div class="field"><dt>Client</dt><dd>${escapeHtml(meta.clientName)} (${escapeHtml(payment.clientId)})</dd></div>
      <div class="field"><dt>Project</dt><dd>${escapeHtml(meta.projectName)}</dd></div>
      <div class="field"><dt>Milestone / Invoice</dt><dd>${escapeHtml(meta.invoiceTitle)}</dd></div>
      <div class="field"><dt>Payment Method</dt><dd>${escapeHtml(payment.paymentMethod)}</dd></div>
      <div class="field"><dt>Payment Date</dt><dd>${escapeHtml(payment.paidAt ? payment.paidAt.slice(0, 10) : payment.createdAt.slice(0, 10))}</dd></div>
      <div class="field"><dt>Due Date</dt><dd>${escapeHtml(payment.dueDate)}</dd></div>
      <div class="field"><dt>Verification</dt><dd>${payment.gatewaySignatureVerified ? "Verified Gateway Settlement" : "Builder Recorded / Audited"}</dd></div>
    </dl>
    ${payment.notes ? `<div style="margin-top:20px;font-size:13px;color:#414247;"><strong>Notes:</strong> ${escapeHtml(payment.notes)}</div>` : ""}
    <div class="footer">
      <span>Generated by BuildBid Payments</span>
      <span>${escapeHtml(new Date().toISOString().slice(0, 10))}</span>
    </div>
  </div>
</body>
</html>`;
}
