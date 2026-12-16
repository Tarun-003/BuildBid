import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import {
  buildReceiptHtml,
  effectivePaymentStatus,
  generateInvoiceNumber,
  generateTransactionId,
  todayIsoDate,
  validateManualPaymentInput,
  validatePaymentProofInput,
  validatePaymentRequestInput,
  type CreatePaymentRequestInput,
  type GeneratePaymentLinkInput,
  type PaymentAuditEntry,
  type PaymentInvoice,
  type PaymentTransaction,
  type RecordManualPaymentInput,
  type SubmitPaymentProofInput,
  type UpdatePaymentStatusInput,
} from "./payments";
import type { AuthSessionPayload } from "./auth.server";
import {
  createRazorpayOrder,
  createStripeCheckoutSession,
  generateInvoicePaymentArtifacts,
  getPaymentGatewayConfig,
  verifyAndFetchRazorpayPayment,
  verifyRazorpayWebhookSignature,
  verifyStripeCheckoutSession,
  verifyStripeWebhookSignature,
} from "./payment-gateway.server";
import type {
  AuditLogDoc,
  BuilderDoc,
  ClientDoc,
  InvoiceDoc,
  PaymentDoc,
  ProjectDoc,
} from "./mongo.server";

export function mapInvoice(doc: InvoiceDoc, todayIso = todayIsoDate()): PaymentInvoice {
  return {
    id: doc._id,
    builderId: doc.builderId,
    clientId: doc.clientId,
    projectId: doc.projectId,
    invoiceNumber: doc.invoiceNumber,
    title: doc.title,
    notes: doc.notes,
    amount: doc.amount,
    currency: doc.currency,
    dueDate: doc.dueDate,
    status: effectivePaymentStatus(doc.status, doc.dueDate, todayIso),
    documentName: doc.documentName,
    documentMime: doc.documentMime,
    documentDataUrl: doc.documentDataUrl,
    paymentLinkId: doc.paymentLinkId,
    paymentLinkUrl: doc.paymentLinkUrl,
    qrPayload: doc.qrPayload,
    qrSvgDataUrl: doc.qrSvgDataUrl,
    qrProvider: doc.qrProvider,
    gatewayOrderId: doc.gatewayOrderId,
    clientProofName: doc.clientProofName,
    clientProofMime: doc.clientProofMime,
    clientProofDataUrl: doc.clientProofDataUrl,
    clientProofReference: doc.clientProofReference,
    clientProofSubmittedAt: doc.clientProofSubmittedAt,
    isTest: doc.isTest,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function mapPayment(doc: PaymentDoc, todayIso = todayIsoDate()): PaymentTransaction {
  return {
    id: doc._id,
    builderId: doc.builderId,
    clientId: doc.clientId,
    projectId: doc.projectId,
    invoiceId: doc.invoiceId,
    invoiceNumber: doc.invoiceNumber,
    description: doc.description,
    amount: doc.amount,
    currency: doc.currency,
    paymentMethod: doc.paymentMethod,
    transactionId: doc.transactionId,
    status: effectivePaymentStatus(doc.status, doc.dueDate, todayIso),
    dueDate: doc.dueDate,
    paidAt: doc.paidAt,
    receiptUrl: doc.receiptUrl,
    notes: doc.notes,
    recordedByRole: doc.recordedByRole,
    gatewayProvider: doc.gatewayProvider,
    gatewayOrderId: doc.gatewayOrderId,
    gatewayPaymentId: doc.gatewayPaymentId,
    gatewaySignatureVerified: doc.gatewaySignatureVerified,
    isTest: doc.isTest,
    auditTrail: doc.auditTrail,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function writePaymentAudit(
  db: Db,
  builderId: string,
  actorUserId: string | null,
  actorClientId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, string | number | boolean> = {},
): Promise<void> {
  await db.collection<AuditLogDoc>("audit_logs").insertOne({
    _id: randomUUID(),
    builderId,
    actorUserId,
    actorClientId,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
}

async function requireBuilderDoc(db: Db, userId: string): Promise<BuilderDoc> {
  const builder = await db.collection<BuilderDoc>("builders").findOne({ userId });
  if (!builder) throw new Error("Builder access required.");
  return builder;
}

async function requireActivatedClientDoc(db: Db, userId: string): Promise<ClientDoc> {
  const client = await db.collection<ClientDoc>("clients").findOne({ userId, isActivated: true });
  if (!client) throw new Error("Client account not found.");
  return client;
}

export async function createPaymentRequest(
  db: Db,
  userId: string,
  input: CreatePaymentRequestInput,
): Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }> {
  const builder = await requireBuilderDoc(db, userId);
  const validationError = validatePaymentRequestInput(input);
  if (validationError) throw new Error(validationError);

  const clientId = input.clientId.trim();
  const projectId = input.projectId.trim();

  const [client, project, existingInvoices] = await Promise.all([
    db.collection<ClientDoc>("clients").findOne({ builderId: builder._id, clientId }),
    db.collection<ProjectDoc>("projects").findOne({ builderId: builder._id, slug: projectId }),
    db
      .collection<InvoiceDoc>("invoices")
      .find({ builderId: builder._id }, { projection: { invoiceNumber: 1 } })
      .toArray(),
  ]);

  if (!client) throw new Error("Selected client was not found in your workspace.");
  if (!project) throw new Error("Selected project was not found in your workspace.");
  if (project.clientId && project.clientId !== client.clientId) {
    throw new Error("Selected project belongs to a different client.");
  }

  const nowIso = new Date().toISOString();
  const invoiceNumber = generateInvoiceNumber(
    existingInvoices.map((i) => i.invoiceNumber),
    new Date().getUTCFullYear(),
  );
  const invoiceId = randomUUID();
  const paymentId = randomUUID();
  const roundedAmount = Math.round(input.amount);
  const gatewayCfg = getPaymentGatewayConfig();
  const isTest = gatewayCfg.mode === "test";

  const invoiceDoc: InvoiceDoc = {
    _id: invoiceId,
    builderId: builder._id,
    clientId: client.clientId,
    projectId: project.slug,
    invoiceNumber,
    title: input.title.trim(),
    notes: (input.notes ?? "").trim(),
    amount: roundedAmount,
    currency: "INR",
    dueDate: input.dueDate,
    status: "Pending",
    documentName: input.documentName?.trim() || null,
    documentMime: input.documentMime?.trim() || null,
    documentDataUrl: input.documentDataUrl || null,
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
    isTest,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const initialAudit: PaymentAuditEntry = {
    id: randomUUID(),
    action: "invoice.created",
    actorRole: "builder",
    actorLabel: builder.name,
    note: `Payment request ${invoiceNumber} created for ₹${roundedAmount.toLocaleString("en-IN")}`,
    at: nowIso,
  };

  const paymentDoc: PaymentDoc = {
    _id: paymentId,
    builderId: builder._id,
    clientId: client.clientId,
    projectId: project.slug,
    invoiceId,
    invoiceNumber,
    description: invoiceDoc.title,
    amount: roundedAmount,
    currency: "INR",
    paymentMethod: "Pending",
    transactionId: generateTransactionId("TXN"),
    status: "Pending",
    dueDate: input.dueDate,
    paidAt: null,
    receiptUrl: null,
    notes: invoiceDoc.notes,
    recordedByRole: "system",
    gatewayProvider: "none",
    gatewayOrderId: null,
    gatewayPaymentId: null,
    gatewaySignatureVerified: false,
    isTest,
    auditTrail: [initialAudit],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await Promise.all([
    db.collection<InvoiceDoc>("invoices").insertOne(invoiceDoc),
    db.collection<PaymentDoc>("payments").insertOne(paymentDoc),
    writePaymentAudit(db, builder._id, userId, null, "invoice.created", "invoice", invoiceId, {
      invoiceNumber,
      clientId: client.clientId,
      projectId: project.slug,
      amount: roundedAmount,
    }),
  ]);

  return { invoice: mapInvoice(invoiceDoc), payment: mapPayment(paymentDoc) };
}

export async function recordManualPayment(
  db: Db,
  userId: string,
  input: RecordManualPaymentInput,
): Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }> {
  const builder = await requireBuilderDoc(db, userId);
  const validationError = validateManualPaymentInput(input);
  if (validationError) throw new Error(validationError);

  const invoice = await db.collection<InvoiceDoc>("invoices").findOne({
    _id: input.invoiceId,
    builderId: builder._id,
  });
  if (!invoice) throw new Error("Invoice not found.");
  if (invoice.status === "Paid") throw new Error("This invoice is already marked Paid.");
  if (invoice.status === "Cancelled" || invoice.status === "Refunded") {
    throw new Error(`Cannot record payment for a ${invoice.status.toLowerCase()} invoice.`);
  }
  if (Math.round(input.amount) !== Math.round(invoice.amount)) {
    throw new Error(
      `Manual settlement amount must match the invoice amount of ₹${invoice.amount.toLocaleString("en-IN")}.`,
    );
  }

  const nowIso = new Date().toISOString();
  const paidAtIso = input.paidAt.includes("T") ? input.paidAt : `${input.paidAt}T12:00:00.000Z`;
  const transactionId = input.transactionId?.trim() || generateTransactionId("MNL");

  const existingDuplicate = await db.collection<PaymentDoc>("payments").findOne({
    transactionId,
    invoiceId: { $ne: invoice._id },
  });
  if (existingDuplicate) {
    throw new Error("A transaction with this Transaction / UTR ID already exists.");
  }

  const existingPendingPayment = await db.collection<PaymentDoc>("payments").findOne(
    {
      builderId: builder._id,
      invoiceId: invoice._id,
      status: { $in: ["Pending", "Processing", "Overdue"] },
    },
    { sort: { createdAt: -1 } },
  );

  const auditEntry: PaymentAuditEntry = {
    id: randomUUID(),
    action: "payment.recorded_manual",
    actorRole: "builder",
    actorLabel: builder.name,
    note: `Recorded ${input.paymentMethod} payment (${transactionId})${input.notes?.trim() ? ` — ${input.notes.trim()}` : ""}`,
    at: nowIso,
  };

  let finalPayment: PaymentDoc;
  if (existingPendingPayment) {
    const receiptUrl = `/api/payments/receipt?id=${existingPendingPayment._id}`;
    await db.collection<PaymentDoc>("payments").updateOne(
      { _id: existingPendingPayment._id },
      {
        $set: {
          paymentMethod: input.paymentMethod,
          transactionId,
          status: "Paid",
          paidAt: paidAtIso,
          receiptUrl,
          notes: input.notes?.trim() || existingPendingPayment.notes,
          recordedByRole: "builder",
          gatewayProvider: "manual",
          gatewaySignatureVerified: false,
          updatedAt: nowIso,
        },
        $push: { auditTrail: auditEntry },
      },
    );
    finalPayment = (await db
      .collection<PaymentDoc>("payments")
      .findOne({ _id: existingPendingPayment._id }))!;
  } else {
    const newId = randomUUID();
    finalPayment = {
      _id: newId,
      builderId: builder._id,
      clientId: invoice.clientId,
      projectId: invoice.projectId,
      invoiceId: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      description: invoice.title,
      amount: invoice.amount,
      currency: "INR",
      paymentMethod: input.paymentMethod,
      transactionId,
      status: "Paid",
      dueDate: invoice.dueDate,
      paidAt: paidAtIso,
      receiptUrl: `/api/payments/receipt?id=${newId}`,
      notes: input.notes?.trim() || "",
      recordedByRole: "builder",
      gatewayProvider: "manual",
      gatewayOrderId: null,
      gatewayPaymentId: null,
      gatewaySignatureVerified: false,
      isTest: invoice.isTest,
      auditTrail: [auditEntry],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await db.collection<PaymentDoc>("payments").insertOne(finalPayment);
  }

  await db
    .collection<InvoiceDoc>("invoices")
    .updateOne({ _id: invoice._id }, { $set: { status: "Paid", updatedAt: nowIso } });

  await writePaymentAudit(
    db,
    builder._id,
    userId,
    null,
    "payment.recorded_manual",
    "payment",
    finalPayment._id,
    {
      invoiceId: invoice._id,
      transactionId,
      method: input.paymentMethod,
      amount: invoice.amount,
    },
  );

  const updatedInvoice = (await db
    .collection<InvoiceDoc>("invoices")
    .findOne({ _id: invoice._id }))!;
  return { invoice: mapInvoice(updatedInvoice), payment: mapPayment(finalPayment) };
}

export async function updatePaymentTransactionStatus(
  db: Db,
  userId: string,
  input: UpdatePaymentStatusInput,
): Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }> {
  const builder = await requireBuilderDoc(db, userId);
  const payment = await db.collection<PaymentDoc>("payments").findOne({
    _id: input.paymentId,
    builderId: builder._id,
  });
  if (!payment) throw new Error("Transaction not found.");

  const invoice = await db.collection<InvoiceDoc>("invoices").findOne({
    _id: payment.invoiceId,
    builderId: builder._id,
  });
  if (!invoice) throw new Error("Associated invoice not found.");

  if (input.status === "Refunded" && payment.status !== "Paid") {
    throw new Error("Only paid transactions can be marked as Refunded.");
  }
  if (
    (input.status === "Cancelled" || input.status === "Failed") &&
    (payment.status === "Paid" || payment.status === "Refunded")
  ) {
    throw new Error(
      `Cannot mark a ${payment.status.toLowerCase()} transaction as ${input.status}.`,
    );
  }

  const nowIso = new Date().toISOString();
  const auditEntry: PaymentAuditEntry = {
    id: randomUUID(),
    action: `payment.${input.status.toLowerCase()}`,
    actorRole: "builder",
    actorLabel: builder.name,
    note: input.reason?.trim() || `Status updated to ${input.status}`,
    at: nowIso,
  };

  await db.collection<PaymentDoc>("payments").updateOne(
    { _id: payment._id },
    {
      $set: { status: input.status, updatedAt: nowIso },
      $push: { auditTrail: auditEntry },
    },
  );

  const nextInvoiceStatus = input.status === "Failed" ? "Pending" : input.status;
  await db
    .collection<InvoiceDoc>("invoices")
    .updateOne({ _id: invoice._id }, { $set: { status: nextInvoiceStatus, updatedAt: nowIso } });

  await writePaymentAudit(
    db,
    builder._id,
    userId,
    null,
    `payment.${input.status.toLowerCase()}`,
    "payment",
    payment._id,
    { invoiceId: invoice._id, status: input.status },
  );

  const [updatedInvoice, updatedPayment] = await Promise.all([
    db.collection<InvoiceDoc>("invoices").findOne({ _id: invoice._id }),
    db.collection<PaymentDoc>("payments").findOne({ _id: payment._id }),
  ]);

  return { invoice: mapInvoice(updatedInvoice!), payment: mapPayment(updatedPayment!) };
}

export async function generateInvoiceLinkOrQr(
  db: Db,
  userId: string,
  input: GeneratePaymentLinkInput,
  portalOrigin?: string,
): Promise<PaymentInvoice> {
  const builder = await requireBuilderDoc(db, userId);
  const invoice = await db.collection<InvoiceDoc>("invoices").findOne({
    _id: input.invoiceId,
    builderId: builder._id,
  });
  if (!invoice) throw new Error("Invoice not found.");
  if (
    invoice.status === "Paid" ||
    invoice.status === "Cancelled" ||
    invoice.status === "Refunded"
  ) {
    throw new Error(
      `Cannot generate payment link or QR for a ${invoice.status.toLowerCase()} invoice.`,
    );
  }

  const client = await db.collection<ClientDoc>("clients").findOne({
    builderId: builder._id,
    clientId: invoice.clientId,
  });
  if (!client) throw new Error("Client not found.");

  const artifacts = await generateInvoicePaymentArtifacts({
    invoiceId: invoice._id,
    invoiceNumber: invoice.invoiceNumber,
    title: invoice.title,
    amountInr: invoice.amount,
    builderName: builder.name,
    clientName: client.name,
    clientEmail: client.email,
    clientPhone: client.phone,
    kind: input.kind,
    ...(portalOrigin ? { portalOrigin } : {}),
  });

  const nowIso = new Date().toISOString();
  await db.collection<InvoiceDoc>("invoices").updateOne(
    { _id: invoice._id },
    {
      $set: {
        ...(artifacts.paymentLinkId ? { paymentLinkId: artifacts.paymentLinkId } : {}),
        ...(artifacts.paymentLinkUrl ? { paymentLinkUrl: artifacts.paymentLinkUrl } : {}),
        ...(artifacts.qrPayload ? { qrPayload: artifacts.qrPayload } : {}),
        ...(artifacts.qrSvgDataUrl ? { qrSvgDataUrl: artifacts.qrSvgDataUrl } : {}),
        qrProvider: artifacts.qrProvider,
        updatedAt: nowIso,
      },
    },
  );

  await writePaymentAudit(
    db,
    builder._id,
    userId,
    null,
    "invoice.payment_link_generated",
    "invoice",
    invoice._id,
    {
      kind: input.kind,
      provider: artifacts.qrProvider,
    },
  );

  const updated = await db.collection<InvoiceDoc>("invoices").findOne({ _id: invoice._id });
  return mapInvoice(updated!);
}

export async function submitClientPaymentProof(
  db: Db,
  userId: string,
  input: SubmitPaymentProofInput,
): Promise<PaymentInvoice> {
  const client = await requireActivatedClientDoc(db, userId);
  const validationError = validatePaymentProofInput(input);
  if (validationError) throw new Error(validationError);

  const invoice = await db.collection<InvoiceDoc>("invoices").findOne({
    _id: input.invoiceId,
    builderId: client.builderId,
    clientId: client.clientId,
  });
  if (!invoice) throw new Error("Invoice not found.");
  if (
    invoice.status === "Paid" ||
    invoice.status === "Cancelled" ||
    invoice.status === "Refunded"
  ) {
    throw new Error(`This invoice is already ${invoice.status.toLowerCase()}.`);
  }

  const nowIso = new Date().toISOString();
  // IMPORTANT: Never mark an invoice or payment as Paid when a client uploads a screenshot or reference.
  await db.collection<InvoiceDoc>("invoices").updateOne(
    { _id: invoice._id },
    {
      $set: {
        clientProofReference: input.reference.trim() || null,
        clientProofName: input.proofName?.trim() || null,
        clientProofMime: input.proofMime?.trim() || null,
        clientProofDataUrl: input.proofDataUrl || null,
        clientProofSubmittedAt: nowIso,
        updatedAt: nowIso,
      },
    },
  );

  const auditEntry: PaymentAuditEntry = {
    id: randomUUID(),
    action: "client.proof_submitted",
    actorRole: "client",
    actorLabel: client.name,
    note: `Client submitted payment reference "${input.reference.trim()}" for builder verification (not marked Paid).`,
    at: nowIso,
  };

  await db
    .collection<PaymentDoc>("payments")
    .updateMany(
      { invoiceId: invoice._id, status: { $in: ["Pending", "Processing", "Overdue"] } },
      { $set: { updatedAt: nowIso }, $push: { auditTrail: auditEntry } },
    );

  await writePaymentAudit(
    db,
    client.builderId,
    userId,
    client._id,
    "client.proof_submitted",
    "invoice",
    invoice._id,
    { reference: input.reference.trim() },
  );

  const updated = await db.collection<InvoiceDoc>("invoices").findOne({ _id: invoice._id });
  return mapInvoice(updated!);
}

export async function initiateGatewayCheckout(
  db: Db,
  userId: string,
  invoiceId: string,
  portalOrigin?: string,
) {
  const client = await requireActivatedClientDoc(db, userId);
  const invoice = await db.collection<InvoiceDoc>("invoices").findOne({
    _id: invoiceId,
    builderId: client.builderId,
    clientId: client.clientId,
  });
  if (!invoice) throw new Error("Invoice not found.");
  if (
    invoice.status === "Paid" ||
    invoice.status === "Cancelled" ||
    invoice.status === "Refunded"
  ) {
    throw new Error(`Invoice is already ${invoice.status.toLowerCase()}.`);
  }

  const cfg = getPaymentGatewayConfig();
  if (!cfg.configured) {
    throw new Error(
      "Online payment gateway is not configured. Please pay via the builder's requested method or submit your transfer reference.",
    );
  }

  const nowIso = new Date().toISOString();

  if (cfg.provider === "razorpay") {
    const order = await createRazorpayOrder({
      amountInr: invoice.amount,
      invoiceNumber: invoice.invoiceNumber,
      invoiceId: invoice._id,
      builderId: invoice.builderId,
      clientId: client.clientId,
      projectId: invoice.projectId,
    });

    await upsertProcessingPaymentForGateway(db, invoice, client, {
      gatewayProvider: "razorpay",
      gatewayOrderId: order.orderId,
      paymentMethod: "Gateway",
      isTest: cfg.mode === "test",
      nowIso,
    });

    return {
      provider: "razorpay" as const,
      orderId: order.orderId,
      amountPaise: order.amountPaise,
      currency: order.currency,
      keyId: cfg.publicKey,
      invoiceId: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      description: invoice.title,
      prefill: { name: client.name, email: client.email, contact: client.phone },
    };
  }

  const origin = portalOrigin?.replace(/\/$/, "") || "http://localhost:8080";
  const session = await createStripeCheckoutSession({
    amountInr: invoice.amount,
    invoiceNumber: invoice.invoiceNumber,
    invoiceId: invoice._id,
    title: invoice.title,
    clientEmail: client.email,
    successUrl: `${origin}/client/payments?stripe_session={CHECKOUT_SESSION_ID}&invoice=${encodeURIComponent(invoice._id)}`,
    cancelUrl: `${origin}/client/payments?invoice=${encodeURIComponent(invoice._id)}`,
  });

  await upsertProcessingPaymentForGateway(db, invoice, client, {
    gatewayProvider: "stripe",
    gatewayOrderId: session.sessionId,
    paymentMethod: "Card",
    isTest: cfg.mode === "test",
    nowIso,
  });

  return {
    provider: "stripe" as const,
    sessionId: session.sessionId,
    checkoutUrl: session.url,
    invoiceId: invoice._id,
  };
}

async function upsertProcessingPaymentForGateway(
  db: Db,
  invoice: InvoiceDoc,
  client: ClientDoc,
  meta: {
    gatewayProvider: "razorpay" | "stripe";
    gatewayOrderId: string;
    paymentMethod: "Gateway" | "Card";
    isTest: boolean;
    nowIso: string;
  },
) {
  const existing = await db.collection<PaymentDoc>("payments").findOne({
    invoiceId: invoice._id,
    status: { $in: ["Pending", "Processing", "Overdue"] },
  });

  const auditEntry: PaymentAuditEntry = {
    id: randomUUID(),
    action: "gateway.checkout_initiated",
    actorRole: "client",
    actorLabel: client.name,
    note: `Initiated ${meta.gatewayProvider} order ${meta.gatewayOrderId}`,
    at: meta.nowIso,
  };

  if (existing) {
    await db.collection<PaymentDoc>("payments").updateOne(
      { _id: existing._id },
      {
        $set: {
          status: "Processing",
          paymentMethod: meta.paymentMethod,
          gatewayProvider: meta.gatewayProvider,
          gatewayOrderId: meta.gatewayOrderId,
          isTest: meta.isTest,
          updatedAt: meta.nowIso,
        },
        $push: { auditTrail: auditEntry },
      },
    );
  } else {
    await db.collection<PaymentDoc>("payments").insertOne({
      _id: randomUUID(),
      builderId: invoice.builderId,
      clientId: invoice.clientId,
      projectId: invoice.projectId,
      invoiceId: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      description: invoice.title,
      amount: invoice.amount,
      currency: "INR",
      paymentMethod: meta.paymentMethod,
      transactionId: generateTransactionId("GW"),
      status: "Processing",
      dueDate: invoice.dueDate,
      paidAt: null,
      receiptUrl: null,
      notes: invoice.notes,
      recordedByRole: "system",
      gatewayProvider: meta.gatewayProvider,
      gatewayOrderId: meta.gatewayOrderId,
      gatewayPaymentId: null,
      gatewaySignatureVerified: false,
      isTest: meta.isTest,
      auditTrail: [auditEntry],
      createdAt: meta.nowIso,
      updatedAt: meta.nowIso,
    });
  }

  await db.collection<InvoiceDoc>("invoices").updateOne(
    { _id: invoice._id },
    {
      $set: {
        status: "Processing",
        gatewayOrderId: meta.gatewayOrderId,
        updatedAt: meta.nowIso,
      },
    },
  );
}

export async function verifyClientGatewayPayment(
  db: Db,
  userId: string,
  input: {
    invoiceId: string;
    provider: "razorpay" | "stripe";
    orderId?: string;
    paymentId?: string;
    signature?: string;
    stripeSessionId?: string;
  },
): Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }> {
  const client = await requireActivatedClientDoc(db, userId);
  const invoice = await db.collection<InvoiceDoc>("invoices").findOne({
    _id: input.invoiceId,
    builderId: client.builderId,
    clientId: client.clientId,
  });
  if (!invoice) throw new Error("Invoice not found.");

  if (invoice.status === "Paid") {
    const paidPmt = await db
      .collection<PaymentDoc>("payments")
      .findOne({ invoiceId: invoice._id, status: "Paid" });
    if (paidPmt) return { invoice: mapInvoice(invoice), payment: mapPayment(paidPmt) };
  }

  if (input.provider === "razorpay") {
    const result = await verifyAndFetchRazorpayPayment({
      orderId: input.orderId ?? invoice.gatewayOrderId ?? "",
      paymentId: input.paymentId ?? "",
      signature: input.signature ?? "",
      expectedAmountInr: invoice.amount,
    });
    if (!result.verified) {
      throw new Error(result.reason || "Payment signature verification failed.");
    }
    return settleVerifiedGatewayPayment(db, invoice, {
      provider: "razorpay",
      gatewayOrderId: input.orderId ?? invoice.gatewayOrderId ?? "",
      gatewayPaymentId: input.paymentId ?? "",
      method: result.method as PaymentDoc["paymentMethod"],
      paidAt: result.capturedAt ?? new Date().toISOString(),
      recordedByRole: "gateway_verify",
      actorLabel: "Razorpay Server Verify",
    });
  }

  const sessionId = input.stripeSessionId ?? invoice.gatewayOrderId ?? "";
  const stripeRes = await verifyStripeCheckoutSession(sessionId, invoice.amount);
  if (!stripeRes.verified) {
    throw new Error(stripeRes.reason || "Stripe checkout session verification failed.");
  }

  return settleVerifiedGatewayPayment(db, invoice, {
    provider: "stripe",
    gatewayOrderId: sessionId,
    gatewayPaymentId: stripeRes.paymentIntentId ?? sessionId,
    method: "Card",
    paidAt: new Date().toISOString(),
    recordedByRole: "gateway_verify",
    actorLabel: "Stripe Server Verify",
  });
}

async function settleVerifiedGatewayPayment(
  db: Db,
  invoice: InvoiceDoc,
  details: {
    provider: "razorpay" | "stripe";
    gatewayOrderId: string;
    gatewayPaymentId: string;
    method: PaymentDoc["paymentMethod"];
    paidAt: string;
    recordedByRole: "gateway_verify" | "gateway_webhook";
    actorLabel: string;
  },
): Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }> {
  const nowIso = new Date().toISOString();
  const cfg = getPaymentGatewayConfig();
  const existing = await db.collection<PaymentDoc>("payments").findOne({
    $or: [
      { gatewayPaymentId: details.gatewayPaymentId },
      { invoiceId: invoice._id, status: { $in: ["Pending", "Processing", "Overdue"] } },
    ],
  });

  if (existing && existing.status === "Paid") {
    const freshInv = (await db.collection<InvoiceDoc>("invoices").findOne({ _id: invoice._id }))!;
    return { invoice: mapInvoice(freshInv), payment: mapPayment(existing) };
  }

  const auditEntry: PaymentAuditEntry = {
    id: randomUUID(),
    action: `payment.${details.recordedByRole}`,
    actorRole: details.recordedByRole === "gateway_webhook" ? "webhook" : "system",
    actorLabel: details.actorLabel,
    note: `Verified ${details.provider} payment ${details.gatewayPaymentId}`,
    at: nowIso,
  };

  let paymentDoc: PaymentDoc;
  if (existing) {
    const receiptUrl = `/api/payments/receipt?id=${existing._id}`;
    await db.collection<PaymentDoc>("payments").updateOne(
      { _id: existing._id },
      {
        $set: {
          status: "Paid",
          paymentMethod: details.method,
          transactionId: details.gatewayPaymentId || existing.transactionId,
          paidAt: details.paidAt,
          receiptUrl,
          recordedByRole: details.recordedByRole,
          gatewayProvider: details.provider,
          gatewayOrderId: details.gatewayOrderId,
          gatewayPaymentId: details.gatewayPaymentId,
          gatewaySignatureVerified: true,
          isTest: cfg.mode === "test",
          updatedAt: nowIso,
        },
        $push: { auditTrail: auditEntry },
      },
    );
    paymentDoc = (await db.collection<PaymentDoc>("payments").findOne({ _id: existing._id }))!;
  } else {
    const newId = randomUUID();
    paymentDoc = {
      _id: newId,
      builderId: invoice.builderId,
      clientId: invoice.clientId,
      projectId: invoice.projectId,
      invoiceId: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      description: invoice.title,
      amount: invoice.amount,
      currency: "INR",
      paymentMethod: details.method,
      transactionId: details.gatewayPaymentId || generateTransactionId("GW"),
      status: "Paid",
      dueDate: invoice.dueDate,
      paidAt: details.paidAt,
      receiptUrl: `/api/payments/receipt?id=${newId}`,
      notes: invoice.notes,
      recordedByRole: details.recordedByRole,
      gatewayProvider: details.provider,
      gatewayOrderId: details.gatewayOrderId,
      gatewayPaymentId: details.gatewayPaymentId,
      gatewaySignatureVerified: true,
      isTest: cfg.mode === "test",
      auditTrail: [auditEntry],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await db.collection<PaymentDoc>("payments").insertOne(paymentDoc);
  }

  await db
    .collection<InvoiceDoc>("invoices")
    .updateOne({ _id: invoice._id }, { $set: { status: "Paid", updatedAt: nowIso } });

  await writePaymentAudit(
    db,
    invoice.builderId,
    null,
    invoice.clientId,
    "payment.gateway_verified",
    "payment",
    paymentDoc._id,
    {
      provider: details.provider,
      gatewayPaymentId: details.gatewayPaymentId,
      amount: invoice.amount,
    },
  );

  const updatedInv = (await db.collection<InvoiceDoc>("invoices").findOne({ _id: invoice._id }))!;
  return { invoice: mapInvoice(updatedInv), payment: mapPayment(paymentDoc) };
}

export async function processSignedPaymentWebhook(
  db: Db,
  provider: "razorpay" | "stripe",
  rawBody: string,
  signatureHeader: string | null,
): Promise<{ status: number; body: Record<string, unknown> }> {
  if (provider === "razorpay") {
    if (!verifyRazorpayWebhookSignature(rawBody, signatureHeader)) {
      return { status: 401, body: { error: "Invalid Razorpay webhook signature" } };
    }
    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id: string;
            order_id?: string;
            amount: number;
            currency: string;
            method?: string;
            notes?: Record<string, string>;
          };
        };
        payment_link?: { entity?: { id: string; notes?: Record<string, string> } };
      };
    };

    const event = payload.event ?? "";
    const pmtEntity = payload.payload?.payment?.entity;
    const linkEntity = payload.payload?.payment_link?.entity;
    const invoiceId = pmtEntity?.notes?.["invoiceId"] || linkEntity?.notes?.["invoiceId"];
    const orderId = pmtEntity?.order_id;
    const paymentLinkId = linkEntity?.id;

    const invoice = await db
      .collection<InvoiceDoc>("invoices")
      .findOne(
        invoiceId
          ? { _id: invoiceId }
          : orderId
            ? { gatewayOrderId: orderId }
            : paymentLinkId
              ? { paymentLinkId }
              : { _id: "__none__" },
      );

    if (!invoice) {
      return { status: 200, body: { ok: true, ignored: "No matching invoice" } };
    }

    if (
      event === "payment.captured" ||
      event === "payment_link.paid" ||
      event === "qr_code.credited"
    ) {
      if (
        pmtEntity &&
        (pmtEntity.currency !== "INR" || pmtEntity.amount !== Math.round(invoice.amount * 100))
      ) {
        return { status: 400, body: { error: "Webhook amount mismatch" } };
      }
      await settleVerifiedGatewayPayment(db, invoice, {
        provider: "razorpay",
        gatewayOrderId: orderId ?? invoice.gatewayOrderId ?? "",
        gatewayPaymentId: pmtEntity?.id ?? `rzp_${Date.now()}`,
        method: (pmtEntity?.method === "upi" ? "UPI" : "Gateway") as PaymentDoc["paymentMethod"],
        paidAt: new Date().toISOString(),
        recordedByRole: "gateway_webhook",
        actorLabel: `Razorpay Webhook (${event})`,
      });
      return { status: 200, body: { ok: true, event } };
    }

    if (event === "payment.failed") {
      const nowIso = new Date().toISOString();
      await db.collection<PaymentDoc>("payments").updateMany(
        { invoiceId: invoice._id, status: { $in: ["Pending", "Processing"] } },
        {
          $set: { status: "Failed", updatedAt: nowIso },
          $push: {
            auditTrail: {
              id: randomUUID(),
              action: "webhook.payment_failed",
              actorRole: "webhook",
              actorLabel: "Razorpay Webhook",
              note: `Gateway reported payment failure (${pmtEntity?.id ?? "unknown"})`,
              at: nowIso,
            },
          },
        },
      );
      await db
        .collection<InvoiceDoc>("invoices")
        .updateOne({ _id: invoice._id }, { $set: { status: "Pending", updatedAt: nowIso } });
      return { status: 200, body: { ok: true, event } };
    }

    return { status: 200, body: { ok: true, ignored: event } };
  }

  // Stripe webhook
  if (!verifyStripeWebhookSignature(rawBody, signatureHeader)) {
    return { status: 401, body: { error: "Invalid Stripe webhook signature" } };
  }
  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      object?: {
        id?: string;
        amount_total?: number;
        currency?: string;
        payment_intent?: string;
        metadata?: Record<string, string>;
      };
    };
  };
  const obj = event.data?.object;
  const invoiceId = obj?.metadata?.["invoiceId"];
  const sessionId = obj?.id;

  const invoice = await db
    .collection<InvoiceDoc>("invoices")
    .findOne(
      invoiceId
        ? { _id: invoiceId }
        : sessionId
          ? { gatewayOrderId: sessionId }
          : { _id: "__none__" },
    );
  if (!invoice) return { status: 200, body: { ok: true, ignored: "No matching invoice" } };

  if (event.type === "checkout.session.completed") {
    if (
      obj?.amount_total !== undefined &&
      ((obj.currency ?? "").toLowerCase() !== "inr" ||
        obj.amount_total !== Math.round(invoice.amount * 100))
    ) {
      return { status: 400, body: { error: "Stripe webhook amount mismatch" } };
    }
    await settleVerifiedGatewayPayment(db, invoice, {
      provider: "stripe",
      gatewayOrderId: sessionId ?? invoice.gatewayOrderId ?? "",
      gatewayPaymentId: obj?.payment_intent ?? sessionId ?? `stripe_${Date.now()}`,
      method: "Card",
      paidAt: new Date().toISOString(),
      recordedByRole: "gateway_webhook",
      actorLabel: "Stripe Webhook (checkout.session.completed)",
    });
    return { status: 200, body: { ok: true, event: event.type } };
  }

  return { status: 200, body: { ok: true, ignored: event.type } };
}

