import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { MongoClient, type Db } from "mongodb";
import { DEMO_BUILDER, SEED_CLIENTS, clientAuthEmail, type ClientType } from "@/lib/clients";
import {
  SEED_PROJECTS,
  type ChangeOrder,
  type Phase,
  type Project,
  type SiteLog,
  type Snag,
} from "@/lib/construction";
import { seedAuctions, type Auction, type Bid, type BuildSpecs, type Invoice } from "@/lib/auction";
import type { SiteVisitStatus } from "@/lib/site-visits";
import type { PaymentAuditEntry, PaymentMethod, PaymentStatus } from "@/lib/payments";
import {
  DEMO_USER,
  seedMarketplaceProperties,
  type PropertyAvailability,
  type PropertyFurnishing,
  type PropertyGalleryItem,
  type PropertySpecItem,
  type PropertyType,
  type PropertyVideoItem,
  type UserEmdStatus,
  type UserKycDocType,
  type UserKycStatus,
} from "@/lib/marketplace";

export interface UserDoc {
  _id: string;
  email: string;
  passwordHash: string;
  role: "builder" | "client" | "user";
  createdAt: string;
}

export interface UserProfileDoc {
  _id: string;
  userId: string;
  bidderRef: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  bio: string;
  favorites: string[];
  kycStatus: UserKycStatus;
  kycDocType: UserKycDocType | null;
  kycDocLast4: string | null;
  emdStatus: UserEmdStatus;
  emdAmount: number;
  emdReference: string | null;
  auctionEligible: boolean;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplacePropertyDoc {
  _id: string;
  slug: string;
  builderId: string;
  builderName: string;
  projectId: string | null;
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
  plotAreaSqFt: number | null;
  furnishing: PropertyFurnishing;
  possessionStatus: string;
  yearBuilt: number;
  facing: string;
  parkingSpots: number;
  highlights: string[];
  specifications: PropertySpecItem[];
  location: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
  coverImage: string;
  gallery: PropertyGalleryItem[];
  videos: PropertyVideoItem[];
  auctionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyInquiryDoc {
  _id: string;
  propertyId: string;
  propertyTitle: string;
  builderId: string;
  builderName: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  subject: string;
  message: string;
  status: "New" | "Replied";
  builderReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface BuilderDoc {
  _id: string;
  userId: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ClientDoc {
  _id: string;
  builderId: string;
  userId: string | null;
  clientId: string;
  activationCode: string;
  isActivated: boolean;
  emdVerified: boolean;
  permissions: { bid: boolean; view_own_projects: boolean };
  name: string;
  phone: string;
  email: string;
  type: ClientType;
  createdAt: string;
}

export interface ProjectDoc {
  _id: string;
  builderId: string;
  clientId: string | null;
  slug: string;
  name: string;
  kind: "custom" | "spec";
  location: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
  baseBudget: number;
  plannedHandover: string;
  status: Project["status"];
  passportId: string | null;
  image?: string;
  phases: Phase[];
  logs: SiteLog[];
  changeOrders: ChangeOrder[];
  selections: Record<string, string>;
  snags: Snag[];
  createdAt: string;
}

export interface AuctionDoc {
  _id: string;
  projectSlug: string;
  builderId: string;
  title: string;
  location: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
  image: string;
  mode: Auction["mode"];
  basePrice: number;
  reservePrice: number;
  increment: number;
  startsAt?: number | null;
  endsAt: number;
  pausedRemaining: number | null;
  status: Auction["status"];
  extensions: number;
  specs: BuildSpecs;
  bids: Bid[];
  autoBids: Record<string, number>;
  winner: Bid | null;
  invoice: Invoice | null;
  createdAt: string;
}

export interface SiteVisitDoc {
  _id: string;
  builderId: string;
  projectSlug: string;
  projectName: string;
  auctionId: string | null;
  clientId: string;
  clientName: string;
  location: string;
  formattedAddress: string | null;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
  requestedDate: string;
  requestedTime: string;
  scheduledDate: string;
  scheduledTime: string;
  purpose: string;
  notes: string;
  builderNote: string | null;
  status: SiteVisitStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogDoc {
  _id: string;
  builderId: string;
  actorUserId: string | null;
  actorClientId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface InvoiceDoc {
  _id: string;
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

export interface PaymentDoc {
  _id: string;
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

interface MongoGlobalState {
  client?: MongoClient | undefined;
  db?: Db | undefined;
  memoryServer?: { getUri: () => string; stop: () => Promise<boolean | void> } | undefined;
  connectPromise?: Promise<Db> | undefined;
}

const globalForMongo = globalThis as typeof globalThis & { __buildbidMongo?: MongoGlobalState };

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection<UserDoc>("users").createIndex({ email: 1 }, { unique: true }),
    db.collection<BuilderDoc>("builders").createIndex({ email: 1 }, { unique: true }),
    db.collection<BuilderDoc>("builders").createIndex({ userId: 1 }, { unique: true }),
    db.collection<ClientDoc>("clients").createIndex({ clientId: 1 }, { unique: true }),
    db.collection<ClientDoc>("clients").createIndex({ builderId: 1 }),
    db.collection<ClientDoc>("clients").createIndex({ userId: 1 }, { sparse: true }),
    db.collection<ProjectDoc>("projects").createIndex({ slug: 1 }, { unique: true }),
    db.collection<ProjectDoc>("projects").createIndex({ builderId: 1 }),
    db.collection<AuctionDoc>("auctions").createIndex({ projectSlug: 1 }, { unique: true }),
    db.collection<AuctionDoc>("auctions").createIndex({ builderId: 1 }),
    db.collection<SiteVisitDoc>("site_visits").createIndex({ builderId: 1, scheduledDate: 1 }),
    db.collection<SiteVisitDoc>("site_visits").createIndex({ clientId: 1, createdAt: -1 }),
    db.collection<SiteVisitDoc>("site_visits").createIndex({ projectSlug: 1 }),
    db.collection<AuditLogDoc>("audit_logs").createIndex({ builderId: 1, createdAt: -1 }),
    db
      .collection<InvoiceDoc>("invoices")
      .createIndex({ builderId: 1, invoiceNumber: 1 }, { unique: true }),
    db.collection<InvoiceDoc>("invoices").createIndex({ builderId: 1, clientId: 1, createdAt: -1 }),
    db.collection<InvoiceDoc>("invoices").createIndex({ builderId: 1, projectId: 1 }),
    db.collection<InvoiceDoc>("invoices").createIndex({ clientId: 1, dueDate: 1 }),
    db.collection<PaymentDoc>("payments").createIndex({ transactionId: 1 }, { unique: true }),
    db.collection<PaymentDoc>("payments").createIndex({ builderId: 1, createdAt: -1 }),
    db.collection<PaymentDoc>("payments").createIndex({ clientId: 1, createdAt: -1 }),
    db.collection<PaymentDoc>("payments").createIndex({ invoiceId: 1 }),
    db.collection<PaymentDoc>("payments").createIndex({ gatewayOrderId: 1 }, { sparse: true }),
    db.collection<UserProfileDoc>("user_profiles").createIndex({ userId: 1 }, { unique: true }),
    db.collection<UserProfileDoc>("user_profiles").createIndex({ bidderRef: 1 }, { unique: true }),
    db.collection<UserProfileDoc>("user_profiles").createIndex({ email: 1 }, { unique: true }),
    db.collection<MarketplacePropertyDoc>("properties").createIndex({ slug: 1 }, { unique: true }),
    db.collection<MarketplacePropertyDoc>("properties").createIndex({ builderId: 1, published: 1 }),
    db
      .collection<PropertyInquiryDoc>("property_inquiries")
      .createIndex({ builderId: 1, createdAt: -1 }),
    db
      .collection<PropertyInquiryDoc>("property_inquiries")
      .createIndex({ userId: 1, createdAt: -1 }),
  ]);
}

async function seedDemoData(db: Db): Promise<void> {
  const existingBuilder = await db
    .collection<BuilderDoc>("builders")
    .findOne({}, { projection: { _id: 1 } });
  if (existingBuilder) return;

  const nowIso = new Date().toISOString();
  const builderUserId = randomUUID();
  const builderId = randomUUID();

  await db.collection<UserDoc>("users").insertOne({
    _id: builderUserId,
    email: DEMO_BUILDER.email.toLowerCase(),
    passwordHash: hashPassword(DEMO_BUILDER.password),
    role: "builder",
    createdAt: nowIso,
  });

  await db.collection<BuilderDoc>("builders").insertOne({
    _id: builderId,
    userId: builderUserId,
    name: DEMO_BUILDER.name,
    email: DEMO_BUILDER.email.toLowerCase(),
    createdAt: nowIso,
  });

  const extraBidders = [
    {
      clientId: "CLT-2026-7744",
      name: "Arjun Shetty",
      phone: "+91 99001 28374",
      email: "arjun.shetty@example.com",
      type: "Auction Bidder" as const,
      status: "Active" as const,
      activationCode: "461820",
      password: "demo1234",
      emdVerified: true,
      createdAt: "2026-10-04",
    },
    {
      clientId: "CLT-2026-6218",
      name: "Neha Gupta",
      phone: "+91 98860 51249",
      email: "neha.gupta@example.com",
      type: "Auction Bidder" as const,
      status: "Active" as const,
      activationCode: "827364",
      password: "demo1234",
      emdVerified: true,
      createdAt: "2026-09-18",
    },
  ];

  const allSeedClients = [...SEED_CLIENTS, ...extraBidders];
  const clientUsers: UserDoc[] = [];
  const clientDocs: ClientDoc[] = [];

  for (const c of allSeedClients) {
    const isActivated = c.status === "Active" && Boolean(c.password);
    const userId = isActivated ? randomUUID() : null;
    if (userId && c.password) {
      clientUsers.push({
        _id: userId,
        email: clientAuthEmail(c.clientId),
        passwordHash: hashPassword(c.password),
        role: "client",
        createdAt: nowIso,
      });
    }
    clientDocs.push({
      _id: randomUUID(),
      builderId,
      userId,
      clientId: c.clientId,
      activationCode: c.activationCode,
      isActivated,
      emdVerified: c.emdVerified,
      permissions: { bid: true, view_own_projects: true },
      name: c.name,
      phone: c.phone,
      email: c.email,
      type: c.type,
      createdAt: c.createdAt,
    });
  }

  if (clientUsers.length) await db.collection<UserDoc>("users").insertMany(clientUsers);
  if (clientDocs.length) await db.collection<ClientDoc>("clients").insertMany(clientDocs);

  const projectDocs: ProjectDoc[] = SEED_PROJECTS.map((p) => ({
    _id: randomUUID(),
    builderId,
    clientId: p.clientId,
    slug: p.id,
    name: p.name,
    kind: p.kind,
    location: p.location,
    baseBudget: p.baseBudget,
    plannedHandover: p.plannedHandover,
    status: p.status,
    passportId: p.passportId,
    ...(p.image ? { image: p.image } : {}),
    phases: p.phases,
    logs: p.logs,
    changeOrders: p.changeOrders,
    selections: p.selections,
    snags: p.snags,
    createdAt: nowIso,
  }));
  if (projectDocs.length) await db.collection<ProjectDoc>("projects").insertMany(projectDocs);

  const auctions = seedAuctions(Date.now());
  const auctionDocs: AuctionDoc[] = auctions.map((a) => ({
    _id: a.id,
    projectSlug: a.projectId,
    builderId,
    title: a.title,
    location: a.location,
    image: a.image,
    mode: a.mode,
    basePrice: a.basePrice,
    reservePrice: a.reservePrice,
    increment: a.increment,
    startsAt: a.startsAt ?? null,
    endsAt: a.endsAt,
    pausedRemaining: a.pausedRemaining,
    status: a.status,
    extensions: a.extensions,
    specs: a.specs,
    bids: a.bids,
    autoBids: a.autoBids,
    winner: a.winner,
    invoice: a.invoice,
    createdAt: nowIso,
  }));
  if (auctionDocs.length) await db.collection<AuctionDoc>("auctions").insertMany(auctionDocs);

  const demoUserId = randomUUID();
  await db.collection<UserDoc>("users").insertOne({
    _id: demoUserId,
    email: DEMO_USER.email.toLowerCase(),
    passwordHash: hashPassword(DEMO_USER.password),
    role: "user",
    createdAt: nowIso,
  });
  await db.collection<UserProfileDoc>("user_profiles").insertOne({
    _id: randomUUID(),
    userId: demoUserId,
    bidderRef: DEMO_USER.bidderRef,
    name: DEMO_USER.name,
    email: DEMO_USER.email.toLowerCase(),
    phone: DEMO_USER.phone,
    city: "Bengaluru",
    bio: "Looking for architectural villas and verified ready-to-move luxury homes.",
    favorites: ["horizon-08"],
    kycStatus: "Verified",
    kycDocType: "PAN",
    kycDocLast4: "4821",
    emdStatus: "Verified",
    emdAmount: 200000,
    emdReference: "EMD-2026-9001",
    auctionEligible: true,
    verifiedAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const seededProps = seedMarketplaceProperties(builderId, DEMO_BUILDER.name, nowIso);
  if (seededProps.length) {
    await db.collection<MarketplacePropertyDoc>("properties").insertMany(
      seededProps.map((p) => ({
        _id: randomUUID(),
        slug: p.id,
        builderId: p.builderId,
        builderName: p.builderName,
        projectId: p.projectId,
        title: p.title,
        tagline: p.tagline,
        description: p.description,
        propertyType: p.propertyType,
        availability: p.availability,
        isCompletedBuild: p.isCompletedBuild,
        published: p.published,
        price: p.price,
        bhk: p.bhk,
        bathrooms: p.bathrooms,
        areaSqFt: p.areaSqFt,
        plotAreaSqFt: p.plotAreaSqFt,
        furnishing: p.furnishing,
        possessionStatus: p.possessionStatus,
        yearBuilt: p.yearBuilt,
        facing: p.facing,
        parkingSpots: p.parkingSpots,
        highlights: p.highlights,
        specifications: p.specifications,
        location: p.location,
        formattedAddress: p.formattedAddress ?? null,
        lat: p.lat ?? null,
        lng: p.lng ?? null,
        placeId: p.placeId ?? null,
        coverImage: p.coverImage,
        gallery: p.gallery,
        videos: p.videos,
        auctionId: p.auctionId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
    );
  }

  if (process.env["NODE_ENV"] !== "production") {
    const inv1Id = randomUUID();
    const inv2Id = randomUUID();
    const inv3Id = randomUUID();
    const pmt1Id = randomUUID();
    const pmt2Id = randomUUID();
    const pmt3Id = randomUUID();

    const demoInvoices: InvoiceDoc[] = [
      {
        _id: inv1Id,
        builderId,
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        invoiceNumber: "INV-2026-0001",
        title: "Milestone 1 — Excavation & Foundation Completion",
        notes: "Test/demo milestone invoice for initial plinth & foundation stage.",
        amount: 2200000,
        currency: "INR",
        dueDate: "2026-09-30",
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
        isTest: true,
        createdAt: "2026-09-20T10:00:00.000Z",
        updatedAt: "2026-09-28T14:30:00.000Z",
      },
      {
        _id: inv2Id,
        builderId,
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        invoiceNumber: "INV-2026-0002",
        title: "Milestone 2 — First-Floor Slab & Framing",
        notes: "Test/demo milestone invoice for structural framing.",
        amount: 1850000,
        currency: "INR",
        dueDate: "2026-11-25",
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
        isTest: true,
        createdAt: "2026-11-10T09:00:00.000Z",
        updatedAt: "2026-11-10T09:00:00.000Z",
      },
      {
        _id: inv3Id,
        builderId,
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        invoiceNumber: "INV-2026-0003",
        title: "Milestone 3 — MEP Rough-In & Terrace Slab",
        notes: "Test/demo upcoming payment request.",
        amount: 1250000,
        currency: "INR",
        dueDate: "2026-12-28",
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
        isTest: true,
        createdAt: "2026-12-10T11:00:00.000Z",
        updatedAt: "2026-12-10T11:00:00.000Z",
      },
    ];

    const demoPayments: PaymentDoc[] = [
      {
        _id: pmt1Id,
        builderId,
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        invoiceId: inv1Id,
        invoiceNumber: "INV-2026-0001",
        description: "Milestone 1 — Excavation & Foundation Completion",
        amount: 2200000,
        currency: "INR",
        paymentMethod: "NEFT/RTGS",
        transactionId: "TEST-UTR-904821",
        status: "Paid",
        dueDate: "2026-09-30",
        paidAt: "2026-09-28T14:30:00.000Z",
        receiptUrl: `/api/payments/receipt?id=${pmt1Id}`,
        notes: "Test demo settlement recorded by builder.",
        recordedByRole: "builder",
        gatewayProvider: "manual",
        gatewayOrderId: null,
        gatewayPaymentId: null,
        gatewaySignatureVerified: false,
        isTest: true,
        auditTrail: [
          {
            id: randomUUID(),
            action: "invoice.created",
            actorRole: "builder",
            actorLabel: DEMO_BUILDER.name,
            note: "Demo test invoice created",
            at: "2026-09-20T10:00:00.000Z",
          },
          {
            id: randomUUID(),
            action: "payment.recorded_manual",
            actorRole: "builder",
            actorLabel: DEMO_BUILDER.name,
            note: "Recorded NEFT/RTGS settlement TEST-UTR-904821",
            at: "2026-09-28T14:30:00.000Z",
          },
        ],
        createdAt: "2026-09-20T10:00:00.000Z",
        updatedAt: "2026-09-28T14:30:00.000Z",
      },
      {
        _id: pmt2Id,
        builderId,
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        invoiceId: inv2Id,
        invoiceNumber: "INV-2026-0002",
        description: "Milestone 2 — First-Floor Slab & Framing",
        amount: 1850000,
        currency: "INR",
        paymentMethod: "Pending",
        transactionId: "TEST-TXN-INV002",
        status: "Pending",
        dueDate: "2026-11-25",
        paidAt: null,
        receiptUrl: null,
        notes: "Awaiting client payment.",
        recordedByRole: "system",
        gatewayProvider: "none",
        gatewayOrderId: null,
        gatewayPaymentId: null,
        gatewaySignatureVerified: false,
        isTest: true,
        auditTrail: [
          {
            id: randomUUID(),
            action: "invoice.created",
            actorRole: "builder",
            actorLabel: DEMO_BUILDER.name,
            note: "Demo test payment request issued",
            at: "2026-11-10T09:00:00.000Z",
          },
        ],
        createdAt: "2026-11-10T09:00:00.000Z",
        updatedAt: "2026-11-10T09:00:00.000Z",
      },
      {
        _id: pmt3Id,
        builderId,
        clientId: "CLT-2026-5621",
        projectId: "greenview-14",
        invoiceId: inv3Id,
        invoiceNumber: "INV-2026-0003",
        description: "Milestone 3 — MEP Rough-In & Terrace Slab",
        amount: 1250000,
        currency: "INR",
        paymentMethod: "Pending",
        transactionId: "TEST-TXN-INV003",
        status: "Pending",
        dueDate: "2026-12-28",
        paidAt: null,
        receiptUrl: null,
        notes: "Scheduled upcoming milestone.",
        recordedByRole: "system",
        gatewayProvider: "none",
        gatewayOrderId: null,
        gatewayPaymentId: null,
        gatewaySignatureVerified: false,
        isTest: true,
        auditTrail: [
          {
            id: randomUUID(),
            action: "invoice.created",
            actorRole: "builder",
            actorLabel: DEMO_BUILDER.name,
            note: "Demo test payment request issued",
            at: "2026-12-10T11:00:00.000Z",
          },
        ],
        createdAt: "2026-12-10T11:00:00.000Z",
        updatedAt: "2026-12-10T11:00:00.000Z",
      },
    ];

    await db.collection<InvoiceDoc>("invoices").insertMany(demoInvoices);
    await db.collection<PaymentDoc>("payments").insertMany(demoPayments);
  }

  await db.collection<AuditLogDoc>("audit_logs").insertOne({
    _id: randomUUID(),
    builderId,
    actorUserId: builderUserId,
    actorClientId: null,
    action: "demo.seeded",
    entityType: "builder",
    entityId: builderId,
    details: { source: "mongodb" },
    createdAt: nowIso,
  });
}

async function connectMongoDb(): Promise<Db> {
  const state = (globalForMongo.__buildbidMongo ??= {});
  if (state.db) return state.db;

  const dbName = process.env["MONGODB_DB"]?.trim() || "buildbid";
  let uri = process.env["MONGODB_URI"]?.trim();

  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const mem = await MongoMemoryServer.create({ instance: { dbName } });
    state.memoryServer = mem;
    uri = mem.getUri();
    console.info(
      `[MongoDB] Started in-memory MongoDB fallback (${uri}) — set MONGODB_URI in .env to use an external cluster.`,
    );
  }

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  await ensureIndexes(db);
  await seedDemoData(db);

  state.client = client;
  state.db = db;
  return db;
}

export async function getMongoDb(): Promise<Db> {
  const state = (globalForMongo.__buildbidMongo ??= {});
  if (state.db) return state.db;
  if (!state.connectPromise) {
    state.connectPromise = connectMongoDb().catch((err) => {
      state.connectPromise = undefined;
      throw err;
    });
  }
  return state.connectPromise;
}
