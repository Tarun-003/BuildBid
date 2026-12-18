import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import type { Client, ClientType } from "./clients";
import type { Project } from "./construction";
import { highestBid, type Auction, type AuctionMode } from "./auction";
import type { RequestSiteVisitInput, RespondSiteVisitInput, SiteVisit } from "./site-visits";
import type {
  MarketplaceProperty,
  PropertyInquiry,
  UserKycDocType,
  UserProfile,
  UserSummaryForBuilder,
} from "./marketplace";
import {
  clearTabSessionToken,
  getActiveTabRole,
  getPortalScopeForPath,
  getTabSessionToken,
  setTabSessionToken,
  type AuthRole,
} from "./tab-session";
import { useI18n } from "./i18n";
import type {
  CreatePaymentRequestInput,
  GeneratePaymentLinkInput,
  PaymentGatewayConfig,
  PaymentInvoice,
  PaymentTransaction,
  RecordManualPaymentInput,
  SubmitPaymentProofInput,
  UpdatePaymentStatusInput,
} from "./payments";
import {
  assignProjectClientFn,
  controlAuctionFn,
  createPaymentRequestFn,
  createProjectFn,
  generateInvoiceLinkOrQrFn,
  geocodeAddressFn,
  geocodePublicAddressFn,
  getAuthStatusFn,
  getBootstrapFn,
  getPublicMarketplaceFn,
  initiateGatewayCheckoutFn,
  launchAuctionFn,
  placeBidFn,
  recordManualPaymentFn,
  registerClientFn,
  replyPropertyInquiryFn,
  requestSiteVisitFn,
  respondSiteVisitFn,
  sendPropertyInquiryFn,
  setAutoBidFn,
  setClientEmdFn,
  setUserEligibilityFn,
  signInFn,
  signOutFn,
  submitClientPaymentProofFn,
  submitUserVerificationFn,
  syncProjectFn,
  toggleFavoritePropertyFn,
  togglePropertyPublishedFn,
  updatePaymentTransactionStatusFn,
  updateProjectLocationFn,
  updateUserProfileFn,
  upsertMarketplacePropertyFn,
  verifyClientGatewayPaymentFn,
  type Bootstrap,
  type CreateProjectInput,
  type PublicMarketplace,
  type UpdateProjectLocationInput,
  type UpsertPropertyInput,
} from "./cloud.functions";

export type Session =
  | { role: "builder"; name: string }
  | { role: "client"; clientId: string }
  | { role: "user"; userId: string; name: string; bidderRef: string }
  | null;
export interface BidActionResult {
  highestClientRef?: string;
  highestAmount?: number;
  endsAt?: string;
  extensions?: number;
}

