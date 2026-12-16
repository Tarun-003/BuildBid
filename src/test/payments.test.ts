import { describe, expect, it } from "vitest";
import {
  buildReceiptHtml,
  buildUpiUri,
  computeBuilderPaymentStats,
  computeClientPaymentSummary,
  computeMonthlyPaymentAnalytics,
  effectivePaymentStatus,
  filterTransactions,
  generateInvoiceNumber,
  validateManualPaymentInput,
  validatePaymentProofInput,
  validatePaymentRequestInput,
  type PaymentInvoice,
  type PaymentTransaction,
} from "@/lib/payments";

const sampleInvoices: PaymentInvoice[] = [
  {
    id: "inv-1",
    builderId: "b1",
    clientId: "CLT-2026-5621",
    projectId: "greenview-14",
    invoiceNumber: "INV-2026-0001",
    title: "Foundation Milestone",
    notes: "",
    amount: 2000000,
    currency: "INR",
    dueDate: "2026-10-01",
    status: "Paid",
    documentName: null,
    documentMime: null,
    documentDataUrl: null,
    paymentLinkId: null,
    paymentLinkUrl: null,
    qrPayload: null,
    qrSvgDataUrl: null,
    qrProvider: null,
    gatewayOrderId: null,
    clientProofName: null,
    clientProofMime: null,
    clientProofDataUrl: null,
    clientProofReference: null,
    clientProofSubmittedAt: null,
    isTest: false,
    createdAt: "2026-09-15T10:00:00.000Z",
    updatedAt: "2026-09-28T10:00:00.000Z",
  },
  {
    id: "inv-2",
    builderId: "b1",
    clientId: "CLT-2026-5621",
    projectId: "greenview-14",
    invoiceNumber: "INV-2026-0002",
    title: "Slab Casting",
    notes: "",
    amount: 1500000,
    currency: "INR",
    dueDate: "2026-12-01",
    status: "Pending",
    documentName: null,
    documentMime: null,
    documentDataUrl: null,
    paymentLinkId: null,
    paymentLinkUrl: null,
    qrPayload: null,
    qrSvgDataUrl: null,
    qrProvider: null,
    gatewayOrderId: null,
    clientProofName: null,
    clientProofMime: null,
    clientProofDataUrl: null,
    clientProofReference: null,
    clientProofSubmittedAt: null,
    isTest: false,
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-20T10:00:00.000Z",
  },
  {
    id: "inv-3",
    builderId: "b1",
    clientId: "CLT-2026-5621",
    projectId: "greenview-14",
    invoiceNumber: "INV-2026-0003",
    title: "Roofing Stage",
    notes: "",
    amount: 1000000,
    currency: "INR",
    dueDate: "2026-12-25",
    status: "Pending",
    documentName: null,
    documentMime: null,
    documentDataUrl: null,
    paymentLinkId: null,
    paymentLinkUrl: null,
    qrPayload: null,
    qrSvgDataUrl: null,
    qrProvider: null,
    gatewayOrderId: null,
    clientProofName: null,
    clientProofMime: null,
    clientProofDataUrl: null,
    clientProofReference: null,
    clientProofSubmittedAt: null,
    isTest: false,
    createdAt: "2026-12-10T10:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
  },
];

const samplePayments: PaymentTransaction[] = [
  {
    id: "pmt-1",
    builderId: "b1",
    clientId: "CLT-2026-5621",
    projectId: "greenview-14",
    invoiceId: "inv-1",
    invoiceNumber: "INV-2026-0001",
    description: "Foundation Milestone",
    amount: 2000000,
    currency: "INR",
    paymentMethod: "NEFT/RTGS",
    transactionId: "UTR-112233",
    status: "Paid",
    dueDate: "2026-10-01",
    paidAt: "2026-09-28T10:00:00.000Z",
    receiptUrl: "/api/payments/receipt?id=pmt-1",
    notes: "",
    recordedByRole: "builder",
    gatewayProvider: "manual",
    gatewayOrderId: null,
    gatewayPaymentId: null,
    gatewaySignatureVerified: false,
    isTest: false,
    auditTrail: [],
    createdAt: "2026-09-15T10:00:00.000Z",
    updatedAt: "2026-09-28T10:00:00.000Z",
  },
  {
    id: "pmt-2",
    builderId: "b1",
    clientId: "CLT-2026-5621",
    projectId: "greenview-14",
    invoiceId: "inv-2",
    invoiceNumber: "INV-2026-0002",
    description: "Slab Casting",
    amount: 1500000,
    currency: "INR",
    paymentMethod: "Pending",
    transactionId: "TXN-2",
    status: "Pending",
    dueDate: "2026-12-01",
    paidAt: null,
    receiptUrl: null,
    notes: "",
    recordedByRole: "system",
    gatewayProvider: "none",
    gatewayOrderId: null,
    gatewayPaymentId: null,
    gatewaySignatureVerified: false,
    isTest: false,
    auditTrail: [],
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-20T10:00:00.000Z",
  },
];

