import { createHmac, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import { buildUpiUri, type PaymentGatewayConfig } from "./payments";

export function getPaymentGatewayConfig(): PaymentGatewayConfig {
  const rzpKeyId = process.env["RAZORPAY_KEY_ID"]?.trim();
  const rzpKeySecret = process.env["RAZORPAY_KEY_SECRET"]?.trim();
  if (rzpKeyId && rzpKeySecret) {
    return {
      configured: true,
      provider: "razorpay",
      mode: rzpKeyId.startsWith("rzp_live_") ? "live" : "test",
      publicKey: rzpKeyId,
      upiQrSupported: true,
    };
  }

  const stripeSecret = process.env["STRIPE_SECRET_KEY"]?.trim();
  if (stripeSecret) {
    return {
      configured: true,
      provider: "stripe",
      mode: stripeSecret.startsWith("sk_live_") ? "live" : "test",
      publicKey: process.env["STRIPE_PUBLISHABLE_KEY"]?.trim() || null,
      upiQrSupported: Boolean(process.env["BUILDBID_UPI_VPA"]?.trim()),
    };
  }

  return {
    configured: false,
    provider: "none",
    mode: "manual",
    publicKey: null,
    upiQrSupported: Boolean(process.env["BUILDBID_UPI_VPA"]?.trim()),
  };
}

export async function renderQrSvgDataUrl(payload: string): Promise<string> {
  const svg = await QRCode.toString(payload, {
    type: "svg",
    margin: 2,
    width: 240,
    errorCorrectionLevel: "M",
    color: {
      dark: "#202124",
      light: "#FFFFFF",
    },
  });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function razorpayAuthHeader(): string {
  const id = process.env["RAZORPAY_KEY_ID"]?.trim() || "";
  const secret = process.env["RAZORPAY_KEY_SECRET"]?.trim() || "";
  return `Basic ${Buffer.from(`${id}:${secret}`, "utf8").toString("base64")}`;
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  invoiceNumber: string;
  invoiceId: string;
  builderId: string;
  clientId: string;
  projectId: string;
}): Promise<{ orderId: string; amountPaise: number; currency: "INR" }> {
  const amountPaise = Math.round(params.amountInr * 100);
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: razorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: params.invoiceNumber.slice(0, 40),
      notes: {
        invoiceId: params.invoiceId,
        builderId: params.builderId,
        clientId: params.clientId,
        projectId: params.projectId,
      },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Payment gateway order creation failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as { id: string; amount: number; currency: "INR" };
  return { orderId: json.id, amountPaise: json.amount, currency: json.currency };
}

export async function createRazorpayPaymentLink(params: {
  amountInr: number;
  invoiceNumber: string;
  invoiceId: string;
  title: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
}): Promise<{ linkId: string; shortUrl: string }> {
  const res = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      Authorization: razorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(params.amountInr * 100),
      currency: "INR",
      description: `${params.invoiceNumber} — ${params.title}`.slice(0, 200),
      reference_id: params.invoiceNumber,
      customer: {
        name: params.clientName,
        email: params.clientEmail,
        contact: params.clientPhone,
      },
      notify: { sms: false, email: false },
      notes: { invoiceId: params.invoiceId, invoiceNumber: params.invoiceNumber },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Payment link creation failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as { id: string; short_url: string };
  return { linkId: json.id, shortUrl: json.short_url };
}

export async function createRazorpayQrCode(params: {
  amountInr: number;
  invoiceNumber: string;
  invoiceId: string;
  title: string;
}): Promise<{ qrId: string; qrPayload: string; imageUrl: string | null }> {
  const res = await fetch("https://api.razorpay.com/v1/payments/qr_codes", {
    method: "POST",
    headers: {
      Authorization: razorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      type: "upi_qr",
      name: params.title.slice(0, 40),
      usage: "single_use",
      fixed_amount: true,
      payment_amount: Math.round(params.amountInr * 100),
      description: params.invoiceNumber,
      notes: { invoiceId: params.invoiceId, invoiceNumber: params.invoiceNumber },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Payment QR creation failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as {
    id: string;
    image_url?: string;
    image_content?: string;
  };
  return {
    qrId: json.id,
    qrPayload: json.image_content || json.image_url || json.id,
    imageUrl: json.image_url ?? null,
  };
}

export function verifyRazorpaySignatureHmac(
  orderId: string,
  paymentId: string,
  signature: string,
  secret = process.env["RAZORPAY_KEY_SECRET"]?.trim() || "",
): boolean {
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const actualBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  return actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf);
}

export async function verifyAndFetchRazorpayPayment(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  expectedAmountInr: number;
}): Promise<{ verified: boolean; method: string; capturedAt: string | null; reason?: string }> {
  if (!verifyRazorpaySignatureHmac(params.orderId, params.paymentId, params.signature)) {
    return {
      verified: false,
      method: "Gateway",
      capturedAt: null,
      reason: "Invalid Razorpay signature.",
    };
  }
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}`,
    {
      headers: { Authorization: razorpayAuthHeader() },
    },
  );
  if (!res.ok) {
    return {
      verified: false,
      method: "Gateway",
      capturedAt: null,
      reason: "Could not verify payment with Razorpay.",
    };
  }
  const payment = (await res.json()) as {
    status: string;
    amount: number;
    currency: string;
    order_id?: string;
    method?: string;
    created_at?: number;
  };
  if (payment.status !== "captured") {
    return {
      verified: false,
      method: payment.method || "Gateway",
      capturedAt: null,
      reason: `Payment status is ${payment.status}.`,
    };
  }
  if (payment.order_id && payment.order_id !== params.orderId) {
    return {
      verified: false,
      method: payment.method || "Gateway",
      capturedAt: null,
      reason: "Order mismatch.",
    };
  }
  if (payment.currency !== "INR" || payment.amount !== Math.round(params.expectedAmountInr * 100)) {
    return {
      verified: false,
      method: payment.method || "Gateway",
      capturedAt: null,
      reason: "Amount or currency mismatch.",
    };
  }
  return {
    verified: true,
    method: mapRazorpayMethod(payment.method),
    capturedAt: payment.created_at
      ? new Date(payment.created_at * 1000).toISOString()
      : new Date().toISOString(),
  };
}

function mapRazorpayMethod(method?: string): string {
  switch ((method ?? "").toLowerCase()) {
    case "upi":
      return "UPI";
    case "netbanking":
      return "Bank Transfer";
    case "card":
      return "Card";
    default:
      return "Gateway";
  }
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret = process.env["RAZORPAY_WEBHOOK_SECRET"]?.trim() || "",
): boolean {
  if (!webhookSecret || !signatureHeader) return false;
  const expected = createHmac("sha256", webhookSecret).update(rawBody, "utf8").digest("hex");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  return actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf);
}

export async function createStripeCheckoutSession(params: {
  amountInr: number;
  invoiceNumber: string;
  invoiceId: string;
  title: string;
  clientEmail: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ sessionId: string; url: string }> {
  const secret = process.env["STRIPE_SECRET_KEY"]?.trim();
  if (!secret) throw new Error("Stripe is not configured.");

  const body = new URLSearchParams({
    mode: "payment",
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    customer_email: params.clientEmail,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "inr",
    "line_items[0][price_data][unit_amount]": String(Math.round(params.amountInr * 100)),
    "line_items[0][price_data][product_data][name]": `${params.invoiceNumber} — ${params.title}`,
    "metadata[invoiceId]": params.invoiceId,
    "metadata[invoiceNumber]": params.invoiceNumber,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Stripe checkout creation failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as { id: string; url: string };
  return { sessionId: json.id, url: json.url };
}

export async function verifyStripeCheckoutSession(
  sessionId: string,
  expectedAmountInr: number,
): Promise<{ verified: boolean; paymentIntentId: string | null; reason?: string }> {
  const secret = process.env["STRIPE_SECRET_KEY"]?.trim();
  if (!secret) return { verified: false, paymentIntentId: null, reason: "Stripe not configured." };

  const res = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    { headers: { Authorization: `Bearer ${secret}` } },
  );
  if (!res.ok) {
    return { verified: false, paymentIntentId: null, reason: "Failed to verify Stripe session." };
  }
  const json = (await res.json()) as {
    payment_status?: string;
    amount_total?: number;
    currency?: string;
    payment_intent?: string | null;
  };
  if (json.payment_status !== "paid") {
    return {
      verified: false,
      paymentIntentId: null,
      reason: `Session status: ${json.payment_status}`,
    };
  }
  if (
    (json.currency ?? "").toLowerCase() !== "inr" ||
    json.amount_total !== Math.round(expectedAmountInr * 100)
  ) {
    return { verified: false, paymentIntentId: null, reason: "Amount or currency mismatch." };
  }
  return { verified: true, paymentIntentId: json.payment_intent ?? null };
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"]?.trim() || "",
  toleranceSeconds = 300,
): boolean {
  if (!webhookSecret || !signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader
      .split(",")
      .map((part) => {
        const idx = part.indexOf("=");
        return idx > 0 ? [part.slice(0, idx).trim(), part.slice(idx + 1).trim()] : ["", ""];
      })
      .filter(([k]) => Boolean(k)),
  );
  const timestamp = parts["t"];
  const v1 = parts["v1"];
  if (!timestamp || !v1) return false;
  const tsNum = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(tsNum)) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum);
  if (ageSeconds > toleranceSeconds) return false;

  const expected = createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  const actualBuf = Buffer.from(v1, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  return actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf);
}

export async function generateInvoicePaymentArtifacts(params: {
  invoiceId: string;
  invoiceNumber: string;
  title: string;
  amountInr: number;
  builderName: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  kind: "link" | "qr" | "both";
  portalOrigin?: string;
}): Promise<{
  paymentLinkId: string | null;
  paymentLinkUrl: string | null;
  qrPayload: string | null;
  qrSvgDataUrl: string | null;
  qrProvider: string;
}> {
  const cfg = getPaymentGatewayConfig();

  if (cfg.provider === "razorpay") {
    let paymentLinkId: string | null = null;
    let paymentLinkUrl: string | null = null;
    let qrPayload: string | null = null;
    let qrSvgDataUrl: string | null = null;

    if (params.kind === "link" || params.kind === "both") {
      const link = await createRazorpayPaymentLink({
        amountInr: params.amountInr,
        invoiceNumber: params.invoiceNumber,
        invoiceId: params.invoiceId,
        title: params.title,
        clientName: params.clientName,
        clientEmail: params.clientEmail,
        clientPhone: params.clientPhone,
      });
      paymentLinkId = link.linkId;
      paymentLinkUrl = link.shortUrl;
    }

    if (params.kind === "qr" || params.kind === "both") {
      const qr = await createRazorpayQrCode({
        amountInr: params.amountInr,
        invoiceNumber: params.invoiceNumber,
        invoiceId: params.invoiceId,
        title: params.title,
      });
      qrPayload = qr.qrPayload;
      qrSvgDataUrl = await renderQrSvgDataUrl(qr.qrPayload);
    }

    return {
      paymentLinkId,
      paymentLinkUrl,
      qrPayload,
      qrSvgDataUrl,
      qrProvider: "razorpay",
    };
  }

  // Fallback when no live gateway is configured:
  // Generate a UPI QR (if BUILDBID_UPI_VPA is set) or an authenticated portal invoice link + scannable QR.
  const origin = params.portalOrigin?.replace(/\/$/, "") || "";
  const portalUrl = `${origin}/client/payments?invoice=${encodeURIComponent(params.invoiceId)}`;
  const upiVpa = process.env["BUILDBID_UPI_VPA"]?.trim();
  const qrText = upiVpa
    ? buildUpiUri({
        vpa: upiVpa,
        payeeName: params.builderName,
        amount: params.amountInr,
        invoiceNumber: params.invoiceNumber,
        note: params.title,
      })
    : portalUrl;

  const paymentLinkUrl = params.kind === "link" || params.kind === "both" ? portalUrl : null;
  const qrPayload = params.kind === "qr" || params.kind === "both" ? qrText : null;
  const qrSvgDataUrl = qrPayload ? await renderQrSvgDataUrl(qrPayload) : null;

  return {
    paymentLinkId: paymentLinkUrl ? `PORTAL-${params.invoiceNumber}` : null,
    paymentLinkUrl,
    qrPayload,
    qrSvgDataUrl,
    qrProvider: upiVpa ? "upi_vpa" : "portal_invoice",
  };
}