interface Store {
  clients: Client[];
  session: Session;
  projects: Project[];
  auctions: Auction[];
  siteVisits: SiteVisit[];
  invoices: PaymentInvoice[];
  payments: PaymentTransaction[];
  paymentGateway: PaymentGatewayConfig;
  bidderNames: Record<string, string>;
  userProfile: UserProfile | null;
  builderProperties: MarketplaceProperty[];
  inquiries: PropertyInquiry[];
  marketplaceUsers: UserSummaryForBuilder[];
  publicProperties: MarketplaceProperty[];
  publicAuctions: Auction[];
  isLoading: boolean;
  signIn: (
    email: string,
    password: string,
    options?: { expectedRole?: AuthRole; disallowRole?: AuthRole },
  ) => Promise<{ userId: string; role: AuthRole }>;
  signOut: () => Promise<void>;
  createProject: (input: CreateProjectInput) => Promise<Project>;
  assignProjectClient: (projectId: string, clientId: string | null) => Promise<Project>;
  updateProject: (id: string, fn: (p: Project) => Project) => void;
  updateProjectLocation: (input: UpdateProjectLocationInput) => Promise<Project>;
  geocodeAddress: (address: string) => Promise<{
    configured: boolean;
    result: { formattedAddress: string; lat: number; lng: number; placeId: string | null } | null;
  }>;
  geocodePublicAddress: (address: string) => Promise<{
    configured: boolean;
    result: { formattedAddress: string; lat: number; lng: number; placeId: string | null } | null;
  }>;
  requestSiteVisit: (input: RequestSiteVisitInput) => Promise<SiteVisit>;
  respondSiteVisit: (input: RespondSiteVisitInput) => Promise<SiteVisit>;
  refresh: () => Promise<void>;
  registerClient: (input: {
    name: string;
    phone: string;
    email: string;
    type: ClientType;
  }) => Promise<Client>;
  setClientEmd: (clientId: string, verified: boolean) => Promise<void>;
  setUserEligibility: (targetUserId: string, approved: boolean) => Promise<UserSummaryForBuilder>;
  updateUserProfile: (input: {
    name: string;
    phone: string;
    city: string;
    bio: string;
  }) => Promise<UserProfile>;
  submitUserVerification: (input: {
    kycDocType: UserKycDocType;
    kycDocLast4: string;
    city: string;
    emdAmount: number;
    emdReference: string;
  }) => Promise<UserProfile>;
  toggleFavoriteProperty: (propertyId: string) => Promise<{ favorites: string[]; saved: boolean }>;
  sendPropertyInquiry: (input: {
    propertyId: string;
    subject: string;
    message: string;
    phone?: string;
  }) => Promise<PropertyInquiry>;
  replyPropertyInquiry: (input: { inquiryId: string; reply: string }) => Promise<PropertyInquiry>;
  upsertMarketplaceProperty: (input: UpsertPropertyInput) => Promise<MarketplaceProperty>;
  togglePropertyPublished: (propertyId: string, published: boolean) => Promise<MarketplaceProperty>;
  placeBid: (auctionId: string, amount: number) => Promise<BidActionResult>;
  setAutoBid: (auctionId: string, max: number) => Promise<BidActionResult>;
  controlAuction: (
    auctionId: string,
    action: "pause" | "resume" | "extend" | "accept",
    extensionMs?: number,
  ) => Promise<void>;
  launchAuction: (input: {
    projectId: string;
    mode: AuctionMode;
    basePrice: number;
    reservePrice: number;
    increment: number;
    durationMs: number;
    startsAt?: number | null;
  }) => Promise<{ auctionId: string }>;
  createPaymentRequest: (
    input: CreatePaymentRequestInput,
  ) => Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }>;
  recordManualPayment: (
    input: RecordManualPaymentInput,
  ) => Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }>;
  updatePaymentTransactionStatus: (
    input: UpdatePaymentStatusInput,
  ) => Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }>;
  generateInvoiceLinkOrQr: (
    input: GeneratePaymentLinkInput & { portalOrigin?: string },
  ) => Promise<PaymentInvoice>;
  submitClientPaymentProof: (input: SubmitPaymentProofInput) => Promise<PaymentInvoice>;
  initiateGatewayCheckout: (input: { invoiceId: string; portalOrigin?: string }) => Promise<
    | {
        provider: "razorpay";
        orderId: string;
        amountPaise: number;
        currency: "INR";
        keyId: string | null;
        invoiceId: string;
        invoiceNumber: string;
        description: string;
        prefill: { name: string; email: string; contact: string };
      }
    | {
        provider: "stripe";
        sessionId: string;
        checkoutUrl: string;
        invoiceId: string;
      }
  >;
  verifyClientGatewayPayment: (input: {
    invoiceId: string;
    provider: "razorpay" | "stripe";
    orderId?: string;
    paymentId?: string;
    signature?: string;
    stripeSessionId?: string;
  }) => Promise<{ invoice: PaymentInvoice; payment: PaymentTransaction }>;
}