export async function renderAuthorizedReceiptResponse(
  db: Db,
  session: AuthSessionPayload | null,
  paymentId: string,
  download = true,
): Promise<Response> {
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }
  const payment = await db.collection<PaymentDoc>("payments").findOne({ _id: paymentId });
  if (!payment) {
    return new Response("Receipt not found", { status: 404 });
  }

  let authorized = false;
  if (session.role === "builder") {
    const builder = await db.collection<BuilderDoc>("builders").findOne({ userId: session.userId });
    authorized = Boolean(builder && builder._id === payment.builderId);
  } else if (session.role === "client") {
    const client = await db
      .collection<ClientDoc>("clients")
      .findOne({ userId: session.userId, isActivated: true });
    authorized = Boolean(
      client && client.builderId === payment.builderId && client.clientId === payment.clientId,
    );
  }

  if (!authorized) {
    return new Response("Forbidden", { status: 403 });
  }

  const [builder, client, project, invoice] = await Promise.all([
    db.collection<BuilderDoc>("builders").findOne({ _id: payment.builderId }),
    db
      .collection<ClientDoc>("clients")
      .findOne({ builderId: payment.builderId, clientId: payment.clientId }),
    db
      .collection<ProjectDoc>("projects")
      .findOne({ builderId: payment.builderId, slug: payment.projectId }),
    db.collection<InvoiceDoc>("invoices").findOne({ _id: payment.invoiceId }),
  ]);

  const html = buildReceiptHtml(mapPayment(payment), {
    builderName: builder?.name ?? "BuildBid Builder",
    clientName: client?.name ?? payment.clientId,
    clientEmail: client?.email ?? "",
    projectName: project?.name ?? payment.projectId,
    invoiceTitle: invoice?.title ?? payment.description,
  });

  const safeTxn = payment.transactionId.replace(/[^A-Za-z0-9_-]/g, "_");
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
      ...(download
        ? { "content-disposition": `attachment; filename="BuildBid-Receipt-${safeTxn}.html"` }
        : {}),
    },
  });
}