describe("Payments business rules", () => {
  it("computes effective overdue status from dueDate", () => {
    expect(effectivePaymentStatus("Pending", "2026-12-01", "2026-12-15")).toBe("Overdue");
    expect(effectivePaymentStatus("Pending", "2026-12-20", "2026-12-15")).toBe("Pending");
    expect(effectivePaymentStatus("Paid", "2026-12-01", "2026-12-15")).toBe("Paid");
  });

  it("validates payment requests, manual payments, and proof submissions", () => {
    expect(
      validatePaymentRequestInput({
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        title: "Roofing",
        amount: 500000,
        dueDate: "2026-12-25",
      }),
    ).toBeNull();

    expect(
      validatePaymentRequestInput({
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        title: "Roofing",
        amount: -100,
        dueDate: "2026-12-25",
      }),
    ).toMatch(/greater than 0/i);

    expect(
      validatePaymentRequestInput({
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        title: "Roofing",
        amount: 500000,
        dueDate: "2026-02-31",
      }),
    ).toMatch(/valid due date/i);

    expect(
      validateManualPaymentInput({
        invoiceId: "inv-2",
        amount: 1500000,
        paymentMethod: "UPI",
        paidAt: "2026-12-15",
      }),
    ).toBeNull();

    expect(
      validatePaymentProofInput({
        invoiceId: "inv-2",
        reference: "",
        proofDataUrl: "data:text/html;base64,PHNjcmlwdD4=",
      }),
    ).toMatch(/PDF, PNG, JPG, or WEBP/i);
  });

  it("generates sequential invoice numbers", () => {
    expect(generateInvoiceNumber(["INV-2026-0001", "INV-2026-0009"], 2026)).toBe("INV-2026-0010");
    expect(generateInvoiceNumber([], 2026)).toBe("INV-2026-0001");
  });

  it("computes builder summary stats, monthly analytics, and client summary", () => {
    const stats = computeBuilderPaymentStats(sampleInvoices, samplePayments, "2026-12-15");
    expect(stats.totalReceived).toBe(2000000);
    expect(stats.overdueAmount).toBe(1500000);
    expect(stats.pendingAmount).toBe(1000000);
    expect(stats.totalTransactions).toBe(2);
    expect(stats.upcomingDeadlines.map((d) => d.id)).toEqual(["inv-3"]);

    const monthly = computeMonthlyPaymentAnalytics(
      samplePayments,
      sampleInvoices,
      6,
      new Date("2026-12-15T00:00:00.000Z"),
      "2026-12-15",
    );
    expect(monthly).toHaveLength(6);
    expect(monthly.find((m) => m.month === "2026-09")?.received).toBe(2000000);
    expect(monthly.find((m) => m.month === "2026-12")?.overdue).toBe(1500000);

    const clientSummary = computeClientPaymentSummary(
      8500000,
      sampleInvoices,
      samplePayments,
      "2026-12-15",
    );
    expect(clientSummary.totalProjectCost).toBe(8500000);
    expect(clientSummary.amountPaid).toBe(2000000);
    expect(clientSummary.remainingBalance).toBe(6500000);
    expect(clientSummary.paymentProgressPercent).toBe(24);
    expect(clientSummary.outstandingCount).toBe(2);
    expect(clientSummary.overdueCount).toBe(1);
  });

  it("filters transactions by status, client, project, date, and search", () => {
    expect(
      filterTransactions(samplePayments, { status: "Overdue" }, "2026-12-15").map((p) => p.id),
    ).toEqual(["pmt-2"]);
    expect(
      filterTransactions(samplePayments, { search: "UTR-112233" }, "2026-12-15").map((p) => p.id),
    ).toEqual(["pmt-1"]);
    expect(
      filterTransactions(
        samplePayments,
        { dateFrom: "2026-10-01", dateTo: "2026-12-31" },
        "2026-12-15",
      ).map((p) => p.id),
    ).toEqual(["pmt-2"]);
  });

  it("builds UPI URI and XSS-safe HTML receipts", () => {
    const uri = buildUpiUri({
      vpa: "buildbid@icici",
      payeeName: "Vikram Rao",
      amount: 125000,
      invoiceNumber: "INV-2026-0005",
      note: "Slab stage",
    });
    expect(uri).toContain("upi://pay?");
    expect(uri).toContain("pa=buildbid%40icici");
    expect(uri).toContain("am=125000.00");

    const html = buildReceiptHtml(samplePayments[0]!, {
      builderName: "Vikram <script>alert(1)</script>",
      clientName: "Priya Nair",
      clientEmail: "priya@example.com",
      projectName: "Greenview Villa",
      invoiceTitle: "Foundation Milestone",
    });
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("UTR-112233");
  });
});
