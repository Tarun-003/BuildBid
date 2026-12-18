import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);

      if (
        request.method === "POST" &&
        (url.pathname === "/api/payments/webhook/razorpay" ||
          url.pathname === "/api/payments/webhook/stripe")
      ) {
        const provider = url.pathname.endsWith("/razorpay") ? "razorpay" : "stripe";
        const signature =
          provider === "razorpay"
            ? request.headers.get("x-razorpay-signature")
            : request.headers.get("stripe-signature");
        const rawBody = await request.text();
        const [{ getMongoDb }, { processSignedPaymentWebhook }] = await Promise.all([
          import("./lib/mongo.server"),
          import("./lib/payments.server"),
        ]);
        const db = await getMongoDb();
        const result = await processSignedPaymentWebhook(db, provider, rawBody, signature);
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: { "content-type": "application/json; charset=utf-8" },
        });
      }

      if (request.method === "GET" && url.pathname === "/api/payments/receipt") {
        const paymentId = url.searchParams.get("id")?.trim() || "";
        const download = url.searchParams.get("view") !== "1";
        const [
          { getMongoDb },
          { getAuthUserFromRequest, parseAuthRoleHint },
          { renderAuthorizedReceiptResponse },
        ] = await Promise.all([
          import("./lib/mongo.server"),
          import("./lib/auth.server"),
          import("./lib/payments.server"),
        ]);
        const db = await getMongoDb();
        const portalHint = parseAuthRoleHint(url.searchParams.get("portal"));
        const session = getAuthUserFromRequest(request, portalHint);
        return await renderAuthorizedReceiptResponse(db, session, paymentId, download);
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