const Ctx = createContext<Store | null>(null);
const EMPTY: Bootstrap = {
  session: null,
  clients: [],
  projects: [],
  auctions: [],
  siteVisits: [],
  invoices: [],
  payments: [],
  paymentGateway: {
    configured: false,
    provider: "none",
    mode: "manual",
    publicKey: null,
    upiQrSupported: false,
  },
  bidderNames: {},
  userProfile: null,
  builderProperties: [],
  inquiries: [],
  marketplaceUsers: [],
};
const EMPTY_PUBLIC: PublicMarketplace = {
  properties: [],
  auctions: [],
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { dict, translateError } = useI18n();
  const i18nRef = useRef({ dict, translateError });
  i18nRef.current = { dict, translateError };
  const getAuthStatus = useServerFn(getAuthStatusFn);
  const doSignIn = useServerFn(signInFn);
  const doSignOut = useServerFn(signOutFn);
  const getBootstrap = useServerFn(getBootstrapFn);
  const getPublicMarketplace = useServerFn(getPublicMarketplaceFn);
  const register = useServerFn(registerClientFn);
  const setEmd = useServerFn(setClientEmdFn);
  const doSetUserEligibility = useServerFn(setUserEligibilityFn);
  const doCreateProject = useServerFn(createProjectFn);
  const doAssignProjectClient = useServerFn(assignProjectClientFn);
  const syncProject = useServerFn(syncProjectFn);
  const doUpdateProjectLocation = useServerFn(updateProjectLocationFn);
  const doGeocodeAddress = useServerFn(geocodeAddressFn);
  const doGeocodePublicAddress = useServerFn(geocodePublicAddressFn);
  const doRequestSiteVisit = useServerFn(requestSiteVisitFn);
  const doRespondSiteVisit = useServerFn(respondSiteVisitFn);
  const doUpdateUserProfile = useServerFn(updateUserProfileFn);
  const doSubmitUserVerification = useServerFn(submitUserVerificationFn);
  const doToggleFavoriteProperty = useServerFn(toggleFavoritePropertyFn);
  const doSendPropertyInquiry = useServerFn(sendPropertyInquiryFn);
  const doReplyPropertyInquiry = useServerFn(replyPropertyInquiryFn);
  const doUpsertMarketplaceProperty = useServerFn(upsertMarketplacePropertyFn);
  const doTogglePropertyPublished = useServerFn(togglePropertyPublishedFn);
  const launch = useServerFn(launchAuctionFn);
  const bid = useServerFn(placeBidFn);
  const autoBid = useServerFn(setAutoBidFn);
  const control = useServerFn(controlAuctionFn);
  const doCreatePaymentRequest = useServerFn(createPaymentRequestFn);
  const doRecordManualPayment = useServerFn(recordManualPaymentFn);
  const doUpdatePaymentStatus = useServerFn(updatePaymentTransactionStatusFn);
  const doGeneratePaymentLinkOrQr = useServerFn(generateInvoiceLinkOrQrFn);
  const doSubmitPaymentProof = useServerFn(submitClientPaymentProofFn);
  const doInitiateGatewayCheckout = useServerFn(initiateGatewayCheckoutFn);
  const doVerifyGatewayPayment = useServerFn(verifyClientGatewayPaymentFn);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const portalScope = getPortalScopeForPath(pathname);
  const [authReady, setAuthReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<AuthRole | null>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const prevAuctionsRef = useRef<Auction[]>([]);

  useEffect(() => {
    let mounted = true;
    const expectedScope = portalScope ?? getActiveTabRole(pathname);
    const localToken = expectedScope ? getTabSessionToken(pathname, expectedScope) : null;
    if (!localToken) {
      setUserId(null);
      setActiveRole(null);
      setAuthReady(true);
      return () => {
        mounted = false;
      };
    }
    void getAuthStatus()
      .then((res) => {
        if (!mounted) return;
        if (res.userId && res.role) {
          setUserId(res.userId);
          setActiveRole(res.role);
        } else {
          if (expectedScope && getTabSessionToken(pathname, expectedScope)) {
            clearTabSessionToken(expectedScope);
          }
          setUserId(null);
          setActiveRole(null);
        }
        setAuthReady(true);
      })
      .catch(() => {
        if (!mounted) return;
        setUserId(null);
        setActiveRole(null);
        setAuthReady(true);
      });
    return () => {
      mounted = false;
    };
  }, [getAuthStatus, pathname, portalScope]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) clearTimeout(timer);
    };
  }, []);

  const publicQuery = useQuery({
    queryKey: ["public-marketplace"],
    queryFn: () => getPublicMarketplace(),
    staleTime: 0,
    refetchInterval: 5000,
    retry: 1,
  });

  const query = useQuery({
    queryKey: ["bootstrap", activeRole ?? "none", userId],
    queryFn: () => getBootstrap(),
    enabled: authReady && Boolean(userId) && Boolean(activeRole),
    staleTime: 0,
    refetchInterval: 4000,
    retry: 1,
  });
  const data = userId ? (query.data ?? EMPTY) : EMPTY;
  const publicData = publicQuery.data ?? EMPTY_PUBLIC;

  useEffect(() => {
    if (!userId || !query.data) {
      prevAuctionsRef.current = [];
      return;
    }
    const prevList = prevAuctionsRef.current;
    const me =
      query.data.session?.role === "client"
        ? query.data.session.clientId
        : query.data.session?.role === "user"
          ? query.data.session.bidderRef
          : null;
    if (prevList.length > 0) {
      for (const next of query.data.auctions) {
        const before = prevList.find((a) => a.id === next.id);
        if (!before) continue;
        if (next.extensions > before.extensions && next.endsAt > before.endsAt) {
          toast.info(i18nRef.current.dict.auction.antiSnipingToast);
        }
        if (me && next.mode === "live") {
          const prevLead = highestBid(before);
          const nextLead = highestBid(next);
          if (prevLead?.clientId === me && nextLead && nextLead.clientId !== me) {
            toast.warning(i18nRef.current.dict.auction.outbidAutoToast, {
              description: i18nRef.current.dict.auction.outbidAutoToastDesc,
            });
          }
        }
      }
    }
    prevAuctionsRef.current = query.data.auctions;
  }, [query.data, userId]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["bootstrap"] }),
      queryClient.invalidateQueries({ queryKey: ["public-marketplace"] }),
    ]);
  };

  const signIn = async (
    email: string,
    password: string,
    options?: { expectedRole?: AuthRole; disallowRole?: AuthRole },
  ) => {
    const res = await doSignIn({
      data: {
        email,
        password,
        ...(options?.expectedRole ? { expectedRole: options.expectedRole } : {}),
        ...(options?.disallowRole ? { disallowRole: options.disallowRole } : {}),
      },
    });
    prevAuctionsRef.current = [];
    setTabSessionToken(res.role, res.sessionToken);
    setUserId(res.userId);
    setActiveRole(res.role);
    setAuthReady(true);
    await refresh();
    return { userId: res.userId, role: res.role };
  };

  const signOut = async () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
    prevAuctionsRef.current = [];
    const roleToSignOut = data.session?.role ?? activeRole ?? portalScope;
    await queryClient.cancelQueries({ queryKey: ["bootstrap"] });
    queryClient.removeQueries({ queryKey: ["bootstrap"] });
    clearTabSessionToken(roleToSignOut);
    await doSignOut({ data: roleToSignOut ? { role: roleToSignOut } : {} });
    setUserId(null);
    setActiveRole(null);
    await queryClient.invalidateQueries({ queryKey: ["public-marketplace"] });
  };

  const updateProject = (id: string, fn: (p: Project) => Project) => {
    if (!userId || !activeRole) return;
    const key = ["bootstrap", activeRole, userId] as const;
    const cached = queryClient.getQueryData<Bootstrap>(key);
    const current = cached?.projects.find((p) => p.id === id);
    if (!cached || !current) return;
    const next = fn(current);
    queryClient.setQueryData<Bootstrap>(key, {
      ...cached,
      projects: cached.projects.map((p) => (p.id === id ? next : p)),
    });
    const previousTimer = timers.current.get(id);
    if (previousTimer) clearTimeout(previousTimer);
    timers.current.set(
      id,
      setTimeout(() => {
        timers.current.delete(id);
        void syncProject({ data: { project: next } })
          .then(refresh)
          .catch((error: unknown) => {
            toast.error(
              i18nRef.current.translateError(
                error instanceof Error ? error.message : "Could not save the project",
              ),
            );
            return refresh();
          });
      }, 250),
    );
  };

  const createProject = async (input: CreateProjectInput) => {
    const project = await doCreateProject({ data: input });
    await refresh();
    return project;
  };
  const assignProjectClient = async (projectId: string, clientId: string | null) => {
    const project = await doAssignProjectClient({ data: { projectId, clientId } });
    await refresh();
    return project;
  };
  const updateProjectLocation = async (input: UpdateProjectLocationInput) => {
    const project = await doUpdateProjectLocation({ data: input });
    await refresh();
    return project;
  };
  const geocodeAddress = (address: string) => doGeocodeAddress({ data: { address } });
  const geocodePublicAddress = (address: string) => doGeocodePublicAddress({ data: { address } });
  const requestSiteVisit = async (input: RequestSiteVisitInput) => {
    const visit = await doRequestSiteVisit({ data: input });
    await refresh();
    return visit;
  };
  const respondSiteVisit = async (input: RespondSiteVisitInput) => {
    const visit = await doRespondSiteVisit({ data: input });
    await refresh();
    return visit;
  };
  const registerClient = async (input: {
    name: string;
    phone: string;
    email: string;
    type: ClientType;
  }) => {
    const client = await register({ data: input });
    await refresh();
    return client;
  };
  const setClientEmd = async (clientId: string, verified: boolean) => {
    await setEmd({ data: { clientId, verified } });
    await refresh();
  };
  const setUserEligibility = async (targetUserId: string, approved: boolean) => {
    const res = await doSetUserEligibility({ data: { targetUserId, approved } });
    await refresh();
    return res;
  };
  const updateUserProfile = async (input: {
    name: string;
    phone: string;
    city: string;
    bio: string;
  }) => {
    const res = await doUpdateUserProfile({ data: input });
    await refresh();
    return res;
  };
  const submitUserVerification = async (input: {
    kycDocType: UserKycDocType;
    kycDocLast4: string;
    city: string;
    emdAmount: number;
    emdReference: string;
  }) => {
    const res = await doSubmitUserVerification({ data: input });
    await refresh();
    return res;
  };
  const toggleFavoriteProperty = async (propertyId: string) => {
    const res = await doToggleFavoriteProperty({ data: { propertyId } });
    await refresh();
    return res;
  };
  const sendPropertyInquiry = async (input: {
    propertyId: string;
    subject: string;
    message: string;
    phone?: string;
  }) => {
    const res = await doSendPropertyInquiry({ data: input });
    await refresh();
    return res;
  };
  const replyPropertyInquiry = async (input: { inquiryId: string; reply: string }) => {
    const res = await doReplyPropertyInquiry({ data: input });
    await refresh();
    return res;
  };
  const upsertMarketplaceProperty = async (input: UpsertPropertyInput) => {
    const res = await doUpsertMarketplaceProperty({ data: input });
    await refresh();
    return res;
  };
  const togglePropertyPublished = async (propertyId: string, published: boolean) => {
    const res = await doTogglePropertyPublished({ data: { propertyId, published } });
    await refresh();
    return res;
  };
  const placeBid = async (auctionId: string, amount: number) => {
    const result = await bid({ data: { auctionId, amount } });
    await refresh();
    return result;
  };
  const setAutoBid = async (auctionId: string, max: number) => {
    const result = await autoBid({ data: { auctionId, max } });
    await refresh();
    return result;
  };
  const controlAuction = async (
    auctionId: string,
    action: "pause" | "resume" | "extend" | "accept",
    extensionMs = 0,
  ) => {
    await control({ data: { auctionId, action, extensionMs } });
    await refresh();
  };
  const launchAuction = async (input: {
    projectId: string;
    mode: AuctionMode;
    basePrice: number;
    reservePrice: number;
    increment: number;
    durationMs: number;
    startsAt?: number | null;
  }) => {
    const result = await launch({ data: input });
    await refresh();
    return result;
  };
  const createPaymentRequest = async (input: CreatePaymentRequestInput) => {
    const result = await doCreatePaymentRequest({ data: input });
    await refresh();
    return result;
  };
  const recordManualPayment = async (input: RecordManualPaymentInput) => {
    const result = await doRecordManualPayment({ data: input });
    await refresh();
    return result;
  };
  const updatePaymentTransactionStatus = async (input: UpdatePaymentStatusInput) => {
    const result = await doUpdatePaymentStatus({ data: input });
    await refresh();
    return result;
  };
  const generateInvoiceLinkOrQr = async (
    input: GeneratePaymentLinkInput & { portalOrigin?: string },
  ) => {
    const result = await doGeneratePaymentLinkOrQr({ data: input });
    await refresh();
    return result;
  };
  const submitClientPaymentProof = async (input: SubmitPaymentProofInput) => {
    const result = await doSubmitPaymentProof({ data: input });
    await refresh();
    return result;
  };
  const initiateGatewayCheckout = async (input: { invoiceId: string; portalOrigin?: string }) => {
    const result = await doInitiateGatewayCheckout({ data: input });
    await refresh();
    return result;
  };
  const verifyClientGatewayPayment = async (input: {
    invoiceId: string;
    provider: "razorpay" | "stripe";
    orderId?: string;
    paymentId?: string;
    signature?: string;
    stripeSessionId?: string;
  }) => {
    const result = await doVerifyGatewayPayment({ data: input });
    await refresh();
    return result;
  };

  return (
    <Ctx.Provider
      value={{
        ...data,
        publicProperties: publicData.properties,
        publicAuctions: publicData.auctions,
        isLoading: !authReady || (Boolean(userId) && Boolean(activeRole) && query.isPending),
        signIn,
        signOut,
        createProject,
        assignProjectClient,
        updateProject,
        updateProjectLocation,
        geocodeAddress,
        geocodePublicAddress,
        requestSiteVisit,
        respondSiteVisit,
        refresh,
        registerClient,
        setClientEmd,
        setUserEligibility,
        updateUserProfile,
        submitUserVerification,
        toggleFavoriteProperty,
        sendPropertyInquiry,
        replyPropertyInquiry,
        upsertMarketplaceProperty,
        togglePropertyPublished,
        placeBid,
        setAutoBid,
        controlAuction,
        launchAuction,
        createPaymentRequest,
        recordManualPayment,
        updatePaymentTransactionStatus,
        generateInvoiceLinkOrQr,
        submitClientPaymentProof,
        initiateGatewayCheckout,
        verifyClientGatewayPayment,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
