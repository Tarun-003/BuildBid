import { createServerFn } from "@tanstack/react-start";
import { attachTabSessionHeader, requireMongoAuth } from "./auth-middleware";
import type { Project } from "@/lib/construction";
import type { AuctionMode } from "@/lib/auction";
import type { ClientType } from "@/lib/clients";
import type { RequestSiteVisitInput, RespondSiteVisitInput } from "@/lib/site-visits";
import type {
  CreatePaymentRequestInput,
  GeneratePaymentLinkInput,
  RecordManualPaymentInput,
  SubmitPaymentProofInput,
  UpdatePaymentStatusInput,
} from "@/lib/payments";
import type {
  CreateProjectInput,
  PublicMarketplace,
  UpdateProjectLocationInput,
  UpsertPropertyInput,
} from "./cloud.server";
import type { UserKycDocType } from "./marketplace";
import type { AuthRole } from "./tab-session";
export type {
  Bootstrap,
  CreateProjectInput,
  PublicMarketplace,
  UpdateProjectLocationInput,
  UpsertPropertyInput,
} from "./cloud.server";

export const getPublicMarketplaceFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicMarketplace> => {
    const { getMongoDb } = await import("./mongo.server");
    const { getPublicMarketplaceData } = await import("./cloud.server");
    const db = await getMongoDb();
    return getPublicMarketplaceData(db);
  },
);

export const geocodePublicAddressFn = createServerFn({ method: "POST" })
  .inputValidator((data: { address: string }) => data)
  .handler(async ({ data }) => {
    const { geocodeAddressServer } = await import("./cloud.server");
    return geocodeAddressServer(data.address);
  });

export const getAuthStatusFn = createServerFn({ method: "GET" })
  .middleware([attachTabSessionHeader])
  .handler(async () => {
    const { getAuthStatus } = await import("./cloud.server");
    return getAuthStatus();
  });

export const signInFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { email: string; password: string; expectedRole?: AuthRole; disallowRole?: AuthRole }) =>
      data,
  )
  .handler(async ({ data }) => {
    const { signInWithPassword } = await import("./cloud.server");
    return signInWithPassword(data.email, data.password, {
      ...(data.expectedRole ? { expectedRole: data.expectedRole } : {}),
      ...(data.disallowRole ? { disallowRole: data.disallowRole } : {}),
    });
  });

export const signOutFn = createServerFn({ method: "POST" })
  .middleware([attachTabSessionHeader])
  .inputValidator((data?: { role?: AuthRole }) => data ?? {})
  .handler(async ({ data }) => {
    const { signOutUser } = await import("./cloud.server");
    return signOutUser(data.role ?? null);
  });

export const getBootstrapFn = createServerFn({ method: "GET" })
  .middleware([requireMongoAuth])
  .handler(async ({ context }) => {
    const { getBootstrapData } = await import("./cloud.server");
    return getBootstrapData(context.db, context.userId);
  });

export const registerClientFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { name: string; phone: string; email: string; type: ClientType }) => data)
  .handler(async ({ data, context }) => {
    const { registerClient } = await import("./cloud.server");
    return registerClient(context.db, context.userId, data);
  });

export const setClientEmdFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { clientId: string; verified: boolean }) => data)
  .handler(async ({ data, context }) => {
    const { setClientEmd } = await import("./cloud.server");
    return setClientEmd(context.db, context.userId, data.clientId, data.verified);
  });

export const activateClientFn = createServerFn({ method: "POST" })
  .inputValidator((data: { clientId: string; code: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { activateClientAccount } = await import("./cloud.server");
    return activateClientAccount(data.clientId, data.code, data.password);
  });

export const registerBuilderFn = createServerFn({ method: "POST" })
  .inputValidator((data: { name: string; email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { registerBuilderAccount } = await import("./cloud.server");
    return registerBuilderAccount(data.name, data.email, data.password);
  });

export const createProjectFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: CreateProjectInput) => data)
  .handler(async ({ data, context }) => {
    const { createProject } = await import("./cloud.server");
    return createProject(context.db, context.userId, data);
  });

