import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import type { BidActionResult, Session } from "@/lib/store";
import {
  clientAuthEmail,
  generateActivationCode,
  generateClientId,
  validateBuilderSignup,
  type Client,
  type ClientType,
} from "@/lib/clients";
import {
  DEFAULT_SELECTIONS,
  FINISH_CATALOG,
  canRelease,
  createDefaultPhases,
  generateProjectSlug,
  overallProgress,
  type Project,
} from "@/lib/construction";
import {
  STANDARD_SPECS,
  acceptWinningBid,
  effectiveStatus,
  extendAuction,
  highestBid,
  pauseAuction,
  placeBid as applyLiveOrSealedBid,
  reserveMet,
  resumeAuction,
  setAutoBid as applyAutoBid,
  type Auction,
  type AuctionMode,
} from "@/lib/auction";
import horizonImage from "@/assets/horizon.asset.json";
import {
  clearAuthSessionCookie,
  getAuthUserFromCookie,
  issueAuthSessionToken,
  setAuthSessionCookie,
  type AuthRole,
} from "./auth.server";
import {
  getMongoDb,
  hashPassword,
  verifyPassword,
  type AuctionDoc,
  type AuditLogDoc,
  type BuilderDoc,
  type ClientDoc,
  type InvoiceDoc,
  type MarketplacePropertyDoc,
  type PaymentDoc,
  type ProjectDoc,
  type PropertyInquiryDoc,
  type SiteVisitDoc,
  type UserDoc,
  type UserProfileDoc,
} from "./mongo.server";
import type { PaymentGatewayConfig, PaymentInvoice, PaymentTransaction } from "@/lib/payments";
import { getPaymentGatewayConfig } from "./payment-gateway.server";
import { mapInvoice, mapPayment } from "./payments.server";
import {
  isValidIsoDate,
  isValidTime24,
  validateSiteVisitInput,
  type RequestSiteVisitInput,
  type RespondSiteVisitInput,
  type SiteVisit,
} from "@/lib/site-visits";
import {
  PROPERTY_AVAILABILITIES,
  PROPERTY_FURNISHINGS,
  PROPERTY_TYPES,
  generateUserBidderRef,
  isUserAuctionEligible,
  validateUserSignup,
  type MarketplaceProperty,
  type PropertyAvailability,
  type PropertyFurnishing,
  type PropertyGalleryItem,
  type PropertyInquiry,
  type PropertySpecItem,
  type PropertyType,
  type PropertyVideoItem,
  type UserKycDocType,
  type UserProfile,
  type UserSummaryForBuilder,
} from "@/lib/marketplace";

export interface Bootstrap {
  session: Session;
  clients: Client[];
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
}

export interface PublicMarketplace {
  properties: MarketplaceProperty[];
  auctions: Auction[];
}

function mapClient(doc: ClientDoc): Client {
  return {
    clientId: doc.clientId,
    name: doc.name,
    phone: doc.phone,
    email: doc.email,
    type: doc.type,
    status: doc.isActivated ? "Active" : "Pending Activation",
    activationCode: doc.activationCode,
    password: null,
    emdVerified: doc.emdVerified,
    createdAt: doc.createdAt,
  };
}

function mapProject(doc: ProjectDoc): Project {
  return {
    id: doc.slug,
    name: doc.name,
    kind: doc.kind,
    clientId: doc.clientId,
    location: doc.location,
    formattedAddress: doc.formattedAddress ?? null,
    lat: doc.lat ?? null,
    lng: doc.lng ?? null,
    placeId: doc.placeId ?? null,
    baseBudget: doc.baseBudget,
    plannedHandover: doc.plannedHandover,
    status: doc.status,
    passportId: doc.passportId,
    phases: doc.phases,
    logs: [...doc.logs].sort((a, b) => b.date.localeCompare(a.date)),
    changeOrders: doc.changeOrders,
    selections: doc.selections,
    snags: doc.snags,
    ...(doc.image ? { image: doc.image } : {}),
  };
}