export const assignProjectClientFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { projectId: string; clientId: string | null }) => data)
  .handler(async ({ data, context }) => {
    const { assignProjectClient } = await import("./cloud.server");
    return assignProjectClient(context.db, context.userId, data.projectId, data.clientId);
  });

export const syncProjectFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { project: Project }) => data)
  .handler(async ({ data, context }) => {
    const { syncProject } = await import("./cloud.server");
    return syncProject(context.db, context.userId, data.project);
  });

export const launchAuctionFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator(
    (data: {
      projectId: string;
      mode: AuctionMode;
      basePrice: number;
      reservePrice: number;
      increment: number;
      durationMs: number;
      startsAt?: number | null;
    }) => data,
  )
  .handler(async ({ data, context }) => {
    const { launchAuction } = await import("./cloud.server");
    return launchAuction(context.db, context.userId, data);
  });

export const placeBidFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { auctionId: string; amount: number }) => data)
  .handler(async ({ data, context }) => {
    const { placeBidForUser } = await import("./cloud.server");
    return placeBidForUser(context.db, context.userId, data.auctionId, data.amount);
  });

export const setAutoBidFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { auctionId: string; max: number }) => data)
  .handler(async ({ data, context }) => {
    const { setAutoBidForUser } = await import("./cloud.server");
    return setAutoBidForUser(context.db, context.userId, data.auctionId, data.max);
  });

export const controlAuctionFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator(
    (data: {
      auctionId: string;
      action: "pause" | "resume" | "extend" | "accept";
      extensionMs?: number;
    }) => data,
  )
  .handler(async ({ data, context }) => {
    const { controlAuctionForBuilder } = await import("./cloud.server");
    return controlAuctionForBuilder(
      context.db,
      context.userId,
      data.auctionId,
      data.action,
      data.extensionMs ?? 0,
    );
  });

export const updateProjectLocationFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: UpdateProjectLocationInput) => data)
  .handler(async ({ data, context }) => {
    const { updateProjectLocation } = await import("./cloud.server");
    return updateProjectLocation(context.db, context.userId, data);
  });

export const geocodeAddressFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { address: string }) => data)
  .handler(async ({ data }) => {
    const { geocodeAddressServer } = await import("./cloud.server");
    return geocodeAddressServer(data.address);
  });

export const requestSiteVisitFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: RequestSiteVisitInput) => data)
  .handler(async ({ data, context }) => {
    const { requestSiteVisit } = await import("./cloud.server");
    return requestSiteVisit(context.db, context.userId, data);
  });

export const respondSiteVisitFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: RespondSiteVisitInput) => data)
  .handler(async ({ data, context }) => {
    const { respondSiteVisit } = await import("./cloud.server");
    return respondSiteVisit(context.db, context.userId, data);
  });

export const createPaymentRequestFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: CreatePaymentRequestInput) => data)
  .handler(async ({ data, context }) => {
    const { createPaymentRequest } = await import("./payments.server");
    return createPaymentRequest(context.db, context.userId, data);
  });

export const recordManualPaymentFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: RecordManualPaymentInput) => data)
  .handler(async ({ data, context }) => {
    const { recordManualPayment } = await import("./payments.server");
    return recordManualPayment(context.db, context.userId, data);
  });

export const updatePaymentTransactionStatusFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: UpdatePaymentStatusInput) => data)
  .handler(async ({ data, context }) => {
    const { updatePaymentTransactionStatus } = await import("./payments.server");
    return updatePaymentTransactionStatus(context.db, context.userId, data);
  });

export const generateInvoiceLinkOrQrFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: GeneratePaymentLinkInput & { portalOrigin?: string }) => data)
  .handler(async ({ data, context }) => {
    const { generateInvoiceLinkOrQr } = await import("./payments.server");
    return generateInvoiceLinkOrQr(
      context.db,
      context.userId,
      { invoiceId: data.invoiceId, kind: data.kind },
      data.portalOrigin,
    );
  });

export const submitClientPaymentProofFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: SubmitPaymentProofInput) => data)
  .handler(async ({ data, context }) => {
    const { submitClientPaymentProof } = await import("./payments.server");
    return submitClientPaymentProof(context.db, context.userId, data);
  });

export const initiateGatewayCheckoutFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { invoiceId: string; portalOrigin?: string }) => data)
  .handler(async ({ data, context }) => {
    const { initiateGatewayCheckout } = await import("./payments.server");
    return initiateGatewayCheckout(context.db, context.userId, data.invoiceId, data.portalOrigin);
  });

export const verifyClientGatewayPaymentFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator(
    (data: {
      invoiceId: string;
      provider: "razorpay" | "stripe";
      orderId?: string;
      paymentId?: string;
      signature?: string;
      stripeSessionId?: string;
    }) => data,
  )
  .handler(async ({ data, context }) => {
    const { verifyClientGatewayPayment } = await import("./payments.server");
    return verifyClientGatewayPayment(context.db, context.userId, data);
  });

export const registerUserFn = createServerFn({ method: "POST" })
  .inputValidator((data: { name: string; email: string; phone: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { registerUserAccount } = await import("./cloud.server");
    return registerUserAccount(data.name, data.email, data.phone, data.password);
  });

export const updateUserProfileFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { name: string; phone: string; city: string; bio: string }) => data)
  .handler(async ({ data, context }) => {
    const { updateUserProfile } = await import("./cloud.server");
    return updateUserProfile(context.db, context.userId, data);
  });

export const submitUserVerificationFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator(
    (data: {
      kycDocType: UserKycDocType;
      kycDocLast4: string;
      city: string;
      emdAmount: number;
      emdReference: string;
    }) => data,
  )
  .handler(async ({ data, context }) => {
    const { submitUserVerification } = await import("./cloud.server");
    return submitUserVerification(context.db, context.userId, data);
  });

export const setUserEligibilityFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { targetUserId: string; approved: boolean }) => data)
  .handler(async ({ data, context }) => {
    const { setUserEligibility } = await import("./cloud.server");
    return setUserEligibility(context.db, context.userId, data.targetUserId, data.approved);
  });

export const toggleFavoritePropertyFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { propertyId: string }) => data)
  .handler(async ({ data, context }) => {
    const { toggleFavoriteProperty } = await import("./cloud.server");
    return toggleFavoriteProperty(context.db, context.userId, data.propertyId);
  });

export const sendPropertyInquiryFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator(
    (data: { propertyId: string; subject: string; message: string; phone?: string }) => data,
  )
  .handler(async ({ data, context }) => {
    const { sendPropertyInquiry } = await import("./cloud.server");
    return sendPropertyInquiry(context.db, context.userId, data);
  });

export const replyPropertyInquiryFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { inquiryId: string; reply: string }) => data)
  .handler(async ({ data, context }) => {
    const { replyPropertyInquiry } = await import("./cloud.server");
    return replyPropertyInquiry(context.db, context.userId, data);
  });

export const upsertMarketplacePropertyFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: UpsertPropertyInput) => data)
  .handler(async ({ data, context }) => {
    const { upsertMarketplaceProperty } = await import("./cloud.server");
    return upsertMarketplaceProperty(context.db, context.userId, data);
  });

export const togglePropertyPublishedFn = createServerFn({ method: "POST" })
  .middleware([requireMongoAuth])
  .inputValidator((data: { propertyId: string; published: boolean }) => data)
  .handler(async ({ data, context }) => {
    const { togglePropertyPublished } = await import("./cloud.server");
    return togglePropertyPublished(context.db, context.userId, data.propertyId, data.published);
  });