function mapSiteVisit(doc: SiteVisitDoc): SiteVisit {
  return {
    id: doc._id,
    projectId: doc.projectSlug,
    projectName: doc.projectName,
    auctionId: doc.auctionId,
    clientId: doc.clientId,
    clientName: doc.clientName,
    location: doc.location,
    formattedAddress: doc.formattedAddress,
    lat: doc.lat,
    lng: doc.lng,
    placeId: doc.placeId,
    requestedDate: doc.requestedDate,
    requestedTime: doc.requestedTime,
    scheduledDate: doc.scheduledDate,
    scheduledTime: doc.scheduledTime,
    purpose: doc.purpose,
    notes: doc.notes,
    builderNote: doc.builderNote,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function mapUserProfile(doc: UserProfileDoc): UserProfile {
  return {
    userId: doc.userId,
    bidderRef: doc.bidderRef,
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    city: doc.city,
    bio: doc.bio,
    favorites: doc.favorites,
    kycStatus: doc.kycStatus,
    kycDocType: doc.kycDocType,
    kycDocLast4: doc.kycDocLast4,
    emdStatus: doc.emdStatus,
    emdAmount: doc.emdAmount,
    emdReference: doc.emdReference,
    auctionEligible: doc.auctionEligible,
    verifiedAt: doc.verifiedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function mapUserSummaryForBuilder(doc: UserProfileDoc): UserSummaryForBuilder {
  return {
    userId: doc.userId,
    bidderRef: doc.bidderRef,
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    city: doc.city,
    kycStatus: doc.kycStatus,
    kycDocType: doc.kycDocType,
    kycDocLast4: doc.kycDocLast4,
    emdStatus: doc.emdStatus,
    emdAmount: doc.emdAmount,
    emdReference: doc.emdReference,
    auctionEligible: doc.auctionEligible,
    createdAt: doc.createdAt,
  };
}

function mapMarketplaceProperty(doc: MarketplacePropertyDoc): MarketplaceProperty {
  return {
    id: doc.slug,
    builderId: doc.builderId,
    builderName: doc.builderName,
    projectId: doc.projectId,
    title: doc.title,
    tagline: doc.tagline,
    description: doc.description,
    propertyType: doc.propertyType,
    availability: doc.availability,
    isCompletedBuild: doc.isCompletedBuild,
    published: doc.published,
    price: doc.price,
    bhk: doc.bhk,
    bathrooms: doc.bathrooms,
    areaSqFt: doc.areaSqFt,
    plotAreaSqFt: doc.plotAreaSqFt,
    furnishing: doc.furnishing,
    possessionStatus: doc.possessionStatus,
    yearBuilt: doc.yearBuilt,
    facing: doc.facing,
    parkingSpots: doc.parkingSpots,
    highlights: doc.highlights,
    specifications: doc.specifications,
    location: doc.location,
    formattedAddress: doc.formattedAddress ?? null,
    lat: doc.lat ?? null,
    lng: doc.lng ?? null,
    placeId: doc.placeId ?? null,
    coverImage: doc.coverImage,
    gallery: doc.gallery,
    videos: doc.videos,
    auctionId: doc.auctionId,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function mapPropertyInquiry(doc: PropertyInquiryDoc): PropertyInquiry {
  return {
    id: doc._id,
    propertyId: doc.propertyId,
    propertyTitle: doc.propertyTitle,
    builderId: doc.builderId,
    builderName: doc.builderName,
    userId: doc.userId,
    userName: doc.userName,
    userEmail: doc.userEmail,
    userPhone: doc.userPhone,
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    builderReply: doc.builderReply,
    repliedAt: doc.repliedAt,
    createdAt: doc.createdAt,
  };
}

function toInternalAuction(doc: AuctionDoc): Auction {
  return {
    id: doc._id,
    projectId: doc.projectSlug,
    title: doc.title,
    location: doc.location,
    formattedAddress: doc.formattedAddress ?? null,
    lat: doc.lat ?? null,
    lng: doc.lng ?? null,
    placeId: doc.placeId ?? null,
    image: doc.image,
    mode: doc.mode,
    basePrice: doc.basePrice,
    reservePrice: doc.reservePrice,
    increment: doc.increment,
    startsAt: doc.startsAt ?? null,
    endsAt: doc.endsAt,
    pausedRemaining: doc.pausedRemaining,
    status: doc.status,
    bids: [...doc.bids].sort((a, b) => a.at - b.at),
    autoBids: doc.autoBids,
    winner: doc.winner,
    invoice: doc.invoice,
    specs: doc.specs,
    extensions: doc.extensions,
  };
}

function mapAuction(
  doc: AuctionDoc,
  isBuilder: boolean,
  ownClientId: string | null,
  now: number,
): Auction {
  const base = toInternalAuction(doc);
  if (!isBuilder) {
    base.reservePrice = 0;
    base.autoBids =
      ownClientId && doc.autoBids[ownClientId] !== undefined
        ? { [ownClientId]: doc.autoBids[ownClientId] }
        : {};
  }

  if (doc.mode === "sealed") {
    const closed = effectiveStatus(base, now) === "Ended" || doc.status === "Reserved";
    if (!isBuilder) {
      base.bids = ownClientId ? base.bids.filter((b) => b.clientId === ownClientId) : [];
    } else if (!closed) {
      // Keep sealed tender amounts hidden from everyone until the countdown closes.
      base.bids = base.bids.map((b) => ({
        clientId: "SEALED",
        name: "Sealed",
        amount: 0,
        at: b.at,
      }));
    }
  }

  return base;
}

async function audit(
  db: Db,
  builderId: string,
  actorUserId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, string | number | boolean> = {},
  actorClientId: string | null = null,
) {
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

async function requireBuilder(db: Db, userId: string): Promise<BuilderDoc> {
  const builder = await db.collection<BuilderDoc>("builders").findOne({ userId });
  if (!builder) throw new Error("Builder access required.");
  return builder;
}

function secureRandom(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return (values[0] ?? 0) / 4294967296;
}

export async function signInWithPassword(
  email: string,
  password: string,
  options?: { expectedRole?: AuthRole; disallowRole?: AuthRole },
) {
  const db = await getMongoDb();
  const normalized = email.trim().toLowerCase();
  let user = await db.collection<UserDoc>("users").findOne({ email: normalized });
  if (!user) {
    const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const client = await db.collection<ClientDoc>("clients").findOne({
      email: new RegExp(`^${escaped}$`, "i"),
      isActivated: true,
    });
    if (client?.userId) {
      user = await db.collection<UserDoc>("users").findOne({ _id: client.userId });
    }
  }
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error("Invalid login credentials");
  }
  if (options?.expectedRole && user.role !== options.expectedRole) {
    throw new Error(
      options.expectedRole === "user"
        ? "This sign-in page is for User Portal accounts."
        : "Invalid login credentials",
    );
  }
  if (options?.disallowRole && user.role === options.disallowRole) {
    throw new Error(
      options.disallowRole === "user"
        ? "Please sign in through the User Portal (/user/login)."
        : "Invalid login credentials",
    );
  }
  const sessionToken = setAuthSessionCookie(user._id, user.role);
  return { ok: true as const, userId: user._id, role: user.role, sessionToken };
}

export async function signOutUser(role?: AuthRole | null) {
  const targetRole = role ?? getAuthUserFromCookie()?.role ?? null;
  if (targetRole) {
    clearAuthSessionCookie(targetRole);
  }
  return { ok: true as const };
}

export async function getAuthStatus(portalHint?: AuthRole | null) {
  const session = getAuthUserFromCookie(portalHint);
  if (!session) {
    return { userId: null, role: null, sessionToken: null };
  }
  const db = await getMongoDb();
  const user = await db
    .collection<UserDoc>("users")
    .findOne({ _id: session.userId }, { projection: { _id: 1, role: 1 } });
  if (!user || user.role !== session.role) {
    return { userId: null, role: null, sessionToken: null };
  }
  return {
    userId: user._id,
    role: user.role,
    sessionToken: issueAuthSessionToken(user._id, user.role),
  };
}

export async function getPublicMarketplaceData(db: Db): Promise<PublicMarketplace> {
  const now = Date.now();
  const [propertyDocs, auctionDocs] = await Promise.all([
    db
      .collection<MarketplacePropertyDoc>("properties")
      .find({ published: true })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray(),
    db
      .collection<AuctionDoc>("auctions")
      .find({ status: { $in: ["Upcoming", "Live", "Paused", "Ended", "Reserved"] } })
      .sort({ createdAt: 1 })
      .toArray(),
  ]);
  return {
    properties: propertyDocs.map(mapMarketplaceProperty),
    auctions: auctionDocs.map((doc) => mapAuction(doc, false, null, now)),
  };
}

export async function getBootstrapData(db: Db, userId: string): Promise<Bootstrap> {
  const [builder, ownClient, ownUserProfile] = await Promise.all([
    db.collection<BuilderDoc>("builders").findOne({ userId }),
    db.collection<ClientDoc>("clients").findOne({ userId }),
    db.collection<UserProfileDoc>("user_profiles").findOne({ userId }),
  ]);

  const paymentGateway = getPaymentGatewayConfig();

  const emptyBootstrap: Bootstrap = {
    session: null,
    clients: [],
    projects: [],
    auctions: [],
    siteVisits: [],
    invoices: [],
    payments: [],
    paymentGateway,
    bidderNames: {},
    userProfile: null,
    builderProperties: [],
    inquiries: [],
    marketplaceUsers: [],
  };

  if (!builder && !ownClient && !ownUserProfile) {
    return emptyBootstrap;
  }

  const now = Date.now();
  let clientDocs: ClientDoc[] = [];
  let projectDocs: ProjectDoc[] = [];
  let auctionDocs: AuctionDoc[] = [];
  let visitDocs: SiteVisitDoc[] = [];
  let invoiceDocs: InvoiceDoc[] = [];
  let paymentDocs: PaymentDoc[] = [];
  let propertyDocs: MarketplacePropertyDoc[] = [];
  let inquiryDocs: PropertyInquiryDoc[] = [];
  let userSummaryDocs: UserProfileDoc[] = [];
  let session: Session;

  if (builder) {
    [
      clientDocs,
      projectDocs,
      auctionDocs,
      visitDocs,
      invoiceDocs,
      paymentDocs,
      propertyDocs,
      inquiryDocs,
      userSummaryDocs,
    ] = await Promise.all([
      db
        .collection<ClientDoc>("clients")
        .find({ builderId: builder._id })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<ProjectDoc>("projects")
        .find({ builderId: builder._id })
        .sort({ createdAt: 1 })
        .toArray(),
      db
        .collection<AuctionDoc>("auctions")
        .find({ builderId: builder._id })
        .sort({ createdAt: 1 })
        .toArray(),
      db
        .collection<SiteVisitDoc>("site_visits")
        .find({ builderId: builder._id })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<InvoiceDoc>("invoices")
        .find({ builderId: builder._id })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<PaymentDoc>("payments")
        .find({ builderId: builder._id })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<MarketplacePropertyDoc>("properties")
        .find({ builderId: builder._id })
        .sort({ updatedAt: -1, createdAt: -1 })
        .toArray(),
      db
        .collection<PropertyInquiryDoc>("property_inquiries")
        .find({ builderId: builder._id })
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection<UserProfileDoc>("user_profiles").find({}).sort({ updatedAt: -1 }).toArray(),
    ]);
    session = { role: "builder", name: builder.name };
  } else if (ownClient?.isActivated) {
    clientDocs = [ownClient];
    [auctionDocs, visitDocs, invoiceDocs, paymentDocs] = await Promise.all([
      db
        .collection<AuctionDoc>("auctions")
        .find({
          builderId: ownClient.builderId,
          status: { $in: ["Upcoming", "Live", "Paused", "Ended", "Reserved"] },
        })
        .sort({ createdAt: 1 })
        .toArray(),
      db
        .collection<SiteVisitDoc>("site_visits")
        .find({ builderId: ownClient.builderId, clientId: ownClient.clientId })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<InvoiceDoc>("invoices")
        .find({ builderId: ownClient.builderId, clientId: ownClient.clientId })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<PaymentDoc>("payments")
        .find({ builderId: ownClient.builderId, clientId: ownClient.clientId })
        .sort({ createdAt: -1 })
        .toArray(),
    ]);
    const auctionProjectSlugs = auctionDocs.map((a) => a.projectSlug);
    projectDocs = await db
      .collection<ProjectDoc>("projects")
      .find({
        builderId: ownClient.builderId,
        $or: [{ clientId: ownClient.clientId }, { slug: { $in: auctionProjectSlugs } }],
      })
      .sort({ createdAt: 1 })
      .toArray();
    session = { role: "client", clientId: ownClient.clientId };
  } else if (ownUserProfile) {
    // Users can browse public auctions, manage their own visits/inquiries, and never access builder/client private records.
    [auctionDocs, visitDocs, inquiryDocs] = await Promise.all([
      db
        .collection<AuctionDoc>("auctions")
        .find({
          status: { $in: ["Upcoming", "Live", "Paused", "Ended", "Reserved"] },
        })
        .sort({ createdAt: 1 })
        .toArray(),
      db
        .collection<SiteVisitDoc>("site_visits")
        .find({ clientId: ownUserProfile.bidderRef })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<PropertyInquiryDoc>("property_inquiries")
        .find({ userId: ownUserProfile.userId })
        .sort({ createdAt: -1 })
        .toArray(),
    ]);
    session = {
      role: "user",
      userId: ownUserProfile.userId,
      name: ownUserProfile.name,
      bidderRef: ownUserProfile.bidderRef,
    };
  } else {
    return emptyBootstrap;
  }

  const isBuilder = Boolean(builder);
  const ownBidderRef = ownClient?.clientId ?? ownUserProfile?.bidderRef ?? null;
  const clients = clientDocs.map(mapClient);
  const projects = projectDocs.map(mapProject);
  const auctions = auctionDocs.map((doc) => mapAuction(doc, isBuilder, ownBidderRef, now));
  const siteVisits = visitDocs.map(mapSiteVisit);
  const invoices = invoiceDocs.map((doc) => mapInvoice(doc));
  const payments = paymentDocs.map((doc) => mapPayment(doc));
  const builderProperties = propertyDocs.map(mapMarketplaceProperty);
  const inquiries = inquiryDocs.map(mapPropertyInquiry);
  const marketplaceUsers = isBuilder ? userSummaryDocs.map(mapUserSummaryForBuilder) : [];

  const bidderNames: Record<string, string> = {};
  for (const c of clients) bidderNames[c.clientId] = c.name;
  for (const u of userSummaryDocs) bidderNames[u.bidderRef] = u.name;
  if (ownUserProfile) bidderNames[ownUserProfile.bidderRef] = ownUserProfile.name;
  for (const a of auctions) {
    for (const b of a.bids) {
      if (b.clientId !== "SEALED") bidderNames[b.clientId] = b.name;
    }
  }

  return {
    session,
    clients,
    projects,
    auctions,
    siteVisits,
    invoices,
    payments,
    paymentGateway,
    bidderNames,
    userProfile: ownUserProfile ? mapUserProfile(ownUserProfile) : null,
    builderProperties,
    inquiries,
    marketplaceUsers,
  };
}

export async function registerClient(
  db: Db,
  userId: string,
  input: { name: string; phone: string; email: string; type: ClientType },
): Promise<Client> {
  const builder = await requireBuilder(db, userId);
  if (!input.name.trim() || !input.phone.trim() || !input.email.includes("@")) {
    throw new Error("Enter valid client details.");
  }
  const existing = await db
    .collection<ClientDoc>("clients")
    .find({ builderId: builder._id }, { projection: { clientId: 1 } })
    .toArray();
  const ids = existing.map((c) => c.clientId);
  const clientId = generateClientId(ids, new Date().getFullYear(), secureRandom);
  const activationCode = generateActivationCode(secureRandom);

  const doc: ClientDoc = {
    _id: randomUUID(),
    builderId: builder._id,
    userId: null,
    clientId,
    activationCode,
    isActivated: false,
    emdVerified: false,
    permissions: { bid: true, view_own_projects: true },
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    type: input.type,
    createdAt: new Date().toISOString().slice(0, 10),
  };

  await db.collection<ClientDoc>("clients").insertOne(doc);
  await audit(db, builder._id, userId, "client.registered", "client", doc._id, { clientId });
  return mapClient(doc);
}

export async function setClientEmd(db: Db, userId: string, clientId: string, verified: boolean) {
  const builder = await requireBuilder(db, userId);
  const client = await db.collection<ClientDoc>("clients").findOne({
    builderId: builder._id,
    clientId,
  });
  if (!client) throw new Error("The requested record was not found.");

  await db
    .collection<ClientDoc>("clients")
    .updateOne({ _id: client._id }, { $set: { emdVerified: verified } });
  await audit(
    db,
    builder._id,
    userId,
    verified ? "client.emd_verified" : "client.emd_unverified",
    "client",
    client._id,
    { clientId },
  );
  return { ok: true };
}

export async function activateClientAccount(clientId: string, code: string, password: string) {
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  const db = await getMongoDb();
  const normalizedId = clientId.trim().toUpperCase();
  const client = await db.collection<ClientDoc>("clients").findOne({ clientId: normalizedId });
  if (!client) throw new Error("No client found with that Client ID.");
  if (client.isActivated) throw new Error("This Client ID is already activated. Please log in.");
  if (client.activationCode !== code.trim()) throw new Error("Activation code is incorrect.");

  const email = clientAuthEmail(client.clientId);
  const passwordHash = hashPassword(password);
  const existingUser = await db.collection<UserDoc>("users").findOne({ email });
  let userId: string;
  if (existingUser) {
    userId = existingUser._id;
    await db
      .collection<UserDoc>("users")
      .updateOne({ _id: userId }, { $set: { passwordHash, role: "client" } });
  } else {
    userId = randomUUID();
    await db.collection<UserDoc>("users").insertOne({
      _id: userId,
      email,
      passwordHash,
      role: "client",
      createdAt: new Date().toISOString(),
    });
  }

  await db
    .collection<ClientDoc>("clients")
    .updateOne({ _id: client._id }, { $set: { userId, isActivated: true } });
  await audit(
    db,
    client.builderId,
    userId,
    "client.activated",
    "client",
    client._id,
    {
      clientId: client.clientId,
    },
    client._id,
  );
  return { ok: true, clientId: client.clientId };
}

/** Provision a new builder auth user and builder profile in MongoDB. */
export async function registerBuilderAccount(name: string, email: string, password: string) {
  const valid = validateBuilderSignup(name, email, password);
  if (!valid.ok) throw new Error(valid.error);
  const db = await getMongoDb();

  const [existingBuilder, existingUser] = await Promise.all([
    db.collection<BuilderDoc>("builders").findOne({ email: valid.email }),
    db.collection<UserDoc>("users").findOne({ email: valid.email }),
  ]);
  if (existingBuilder) {
    throw new Error("A builder account with this email already exists. Please log in.");
  }
  if (existingUser) {
    throw new Error("An account with this email already exists. Please log in.");
  }

  const nowIso = new Date().toISOString();
  const userId = randomUUID();
  const builderId = randomUUID();

  await db.collection<UserDoc>("users").insertOne({
    _id: userId,
    email: valid.email,
    passwordHash: hashPassword(valid.password),
    role: "builder",
    createdAt: nowIso,
  });

  try {
    await db.collection<BuilderDoc>("builders").insertOne({
      _id: builderId,
      userId,
      name: valid.name,
      email: valid.email,
      createdAt: nowIso,
    });
    await audit(db, builderId, userId, "builder.registered", "builder", builderId, {
      email: valid.email,
    });
    return { ok: true as const, email: valid.email, name: valid.name };
  } catch (error) {
    await db.collection<UserDoc>("users").deleteOne({ _id: userId });
    throw error;
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export interface LocationFieldsInput {
  location: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
}

export interface CreateProjectInput extends LocationFieldsInput {
  name: string;
  kind: "custom" | "spec";
  clientId: string | null;
  baseBudget: number;
  plannedHandover: string;
}

export interface UpdateProjectLocationInput extends LocationFieldsInput {
  projectId: string;
}

function normalizeLocationFields(input: LocationFieldsInput) {
  const formattedAddress = input.formattedAddress?.trim() || null;
  const location = input.location.trim() || formattedAddress || "";
  if (!location) {
    throw new Error("Enter a project location or address.");
  }

  const hasLat = input.lat !== undefined && input.lat !== null;
  const hasLng = input.lng !== undefined && input.lng !== null;
  if (hasLat !== hasLng) {
    throw new Error("Latitude and longitude must both be provided.");
  }

  let lat: number | null = null;
  let lng: number | null = null;
  if (hasLat && hasLng) {
    if (
      typeof input.lat !== "number" ||
      typeof input.lng !== "number" ||
      !Number.isFinite(input.lat) ||
      !Number.isFinite(input.lng) ||
      input.lat < -90 ||
      input.lat > 90 ||
      input.lng < -180 ||
      input.lng > 180
    ) {
      throw new Error("Invalid site coordinates.");
    }
    lat = Number(input.lat.toFixed(7));
    lng = Number(input.lng.toFixed(7));
  }

  const placeId = input.placeId?.trim() || null;
  return { location, formattedAddress: formattedAddress ?? location, lat, lng, placeId };
}

/** Optional server-side Google Geocoding API helper using server-only GOOGLE_MAPS_API_KEY. */
export async function geocodeAddressServer(address: string): Promise<{
  configured: boolean;
  result: { formattedAddress: string; lat: number; lng: number; placeId: string | null } | null;
}> {
  const apiKey = process.env["GOOGLE_MAPS_API_KEY"]?.trim();
  if (!apiKey) {
    return { configured: false, result: null };
  }
  const query = address.trim();
  if (!query) return { configured: true, result: null };

  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", query);
  url.searchParams.set("key", apiKey);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error("Google Geocoding service failed.");
  }
  const payload = (await response.json()) as {
    status: string;
    results?: Array<{
      formatted_address?: string;
      place_id?: string;
      geometry?: { location?: { lat?: number; lng?: number } };
    }>;
  };

  if (payload.status !== "OK" || !payload.results?.length) {
    return { configured: true, result: null };
  }
  const top = payload.results[0];
  const lat = top?.geometry?.location?.lat;
  const lng = top?.geometry?.location?.lng;
  if (!top || typeof lat !== "number" || typeof lng !== "number") {
    return { configured: true, result: null };
  }

  return {
    configured: true,
    result: {
      formattedAddress: top.formatted_address ?? query,
      lat,
      lng,
      placeId: top.place_id ?? null,
    },
  };
}

/** Create a new construction project owned by the authenticated builder. */
export async function createProject(
  db: Db,
  userId: string,
  input: CreateProjectInput,
): Promise<Project> {
  const builder = await requireBuilder(db, userId);
  const name = input.name.trim();
  if (!name) {
    throw new Error("Enter a project name.");
  }
  let loc = normalizeLocationFields(input);
  if (loc.lat === null && loc.lng === null) {
    try {
      const geocoded = await geocodeAddressServer(loc.location);
      if (geocoded.result) {
        loc = {
          location: loc.location,
          formattedAddress: geocoded.result.formattedAddress,
          lat: geocoded.result.lat,
          lng: geocoded.result.lng,
          placeId: loc.placeId ?? geocoded.result.placeId,
        };
      }
    } catch {
      // Keep manual address gracefully if server geocoding fails or is unavailable.
    }
  }
  if (!Number.isFinite(input.baseBudget) || input.baseBudget <= 0) {
    throw new Error("Enter a valid base budget greater than zero.");
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.plannedHandover) ||
    Number.isNaN(Date.parse(input.plannedHandover))
  ) {
    throw new Error("Enter a valid planned handover date.");
  }

  let clientId: string | null = null;
  if (input.kind === "custom" && input.clientId?.trim()) {
    const client = await db.collection<ClientDoc>("clients").findOne({
      builderId: builder._id,
      clientId: input.clientId.trim(),
    });
    if (!client) throw new Error("Selected client was not found.");
    clientId = client.clientId;
  }

  const existingProjects = await db
    .collection<ProjectDoc>("projects")
    .find({}, { projection: { slug: 1 } })
    .toArray();
  const slug = generateProjectSlug(
    name,
    existingProjects.map((p) => p.slug),
  );
  const today = new Date().toISOString().slice(0, 10);
  const doc: ProjectDoc = {
    _id: randomUUID(),
    builderId: builder._id,
    clientId,
    slug,
    name,
    kind: input.kind,
    location: loc.location,
    formattedAddress: loc.formattedAddress,
    lat: loc.lat,
    lng: loc.lng,
    placeId: loc.placeId,
    baseBudget: Math.round(input.baseBudget),
    plannedHandover: input.plannedHandover,
    status: "Under Construction",
    passportId: null,
    phases: createDefaultPhases(today, input.plannedHandover),
    logs: [],
    changeOrders: [],
    selections: { ...DEFAULT_SELECTIONS },
    snags: [],
    createdAt: new Date().toISOString(),
  };

  await db.collection<ProjectDoc>("projects").insertOne(doc);
  await audit(db, builder._id, userId, "project.created", "project", doc._id, {
    slug: doc.slug,
    kind: doc.kind,
    hasCoordinates: doc.lat !== null && doc.lng !== null,
  });
  return mapProject(doc);
}

/** Assign or unassign a client to an existing custom construction project (builder-only). */
export async function assignProjectClient(
  db: Db,
  userId: string,
  projectId: string,
  clientId: string | null,
): Promise<Project> {
  const builder = await requireBuilder(db, userId);
  const projectDoc = await db.collection<ProjectDoc>("projects").findOne({
    slug: projectId.trim(),
    builderId: builder._id,
  });
  if (!projectDoc) throw new Error("The requested project was not found.");
  if (projectDoc.kind !== "custom") {
    throw new Error("Only custom build projects can be assigned to a client.");
  }

  let normalizedClientId: string | null = null;
  if (clientId && clientId.trim()) {
    const client = await db.collection<ClientDoc>("clients").findOne({
      builderId: builder._id,
      clientId: clientId.trim(),
    });
    if (!client) throw new Error("Selected client was not found.");
    normalizedClientId = client.clientId;
  }

  await db
    .collection<ProjectDoc>("projects")
    .updateOne({ _id: projectDoc._id }, { $set: { clientId: normalizedClientId } });
  await audit(db, builder._id, userId, "project.client_assigned", "project", projectDoc._id, {
    slug: projectDoc.slug,
    clientId: normalizedClientId ?? "unassigned",
  });

  const updated = await db.collection<ProjectDoc>("projects").findOne({ _id: projectDoc._id });
  return mapProject(updated!);
}

/** Update a project's construction site location (builder-only, synced to linked auctions and visits). */
export async function updateProjectLocation(
  db: Db,
  userId: string,
  input: UpdateProjectLocationInput,
): Promise<Project> {
  const builder = await requireBuilder(db, userId);
  const projectDoc = await db.collection<ProjectDoc>("projects").findOne({
    slug: input.projectId,
    builderId: builder._id,
  });
  if (!projectDoc) throw new Error("The requested project was not found.");

  const loc = normalizeLocationFields(input);
  await Promise.all([
    db.collection<ProjectDoc>("projects").updateOne(
      { _id: projectDoc._id },
      {
        $set: {
          location: loc.location,
          formattedAddress: loc.formattedAddress,
          lat: loc.lat,
          lng: loc.lng,
          placeId: loc.placeId,
        },
      },
    ),
    db.collection<AuctionDoc>("auctions").updateMany(
      { projectSlug: projectDoc.slug, builderId: builder._id },
      {
        $set: {
          location: loc.location,
          formattedAddress: loc.formattedAddress,
          lat: loc.lat,
          lng: loc.lng,
          placeId: loc.placeId,
        },
      },
    ),
    db.collection<SiteVisitDoc>("site_visits").updateMany(
      { projectSlug: projectDoc.slug, builderId: builder._id },
      {
        $set: {
          location: loc.location,
          formattedAddress: loc.formattedAddress,
          lat: loc.lat,
          lng: loc.lng,
          placeId: loc.placeId,
        },
      },
    ),
  ]);

  await audit(db, builder._id, userId, "project.location_updated", "project", projectDoc._id, {
    slug: projectDoc.slug,
    hasCoordinates: loc.lat !== null && loc.lng !== null,
  });

  const updated = await db.collection<ProjectDoc>("projects").findOne({ _id: projectDoc._id });
  return mapProject(updated!);
}

export async function syncProject(db: Db, userId: string, input: Project) {
  const projectDoc = await db.collection<ProjectDoc>("projects").findOne({ slug: input.id });
  if (!projectDoc) throw new Error("The requested record was not found.");

  const [builder, client] = await Promise.all([
    db.collection<BuilderDoc>("builders").findOne({ userId }),
    db.collection<ClientDoc>("clients").findOne({ userId }),
  ]);

  const isBuilder = Boolean(builder && projectDoc.builderId === builder._id);
  const isClient = Boolean(client?.isActivated && projectDoc.clientId === client.clientId);
  if (!isBuilder && !isClient) throw new Error("You cannot edit this project.");

  const current = mapProject(projectDoc);
  const baseKeys = [
    "id",
    "name",
    "kind",
    "clientId",
    "location",
    "formattedAddress",
    "lat",
    "lng",
    "placeId",
    "baseBudget",
    "plannedHandover",
    "passportId",
  ] as const;
  for (const key of baseKeys) {
    if (!same(input[key] ?? null, current[key] ?? null)) {
      throw new Error("Project contract details cannot be changed here.");
    }
  }
  if ((input.image ?? null) !== (current.image ?? null)) {
    throw new Error("Project images cannot be changed here.");
  }

  if (isBuilder) {
    if (!same(input.selections, current.selections)) {
      throw new Error("Only the assigned client can change finish selections.");
    }
    if (input.phases.length !== current.phases.length) {
      throw new Error("Construction phases cannot be added or removed.");
    }
    for (let i = 0; i < current.phases.length; i++) {
      const before = current.phases[i];
      const after = input.phases[i];
      if (
        !before ||
        !after ||
        before.name !== after.name ||
        before.plannedStart !== after.plannedStart ||
        before.plannedEnd !== after.plannedEnd
      ) {
        throw new Error("Planned milestones cannot be changed here.");
      }
      if (after.percent < 0 || after.percent > 100) {
        throw new Error("Milestone progress must be between 0 and 100.");
      }
    }
    const currentLogs = new Map(current.logs.map((l) => [l.id, l]));
    for (const log of input.logs) {
      if (currentLogs.has(log.id) && !same(log, currentLogs.get(log.id))) {
        throw new Error("Posted site logs cannot be edited.");
      }
    }
    const currentOrders = new Map(current.changeOrders.map((c) => [c.id, c]));
    for (const order of input.changeOrders) {
      const old = currentOrders.get(order.id);
      if (old ? !same(order, old) : order.status !== "Pending") {
        throw new Error("Existing change orders require client approval.");
      }
    }
    const currentSnags = new Map(current.snags.map((s) => [s.id, s]));
    if (input.snags.length !== current.snags.length) {
      throw new Error("Builders can only resolve existing snags.");
    }
    for (const snag of input.snags) {
      const old = currentSnags.get(snag.id);
      if (!old || !same({ ...snag, resolved: old.resolved }, old)) {
        throw new Error("Only snag resolution can be changed.");
      }
    }
    const expectedStatus =
      current.status === "Released for Bid" || current.status === "Reserved"
        ? current.status
        : overallProgress(input) === 100
          ? "Completed"
          : "Under Construction";
    if (input.status !== expectedStatus) {
      throw new Error("Project status does not match milestone progress.");
    }

    await db.collection<ProjectDoc>("projects").updateOne(
      { _id: projectDoc._id },
      {
        $set: {
          phases: input.phases,
          logs: input.logs,
          changeOrders: input.changeOrders.map((c) =>
            currentOrders.has(c.id) ? c : { ...c, status: "Pending" as const },
          ),
          snags: input.snags,
          status: input.status,
        },
      },
    );
  } else if (client) {
    if (
      !same(input.phases, current.phases) ||
      !same(input.logs, current.logs) ||
      input.status !== current.status
    ) {
      throw new Error("Clients cannot edit construction progress or site logs.");
    }
    for (const [category, option] of Object.entries(input.selections)) {
      const cat = FINISH_CATALOG.find((c) => c.id === category);
      if (!cat || !cat.options.some((o) => o.id === option)) {
        throw new Error("Unknown finish selection.");
      }
    }
    for (const [category, option] of Object.entries(current.selections)) {
      if (input.selections[category] !== option && !FINISH_CATALOG.some((c) => c.id === category)) {
        throw new Error("Unknown finish category.");
      }
    }
    const currentOrders = new Map(current.changeOrders.map((c) => [c.id, c]));
    if (input.changeOrders.length !== current.changeOrders.length) {
      throw new Error("Clients cannot create or delete change orders.");
    }
    const nextOrders = input.changeOrders.map((order) => {
      const old = currentOrders.get(order.id);
      if (!old) throw new Error("Change order not found.");
      const approval =
        old.status === "Pending" &&
        order.status === "Approved" &&
        order.signedBy === client.clientId &&
        Boolean(order.signedAt);
      if (
        !same(
          { ...order, status: old.status, signedBy: old.signedBy, signedAt: old.signedAt },
          old,
        ) ||
        (old.status !== order.status && !approval)
      ) {
        throw new Error("Only pending change orders can be e-signed by the assigned client.");
      }
      if (old.status !== order.status) {
        return {
          ...old,
          status: "Approved" as const,
          signedBy: client.clientId,
          signedAt: order.signedAt ?? new Date().toISOString().slice(0, 10),
        };
      }
      return old;
    });

    const currentSnags = new Map(current.snags.map((s) => [s.id, s]));
    for (const snag of input.snags) {
      if (currentSnags.has(snag.id) && !same(snag, currentSnags.get(snag.id))) {
        throw new Error("Only builders can resolve snags.");
      }
    }
    const newSnags = input.snags.filter((s) => !currentSnags.has(s.id));
    if (newSnags.some((s) => s.resolved)) {
      throw new Error("New snags must be unresolved.");
    }

    await db.collection<ProjectDoc>("projects").updateOne(
      { _id: projectDoc._id },
      {
        $set: {
          selections: input.selections,
          changeOrders: nextOrders,
          snags: [...current.snags, ...newSnags.map((s) => ({ ...s, resolved: false }))],
        },
      },
    );
  }

  await audit(
    db,
    projectDoc.builderId,
    userId,
    isBuilder ? "project.builder_updated" : "project.client_updated",
    "project",
    projectDoc._id,
    { role: isBuilder ? "builder" : "client" },
    client?._id ?? null,
  );
  return { ok: true };
}

export async function launchAuction(
  db: Db,
  userId: string,
  input: {
    projectId: string;
    mode: AuctionMode;
    basePrice: number;
    reservePrice: number;
    increment: number;
    durationMs: number;
    startsAt?: number | null;
  },
) {
  const builder = await requireBuilder(db, userId);
  const projectDoc = await db.collection<ProjectDoc>("projects").findOne({
    slug: input.projectId,
    builderId: builder._id,
  });
  if (!projectDoc) throw new Error("The requested record was not found.");

  const project = mapProject(projectDoc);
  if (!canRelease(project)) {
    throw new Error("Only a completed spec home that is not already released can be auctioned.");
  }
  if (
    input.basePrice <= 0 ||
    input.reservePrice < input.basePrice ||
    input.increment <= 0 ||
    input.durationMs <= 0
  ) {
    throw new Error("Enter valid prices and a countdown longer than zero.");
  }

  const now = Date.now();
  const isUpcoming = typeof input.startsAt === "number" && input.startsAt > now + 5000;
  const startsAt = isUpcoming ? input.startsAt! : null;
  const endsAt = (startsAt ?? now) + input.durationMs;

  const passportId = `CP-${project.id.toUpperCase()}-${new Date().getFullYear()}`;
  const auctionId = randomUUID();
  const doc: AuctionDoc = {
    _id: auctionId,
    projectSlug: project.id,
    builderId: builder._id,
    title: project.name,
    location: project.location,
    formattedAddress: project.formattedAddress ?? null,
    lat: project.lat ?? null,
    lng: project.lng ?? null,
    placeId: project.placeId ?? null,
    image: project.image ?? horizonImage.url,
    mode: input.mode,
    basePrice: input.basePrice,
    reservePrice: input.reservePrice,
    increment: input.increment,
    startsAt,
    endsAt,
    pausedRemaining: null,
    status: isUpcoming ? "Upcoming" : "Live",
    extensions: 0,
    specs: STANDARD_SPECS,
    bids: [],
    autoBids: {},
    winner: null,
    invoice: null,
    createdAt: new Date().toISOString(),
  };

  await db.collection<AuctionDoc>("auctions").insertOne(doc);
  await Promise.all([
    db
      .collection<ProjectDoc>("projects")
      .updateOne({ _id: projectDoc._id }, { $set: { status: "Released for Bid", passportId } }),
    db.collection<MarketplacePropertyDoc>("properties").updateMany(
      { builderId: builder._id, projectId: project.id },
      {
        $set: {
          auctionId,
          availability: isUpcoming ? "Upcoming Auction" : "Auction Live",
          updatedAt: new Date().toISOString(),
        },
      },
    ),
  ]);
  await audit(db, builder._id, userId, "auction.launched", "auction", auctionId, {
    projectId: project.id,
  });
  return { auctionId };
}

async function getAuctionClientDirectory(db: Db, builderId: string) {
  const [clients, users] = await Promise.all([
    db.collection<ClientDoc>("clients").find({ builderId }).toArray(),
    db.collection<UserProfileDoc>("user_profiles").find({}).toArray(),
  ]);
  const names: Record<string, string> = {};
  const verifiedIds = new Set<string>();
  for (const c of clients) {
    names[c.clientId] = c.name;
    if (c.isActivated && c.emdVerified && c.permissions.bid !== false) {
      verifiedIds.add(c.clientId);
    }
  }
  for (const u of users) {
    names[u.bidderRef] = u.name;
    if (isUserAuctionEligible(u)) {
      verifiedIds.add(u.bidderRef);
    }
  }
  return { names, verifiedIds };
}

async function resolveAuctionBidder(db: Db, userId: string, auctionDoc: AuctionDoc) {
  const client = await db.collection<ClientDoc>("clients").findOne({ userId, isActivated: true });
  if (client) {
    if (!client.emdVerified || client.permissions.bid === false) {
      throw new Error("Your EMD is not verified for bidding.");
    }
    if (auctionDoc.builderId !== client.builderId) {
      throw new Error("This auction is not accepting bids.");
    }
    return {
      bidderRef: client.clientId,
      name: client.name,
      actorClientId: client._id,
      emdVerified: client.emdVerified,
    };
  }

  const userProfile = await db.collection<UserProfileDoc>("user_profiles").findOne({ userId });
  if (!userProfile) {
    throw new Error("Verified account required to place bids.");
  }
  if (!isUserAuctionEligible(userProfile)) {
    throw new Error(
      "Additional KYC verification and EMD auction eligibility are required before bidding.",
    );
  }
  return {
    bidderRef: userProfile.bidderRef,
    name: userProfile.name,
    actorClientId: userProfile._id,
    emdVerified: true,
  };
}

export async function placeBidForUser(
  db: Db,
  userId: string,
  auctionId: string,
  amount: number,
): Promise<BidActionResult> {
  const auctionDoc = await db.collection<AuctionDoc>("auctions").findOne({ _id: auctionId });
  if (!auctionDoc) {
    throw new Error("This auction is not accepting bids.");
  }

  const bidder = await resolveAuctionBidder(db, userId, auctionDoc);
  const { names, verifiedIds } = await getAuctionClientDirectory(db, auctionDoc.builderId);
  const fullAuction = toInternalAuction(auctionDoc);
  // Only honor auto-bids belonging to active, EMD-verified clients or eligible users.
  const filteredAutoBids = Object.fromEntries(
    Object.entries(auctionDoc.autoBids).filter(([cid]) => verifiedIds.has(cid)),
  );
  const now = Date.now();
  const res = applyLiveOrSealedBid(
    { ...fullAuction, autoBids: filteredAutoBids },
    { clientId: bidder.bidderRef, name: bidder.name, emdVerified: bidder.emdVerified },
    amount,
    now,
    names,
  );
  if (!res.ok) throw new Error(res.error);

  await db.collection<AuctionDoc>("auctions").updateOne(
    { _id: auctionDoc._id },
    {
      $set: {
        bids: res.auction.bids,
        endsAt: res.auction.endsAt,
        extensions: res.auction.extensions,
      },
    },
  );
  await audit(
    db,
    auctionDoc.builderId,
    userId,
    "bid.placed",
    "auction",
    auctionId,
    { amount },
    bidder.actorClientId,
  );

  const lead = highestBid(res.auction);
  return {
    ...(auctionDoc.mode === "live" && lead
      ? { highestClientRef: lead.clientId, highestAmount: lead.amount }
      : {}),
    endsAt: new Date(res.auction.endsAt).toISOString(),
    extensions: res.auction.extensions,
  };
}

export async function setAutoBidForUser(
  db: Db,
  userId: string,
  auctionId: string,
  max: number,
): Promise<BidActionResult> {
  const auctionDoc = await db.collection<AuctionDoc>("auctions").findOne({ _id: auctionId });
  if (!auctionDoc || auctionDoc.mode !== "live") {
    throw new Error("Auto-bid is unavailable for this auction.");
  }

  const bidder = await resolveAuctionBidder(db, userId, auctionDoc);
  const { names, verifiedIds } = await getAuctionClientDirectory(db, auctionDoc.builderId);
  const fullAuction = toInternalAuction(auctionDoc);
  const filteredAutoBids = Object.fromEntries(
    Object.entries(auctionDoc.autoBids).filter(([cid]) => verifiedIds.has(cid)),
  );
  const now = Date.now();
  const res = applyAutoBid(
    { ...fullAuction, autoBids: filteredAutoBids },
    { clientId: bidder.bidderRef, name: bidder.name, emdVerified: bidder.emdVerified },
    max,
    now,
    names,
  );
  if (!res.ok) throw new Error(res.error);

  await db.collection<AuctionDoc>("auctions").updateOne(
    { _id: auctionDoc._id },
    {
      $set: {
        autoBids: { ...auctionDoc.autoBids, [bidder.bidderRef]: max },
        bids: res.auction.bids,
        endsAt: res.auction.endsAt,
        extensions: res.auction.extensions,
      },
    },
  );
  await audit(
    db,
    auctionDoc.builderId,
    userId,
    "auto_bid.set",
    "auction",
    auctionId,
    {},
    bidder.actorClientId,
  );

  const lead = highestBid(res.auction);
  return {
    ...(lead ? { highestClientRef: lead.clientId, highestAmount: lead.amount } : {}),
    endsAt: new Date(res.auction.endsAt).toISOString(),
    extensions: res.auction.extensions,
  };
}

export async function controlAuctionForBuilder(
  db: Db,
  userId: string,
  auctionId: string,
  action: "pause" | "resume" | "extend" | "accept",
  extensionMs = 0,
) {
  const builder = await requireBuilder(db, userId);
  const auctionDoc = await db.collection<AuctionDoc>("auctions").findOne({
    _id: auctionId,
    builderId: builder._id,
  });
  if (!auctionDoc) throw new Error("Auction not found.");
  if (auctionDoc.status === "Reserved") throw new Error("This home is already reserved.");

  const now = Date.now();
  const fullAuction = toInternalAuction(auctionDoc);
  let next: Auction;

  if (action === "pause" && effectiveStatus(fullAuction, now) === "Live") {
    next = pauseAuction(fullAuction, now);
  } else if (action === "resume" && fullAuction.status === "Paused") {
    next = resumeAuction(fullAuction, now);
  } else if (action === "resume" && effectiveStatus(fullAuction, now) === "Upcoming") {
    const duration = Math.max(60000, fullAuction.endsAt - (fullAuction.startsAt ?? now));
    next = { ...fullAuction, status: "Live", startsAt: null, endsAt: now + duration };
  } else if (action === "extend" && extensionMs > 0) {
    next = extendAuction(fullAuction, extensionMs, now);
  } else if (action === "accept") {
    if (fullAuction.mode === "sealed" && effectiveStatus(fullAuction, now) !== "Ended") {
      throw new Error("Sealed tenders open after the countdown ends.");
    }
    const lead = highestBid(fullAuction);
    if (!lead || !reserveMet(fullAuction)) {
      throw new Error("The reserve price has not been met.");
    }
    next = acceptWinningBid(fullAuction, now);
    await Promise.all([
      db
        .collection<ProjectDoc>("projects")
        .updateOne(
          { slug: auctionDoc.projectSlug, builderId: builder._id },
          { $set: { status: "Reserved" } },
        ),
      db.collection<MarketplacePropertyDoc>("properties").updateMany(
        {
          builderId: builder._id,
          $or: [{ auctionId: auctionDoc._id }, { projectId: auctionDoc.projectSlug }],
        },
        { $set: { availability: "Reserved", updatedAt: new Date().toISOString() } },
      ),
    ]);
  } else {
    throw new Error("Unsupported auction action.");
  }

  await db.collection<AuctionDoc>("auctions").updateOne(
    { _id: auctionDoc._id },
    {
      $set: {
        status: next.status,
        startsAt: next.startsAt ?? null,
        endsAt: next.endsAt,
        pausedRemaining: next.pausedRemaining,
        winner: next.winner,
        invoice: next.invoice,
      },
    },
  );
  if (action === "resume") {
    await db
      .collection<MarketplacePropertyDoc>("properties")
      .updateMany(
        { builderId: builder._id, auctionId: auctionDoc._id },
        { $set: { availability: "Auction Live", updatedAt: new Date().toISOString() } },
      );
  }
  await audit(db, builder._id, userId, `auction.${action}`, "auction", auctionId, {});
  return { ok: true };
}

export async function requestSiteVisit(
  db: Db,
  userId: string,
  input: RequestSiteVisitInput,
): Promise<SiteVisit> {
  const validationError = validateSiteVisitInput(input);
  if (validationError) throw new Error(validationError);

  const [client, userProfile] = await Promise.all([
    db.collection<ClientDoc>("clients").findOne({ userId, isActivated: true }),
    db.collection<UserProfileDoc>("user_profiles").findOne({ userId }),
  ]);

  if (!client && !userProfile) throw new Error("Sign in as a client or user to request a visit.");

  const nowIso = new Date().toISOString();

  if (client) {
    const projectDoc = await db.collection<ProjectDoc>("projects").findOne({
      slug: input.projectId.trim(),
      builderId: client.builderId,
    });
    if (!projectDoc) throw new Error("The requested property was not found.");

    const auctionDoc = input.auctionId
      ? await db.collection<AuctionDoc>("auctions").findOne({
          _id: input.auctionId,
          builderId: client.builderId,
          projectSlug: projectDoc.slug,
        })
      : await db.collection<AuctionDoc>("auctions").findOne({
          builderId: client.builderId,
          projectSlug: projectDoc.slug,
          status: { $in: ["Upcoming", "Live", "Paused", "Ended", "Reserved"] },
        });

    const isOwnProject = projectDoc.clientId === client.clientId;
    if (!isOwnProject && !auctionDoc) {
      throw new Error("You do not have access to schedule a visit for this property.");
    }

    const doc: SiteVisitDoc = {
      _id: randomUUID(),
      builderId: client.builderId,
      projectSlug: projectDoc.slug,
      projectName: projectDoc.name,
      auctionId: auctionDoc?._id ?? null,
      clientId: client.clientId,
      clientName: client.name,
      location: projectDoc.location,
      formattedAddress: projectDoc.formattedAddress ?? null,
      lat: projectDoc.lat ?? null,
      lng: projectDoc.lng ?? null,
      placeId: projectDoc.placeId ?? null,
      requestedDate: input.requestedDate,
      requestedTime: input.requestedTime,
      scheduledDate: input.requestedDate,
      scheduledTime: input.requestedTime,
      purpose: input.purpose.trim(),
      notes: (input.notes ?? "").trim(),
      builderNote: null,
      status: "Pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.collection<SiteVisitDoc>("site_visits").insertOne(doc);
    await audit(
      db,
      client.builderId,
      userId,
      "site_visit.requested",
      "site_visit",
      doc._id,
      { projectId: projectDoc.slug, date: doc.requestedDate },
      client._id,
    );
    return mapSiteVisit(doc);
  }

  // General User: can only request site visits on published marketplace properties or public auctions
  const slugOrId = input.projectId.trim();
  const [propertyDoc, auctionDoc] = await Promise.all([
    db
      .collection<MarketplacePropertyDoc>("properties")
      .findOne({ slug: slugOrId, published: true }),
    input.auctionId
      ? db.collection<AuctionDoc>("auctions").findOne({ _id: input.auctionId })
      : db.collection<AuctionDoc>("auctions").findOne({ projectSlug: slugOrId }),
  ]);

  if (!propertyDoc && !auctionDoc) {
    throw new Error("This property is not publicly available for site visits.");
  }

  const builderId = propertyDoc?.builderId ?? auctionDoc!.builderId;
  const doc: SiteVisitDoc = {
    _id: randomUUID(),
    builderId,
    projectSlug: propertyDoc?.slug ?? auctionDoc!.projectSlug,
    projectName: propertyDoc?.title ?? auctionDoc!.title,
    auctionId: auctionDoc?._id ?? propertyDoc?.auctionId ?? null,
    clientId: userProfile!.bidderRef,
    clientName: userProfile!.name,
    location: propertyDoc?.location ?? auctionDoc!.location,
    formattedAddress: propertyDoc?.formattedAddress ?? auctionDoc?.formattedAddress ?? null,
    lat: propertyDoc?.lat ?? auctionDoc?.lat ?? null,
    lng: propertyDoc?.lng ?? auctionDoc?.lng ?? null,
    placeId: propertyDoc?.placeId ?? auctionDoc?.placeId ?? null,
    requestedDate: input.requestedDate,
    requestedTime: input.requestedTime,
    scheduledDate: input.requestedDate,
    scheduledTime: input.requestedTime,
    purpose: input.purpose.trim(),
    notes: (input.notes ?? "").trim(),
    builderNote: null,
    status: "Pending",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await db.collection<SiteVisitDoc>("site_visits").insertOne(doc);
  await audit(
    db,
    builderId,
    userId,
    "site_visit.requested",
    "site_visit",
    doc._id,
    { projectId: doc.projectSlug, date: doc.requestedDate },
    userProfile!._id,
  );
  return mapSiteVisit(doc);
}

export async function respondSiteVisit(
  db: Db,
  userId: string,
  input: RespondSiteVisitInput,
): Promise<SiteVisit> {
  const builder = await requireBuilder(db, userId);
  const visitDoc = await db.collection<SiteVisitDoc>("site_visits").findOne({
    _id: input.visitId,
    builderId: builder._id,
  });
  if (!visitDoc) throw new Error("Site visit request not found.");

  let nextStatus: SiteVisit["status"];
  let scheduledDate = visitDoc.scheduledDate;
  let scheduledTime = visitDoc.scheduledTime;

  if (input.action === "accept") {
    nextStatus = "Accepted";
  } else if (input.action === "reject") {
    nextStatus = "Rejected";
  } else if (input.action === "reschedule") {
    if (!input.scheduledDate || !isValidIsoDate(input.scheduledDate)) {
      throw new Error("Enter a valid rescheduled date.");
    }
    if (!input.scheduledTime || !isValidTime24(input.scheduledTime)) {
      throw new Error("Enter a valid rescheduled time.");
    }
    nextStatus = "Rescheduled";
    scheduledDate = input.scheduledDate;
    scheduledTime = input.scheduledTime;
  } else {
    throw new Error("Unsupported site visit action.");
  }

  const builderNote = input.builderNote?.trim() || null;
  const updatedAt = new Date().toISOString();

  await db.collection<SiteVisitDoc>("site_visits").updateOne(
    { _id: visitDoc._id },
    {
      $set: {
        status: nextStatus,
        scheduledDate,
        scheduledTime,
        builderNote,
        updatedAt,
      },
    },
  );

  await audit(db, builder._id, userId, `site_visit.${input.action}`, "site_visit", visitDoc._id, {
    status: nextStatus,
    scheduledDate,
  });

  const updated = await db.collection<SiteVisitDoc>("site_visits").findOne({ _id: visitDoc._id });
  return mapSiteVisit(updated!);
}

async function requireUserProfile(db: Db, userId: string): Promise<UserProfileDoc> {
  const profile = await db.collection<UserProfileDoc>("user_profiles").findOne({ userId });
  if (!profile) throw new Error("User Portal account required.");
  return profile;
}

export async function registerUserAccount(
  name: string,
  email: string,
  phone: string,
  password: string,
) {
  const valid = validateUserSignup(name, email, phone, password);
  if (!valid.ok) throw new Error(valid.error);
  const db = await getMongoDb();

  const existingUser = await db.collection<UserDoc>("users").findOne({ email: valid.email });
  if (existingUser) {
    throw new Error("An account with this email already exists. Please sign in.");
  }

  const existingRefs = await db
    .collection<UserProfileDoc>("user_profiles")
    .find({}, { projection: { bidderRef: 1 } })
    .toArray();
  const bidderRef = generateUserBidderRef(
    existingRefs.map((r) => r.bidderRef),
    new Date().getFullYear(),
    secureRandom,
  );

  const nowIso = new Date().toISOString();
  const userId = randomUUID();

  await db.collection<UserDoc>("users").insertOne({
    _id: userId,
    email: valid.email,
    passwordHash: hashPassword(valid.password),
    role: "user",
    createdAt: nowIso,
  });

  try {
    await db.collection<UserProfileDoc>("user_profiles").insertOne({
      _id: randomUUID(),
      userId,
      bidderRef,
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
      city: "",
      bio: "",
      favorites: [],
      kycStatus: "Unverified",
      kycDocType: null,
      kycDocLast4: null,
      emdStatus: "None",
      emdAmount: 0,
      emdReference: null,
      auctionEligible: false,
      verifiedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    return { ok: true as const, email: valid.email, name: valid.name, bidderRef };
  } catch (error) {
    await db.collection<UserDoc>("users").deleteOne({ _id: userId });
    throw error;
  }
}

export async function updateUserProfile(
  db: Db,
  userId: string,
  input: { name: string; phone: string; city: string; bio: string },
): Promise<UserProfile> {
  const profile = await requireUserProfile(db, userId);
  const name = input.name.trim();
  const phone = input.phone.trim();
  if (!name) throw new Error("Enter your name.");
  if (phone.replace(/\D/g, "").length < 7) throw new Error("Enter a valid phone number.");
  const updatedAt = new Date().toISOString();
  await db.collection<UserProfileDoc>("user_profiles").updateOne(
    { _id: profile._id },
    {
      $set: {
        name,
        phone,
        city: input.city.trim(),
        bio: input.bio.trim().slice(0, 400),
        updatedAt,
      },
    },
  );
  const next = await db.collection<UserProfileDoc>("user_profiles").findOne({ _id: profile._id });
  return mapUserProfile(next!);
}

export async function submitUserVerification(
  db: Db,
  userId: string,
  input: {
    kycDocType: UserKycDocType;
    kycDocLast4: string;
    city: string;
    emdAmount: number;
    emdReference: string;
  },
): Promise<UserProfile> {
  const profile = await requireUserProfile(db, userId);
  if (!["Aadhaar", "PAN", "Passport"].includes(input.kycDocType)) {
    throw new Error("Select a valid government ID type.");
  }
  const cleanLast4 = input.kycDocLast4.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(cleanLast4)) {
    throw new Error("Enter the last 4 characters of your verification ID.");
  }
  const emdRef = input.emdReference.trim();
  if (emdRef.length < 4) {
    throw new Error("Enter a valid EMD deposit reference or UTR.");
  }
  if (!Number.isFinite(input.emdAmount) || input.emdAmount < 100000) {
    throw new Error("Minimum refundable EMD deposit is ₹1,00,000.");
  }

  const updatedAt = new Date().toISOString();
  await db.collection<UserProfileDoc>("user_profiles").updateOne(
    { _id: profile._id },
    {
      $set: {
        city: input.city.trim() || profile.city,
        kycDocType: input.kycDocType,
        kycDocLast4: cleanLast4,
        kycStatus: "Pending Review",
        emdStatus: "Pending",
        emdAmount: Math.round(input.emdAmount),
        emdReference: emdRef,
        auctionEligible: false,
        updatedAt,
      },
    },
  );
  const next = await db.collection<UserProfileDoc>("user_profiles").findOne({ _id: profile._id });
  return mapUserProfile(next!);
}

export async function setUserEligibility(
  db: Db,
  builderUserId: string,
  targetUserId: string,
  approved: boolean,
): Promise<UserSummaryForBuilder> {
  const builder = await requireBuilder(db, builderUserId);
  const profile = await db
    .collection<UserProfileDoc>("user_profiles")
    .findOne({ userId: targetUserId });
  if (!profile) throw new Error("User account not found.");

  const nowIso = new Date().toISOString();
  await db.collection<UserProfileDoc>("user_profiles").updateOne(
    { _id: profile._id },
    {
      $set: {
        kycStatus: approved ? "Verified" : "Unverified",
        emdStatus: approved ? "Verified" : "None",
        auctionEligible: approved,
        verifiedAt: approved ? nowIso : null,
        updatedAt: nowIso,
      },
    },
  );
  await audit(
    db,
    builder._id,
    builderUserId,
    approved ? "user.eligibility_verified" : "user.eligibility_revoked",
    "user_profile",
    profile._id,
    { bidderRef: profile.bidderRef },
  );
  const next = await db.collection<UserProfileDoc>("user_profiles").findOne({ _id: profile._id });
  return mapUserSummaryForBuilder(next!);
}

export async function toggleFavoriteProperty(
  db: Db,
  userId: string,
  propertyId: string,
): Promise<{ favorites: string[]; saved: boolean }> {
  const profile = await requireUserProfile(db, userId);
  const property = await db
    .collection<MarketplacePropertyDoc>("properties")
    .findOne({ slug: propertyId, published: true });
  if (!property) throw new Error("Property not found.");

  const exists = profile.favorites.includes(property.slug);
  const favorites = exists
    ? profile.favorites.filter((id) => id !== property.slug)
    : [...profile.favorites, property.slug];

  await db
    .collection<UserProfileDoc>("user_profiles")
    .updateOne({ _id: profile._id }, { $set: { favorites, updatedAt: new Date().toISOString() } });
  return { favorites, saved: !exists };
}

export async function sendPropertyInquiry(
  db: Db,
  userId: string,
  input: { propertyId: string; subject: string; message: string; phone?: string },
): Promise<PropertyInquiry> {
  const profile = await requireUserProfile(db, userId);
  const property = await db
    .collection<MarketplacePropertyDoc>("properties")
    .findOne({ slug: input.propertyId, published: true });
  if (!property) throw new Error("Property not found.");

  const subject = input.subject.trim();
  const message = input.message.trim();
  if (!subject) throw new Error("Enter an inquiry subject.");
  if (message.length < 5) throw new Error("Enter a short message for the builder.");

  const nowIso = new Date().toISOString();
  const doc: PropertyInquiryDoc = {
    _id: randomUUID(),
    propertyId: property.slug,
    propertyTitle: property.title,
    builderId: property.builderId,
    builderName: property.builderName,
    userId: profile.userId,
    userName: profile.name,
    userEmail: profile.email,
    userPhone: input.phone?.trim() || profile.phone,
    subject,
    message,
    status: "New",
    builderReply: null,
    repliedAt: null,
    createdAt: nowIso,
  };
  await db.collection<PropertyInquiryDoc>("property_inquiries").insertOne(doc);
  await audit(db, property.builderId, userId, "inquiry.created", "property_inquiry", doc._id, {
    propertyId: property.slug,
  });
  return mapPropertyInquiry(doc);
}

export async function replyPropertyInquiry(
  db: Db,
  builderUserId: string,
  input: { inquiryId: string; reply: string },
): Promise<PropertyInquiry> {
  const builder = await requireBuilder(db, builderUserId);
  const inquiry = await db
    .collection<PropertyInquiryDoc>("property_inquiries")
    .findOne({ _id: input.inquiryId, builderId: builder._id });
  if (!inquiry) throw new Error("Inquiry not found.");

  const reply = input.reply.trim();
  if (!reply) throw new Error("Enter a reply message.");

  const repliedAt = new Date().toISOString();
  await db.collection<PropertyInquiryDoc>("property_inquiries").updateOne(
    { _id: inquiry._id },
    {
      $set: {
        status: "Replied",
        builderReply: reply,
        repliedAt,
      },
    },
  );
  const updated = await db
    .collection<PropertyInquiryDoc>("property_inquiries")
    .findOne({ _id: inquiry._id });
  return mapPropertyInquiry(updated!);
}

export interface UpsertPropertyInput extends LocationFieldsInput {
  id?: string;
  projectId?: string | null;
  title: string;
  tagline: string;
  description: string;
  propertyType: PropertyType;
  availability: PropertyAvailability;
  isCompletedBuild: boolean;
  published: boolean;
  price: number;
  bhk: number;
  bathrooms: number;
  areaSqFt: number;
  plotAreaSqFt?: number | null;
  furnishing: PropertyFurnishing;
  possessionStatus: string;
  yearBuilt: number;
  facing: string;
  parkingSpots: number;
  highlights: string[];
  specifications: PropertySpecItem[];
  coverImage: string;
  gallery: PropertyGalleryItem[];
  videos: PropertyVideoItem[];
}

export async function upsertMarketplaceProperty(
  db: Db,
  userId: string,
  input: UpsertPropertyInput,
): Promise<MarketplaceProperty> {
  const builder = await requireBuilder(db, userId);
  const title = input.title.trim();
  if (!title) throw new Error("Enter a property title.");
  if (!PROPERTY_TYPES.includes(input.propertyType))
    throw new Error("Select a valid property type.");
  if (!PROPERTY_AVAILABILITIES.includes(input.availability)) {
    throw new Error("Select a valid availability status.");
  }
  if (!PROPERTY_FURNISHINGS.includes(input.furnishing)) {
    throw new Error("Select a valid furnishing option.");
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    throw new Error("Enter a valid selling price greater than zero.");
  }
  if (!Number.isFinite(input.bhk) || input.bhk < 1) {
    throw new Error("Enter a valid BHK count.");
  }
  if (!Number.isFinite(input.areaSqFt) || input.areaSqFt <= 0) {
    throw new Error("Enter a valid built-up area in sq ft.");
  }

  let loc = normalizeLocationFields(input);
  if (loc.lat === null && loc.lng === null) {
    try {
      const geocoded = await geocodeAddressServer(loc.location);
      if (geocoded.result) {
        loc = {
          location: loc.location,
          formattedAddress: geocoded.result.formattedAddress,
          lat: geocoded.result.lat,
          lng: geocoded.result.lng,
          placeId: loc.placeId ?? geocoded.result.placeId,
        };
      }
    } catch {
      // Keep manual address gracefully.
    }
  }

  let linkedProjectId: string | null = null;
  let linkedAuctionId: string | null = null;
  if (input.projectId?.trim()) {
    const project = await db.collection<ProjectDoc>("projects").findOne({
      slug: input.projectId.trim(),
      builderId: builder._id,
    });
    if (!project) throw new Error("Selected builder project not found.");
    if (project.kind === "custom") {
      throw new Error(
        "Private custom client builds cannot be published to the public marketplace.",
      );
    }
    linkedProjectId = project.slug;
    const auction = await db.collection<AuctionDoc>("auctions").findOne({
      builderId: builder._id,
      projectSlug: project.slug,
    });
    linkedAuctionId = auction?._id ?? null;
  }

  const coverImage = input.coverImage.trim() || horizonImage.url;
  const gallery = input.gallery
    .filter((g) => g.url.trim())
    .map((g, idx) => ({
      id: g.id || `img-${idx + 1}`,
      url: g.url.trim(),
      caption: g.caption.trim() || title,
    }));
  if (gallery.length === 0) {
    gallery.push({ id: "cover", url: coverImage, caption: title });
  }
  const videos = input.videos
    .filter((v) => v.url.trim())
    .map((v, idx) => ({
      id: v.id || `vid-${idx + 1}`,
      url: v.url.trim(),
      title: v.title.trim() || `${title} Video`,
    }));

  const nowIso = new Date().toISOString();

  if (input.id?.trim()) {
    const existing = await db.collection<MarketplacePropertyDoc>("properties").findOne({
      slug: input.id.trim(),
      builderId: builder._id,
    });
    if (!existing) throw new Error("Property listing not found.");

    await db.collection<MarketplacePropertyDoc>("properties").updateOne(
      { _id: existing._id },
      {
        $set: {
          projectId: linkedProjectId ?? existing.projectId,
          auctionId: linkedAuctionId ?? existing.auctionId,
          title,
          tagline:
            input.tagline.trim() || `${input.bhk} BHK ${input.propertyType} in ${loc.location}`,
          description: input.description.trim(),
          propertyType: input.propertyType,
          availability: input.availability,
          isCompletedBuild: Boolean(input.isCompletedBuild),
          published: Boolean(input.published),
          price: Math.round(input.price),
          bhk: Math.round(input.bhk),
          bathrooms: Math.max(1, Math.round(input.bathrooms || input.bhk)),
          areaSqFt: Math.round(input.areaSqFt),
          plotAreaSqFt: input.plotAreaSqFt ? Math.round(input.plotAreaSqFt) : null,
          furnishing: input.furnishing,
          possessionStatus: input.possessionStatus.trim() || "Ready to Move",
          yearBuilt: Math.round(input.yearBuilt || new Date().getFullYear()),
          facing: input.facing.trim() || "East",
          parkingSpots: Math.max(0, Math.round(input.parkingSpots || 1)),
          highlights: input.highlights.map((h) => h.trim()).filter(Boolean),
          specifications: input.specifications
            .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
            .filter((s) => s.label && s.value),
          location: loc.location,
          formattedAddress: loc.formattedAddress,
          lat: loc.lat,
          lng: loc.lng,
          placeId: loc.placeId,
          coverImage,
          gallery,
          videos,
          updatedAt: nowIso,
        },
      },
    );
    await audit(db, builder._id, userId, "property.updated", "property", existing._id, {
      slug: existing.slug,
      published: Boolean(input.published),
    });
    const updated = await db
      .collection<MarketplacePropertyDoc>("properties")
      .findOne({ _id: existing._id });
    return mapMarketplaceProperty(updated!);
  }

  const existingSlugs = await db
    .collection<MarketplacePropertyDoc>("properties")
    .find({}, { projection: { slug: 1 } })
    .toArray();
  const slug = generateProjectSlug(
    title,
    existingSlugs.map((p) => p.slug),
  );

  const doc: MarketplacePropertyDoc = {
    _id: randomUUID(),
    slug,
    builderId: builder._id,
    builderName: builder.name,
    projectId: linkedProjectId,
    title,
    tagline: input.tagline.trim() || `${input.bhk} BHK ${input.propertyType} in ${loc.location}`,
    description: input.description.trim(),
    propertyType: input.propertyType,
    availability: input.availability,
    isCompletedBuild: Boolean(input.isCompletedBuild),
    published: Boolean(input.published),
    price: Math.round(input.price),
    bhk: Math.round(input.bhk),
    bathrooms: Math.max(1, Math.round(input.bathrooms || input.bhk)),
    areaSqFt: Math.round(input.areaSqFt),
    plotAreaSqFt: input.plotAreaSqFt ? Math.round(input.plotAreaSqFt) : null,
    furnishing: input.furnishing,
    possessionStatus: input.possessionStatus.trim() || "Ready to Move",
    yearBuilt: Math.round(input.yearBuilt || new Date().getFullYear()),
    facing: input.facing.trim() || "East",
    parkingSpots: Math.max(0, Math.round(input.parkingSpots || 1)),
    highlights: input.highlights.map((h) => h.trim()).filter(Boolean),
    specifications: input.specifications
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value),
    location: loc.location,
    formattedAddress: loc.formattedAddress,
    lat: loc.lat,
    lng: loc.lng,
    placeId: loc.placeId,
    coverImage,
    gallery,
    videos,
    auctionId: linkedAuctionId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await db.collection<MarketplacePropertyDoc>("properties").insertOne(doc);
  await audit(db, builder._id, userId, "property.created", "property", doc._id, {
    slug: doc.slug,
    published: doc.published,
  });
  return mapMarketplaceProperty(doc);
}

export async function togglePropertyPublished(
  db: Db,
  userId: string,
  propertyId: string,
  published: boolean,
): Promise<MarketplaceProperty> {
  const builder = await requireBuilder(db, userId);
  const existing = await db.collection<MarketplacePropertyDoc>("properties").findOne({
    slug: propertyId,
    builderId: builder._id,
  });
  if (!existing) throw new Error("Property listing not found.");

  await db
    .collection<MarketplacePropertyDoc>("properties")
    .updateOne({ _id: existing._id }, { $set: { published, updatedAt: new Date().toISOString() } });
  const updated = await db
    .collection<MarketplacePropertyDoc>("properties")
    .findOne({ _id: existing._id });
  return mapMarketplaceProperty(updated!);
}
