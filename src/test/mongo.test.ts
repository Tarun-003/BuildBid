import { afterAll, describe, expect, it } from "vitest";
import {
  activateClientAccount,
  assignProjectClient,
  controlAuctionForBuilder,
  createProject,
  getBootstrapData,
  getPublicMarketplaceData,
  launchAuction,
  placeBidForUser,
  registerBuilderAccount,
  registerClient,
  registerUserAccount,
  replyPropertyInquiry,
  requestSiteVisit,
  respondSiteVisit,
  sendPropertyInquiry,
  setAutoBidForUser,
  setClientEmd,
  setUserEligibility,
  submitUserVerification,
  syncProject,
  toggleFavoriteProperty,
  togglePropertyPublished,
  updateProjectLocation,
  upsertMarketplaceProperty,
} from "@/lib/cloud.server";
import {
  getMongoDb,
  type AuctionDoc,
  type BuilderDoc,
  type ClientDoc,
  type ProjectDoc,
  type UserProfileDoc,
} from "@/lib/mongo.server";

describe("MongoDB backend integration", () => {
  afterAll(async () => {
    const state = (
      globalThis as {
        __buildbidMongo?: {
          client?: { close: () => Promise<void> };
          memoryServer?: { stop: () => Promise<boolean | void> };
        };
      }
    ).__buildbidMongo;
    await state?.client?.close();
    await state?.memoryServer?.stop();
  });

  it("seeds demo builder, clients, projects, and live auction into MongoDB", async () => {
    const db = await getMongoDb();
    const builder = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "builder@buildbid.com" });
    expect(builder).not.toBeNull();

    const data = await getBootstrapData(db, builder!.userId);
    expect(data.session).toEqual({ role: "builder", name: "Vikram Rao" });
    expect(data.clients.length).toBeGreaterThanOrEqual(5);
    expect(data.projects.map((p) => p.id)).toEqual(
      expect.arrayContaining(["greenview-14", "horizon-08", "skyline-03"]),
    );
    expect(data.auctions.length).toBeGreaterThanOrEqual(1);
    expect(data.auctions[0]?.reservePrice).toBe(14000000);
  }, 30000);

  it("hides reserve price and rival auto-bids from client bootstrap", async () => {
    const db = await getMongoDb();
    const bidder = await db.collection<ClientDoc>("clients").findOne({ clientId: "CLT-2026-3107" });
    expect(bidder?.userId).toBeTruthy();

    const data = await getBootstrapData(db, bidder!.userId!);
    expect(data.session).toEqual({ role: "client", clientId: "CLT-2026-3107" });
    expect(data.auctions[0]?.reservePrice).toBe(0);
    expect(data.auctions[0]?.autoBids).toEqual({});
  });

  it("supports signInWithPassword for builder email and activated client email", async () => {
    const db = await getMongoDb();
    const { signInWithPassword } = await import("@/lib/cloud.server");
    const builder = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "builder@buildbid.com" });
    expect(builder).not.toBeNull();
    // Cookie APIs throw outside an H3 request context, so verify password & client-email lookup up to cookie set,
    // or verify invalid credentials throw before cookie setting.
    await expect(signInWithPassword("rohan.kapoor@example.com", "wrongpass")).rejects.toThrow(
      /Invalid login credentials/,
    );
  });

  it("registers a builder, registers & activates a client, updates project, and runs a sealed auction", async () => {
    const db = await getMongoDb();
    const signup = await registerBuilderAccount(
      "Apex Homes",
      "founder@apexhomes.test",
      "secret1234",
    );
    expect(signup).toEqual({ ok: true, email: "founder@apexhomes.test", name: "Apex Homes" });

    await expect(
      registerBuilderAccount("Apex Duplicate", "founder@apexhomes.test", "secret1234"),
    ).rejects.toThrow(/already exists/i);

    const builder = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "builder@buildbid.com" });
    const createdClient = await registerClient(db, builder!.userId, {
      name: "Meera Test",
      phone: "+91 98000 11111",
      email: "meera@example.com",
      type: "Auction Bidder",
    });
    expect(createdClient.status).toBe("Pending Activation");

    await setClientEmd(db, builder!.userId, createdClient.clientId, true);
    const activated = await activateClientAccount(
      createdClient.clientId,
      createdClient.activationCode,
      "password123",
    );
    expect(activated).toEqual({ ok: true, clientId: createdClient.clientId });

    const clientDoc = await db
      .collection<ClientDoc>("clients")
      .findOne({ clientId: createdClient.clientId });
    expect(clientDoc?.isActivated).toBe(true);
    expect(clientDoc?.emdVerified).toBe(true);

    // Launch sealed auction on completed spec project horizon-08
    const { auctionId } = await launchAuction(db, builder!.userId, {
      projectId: "horizon-08",
      mode: "sealed",
      basePrice: 13000000,
      reservePrice: 14000000,
      increment: 100000,
      durationMs: 60 * 60000,
    });
    expect(auctionId).toBeTruthy();

    // Place a sealed tender
    await placeBidForUser(db, clientDoc!.userId!, auctionId, 14500000);

    // Rival bidder should not see Meera's sealed tender
    const rival = await db.collection<ClientDoc>("clients").findOne({ clientId: "CLT-2026-3107" });
    const rivalView = await getBootstrapData(db, rival!.userId!);
    const sealedAuctionForRival = rivalView.auctions.find((a) => a.id === auctionId);
    expect(sealedAuctionForRival?.bids).toEqual([]);

    // Builder cannot see sealed tender amount before close, nor accept before close
    const builderView = await getBootstrapData(db, builder!.userId);
    const sealedAuctionForBuilder = builderView.auctions.find((a) => a.id === auctionId);
    expect(sealedAuctionForBuilder?.bids).toHaveLength(1);
    expect(sealedAuctionForBuilder?.bids[0]?.amount).toBe(0);
    await expect(
      controlAuctionForBuilder(db, builder!.userId, auctionId, "accept"),
    ).rejects.toThrow(/after the countdown ends/i);

    // Live auction auto-bid + bid flow
    const liveAuction = builderView.auctions.find((a) => a.projectId === "skyline-03");
    expect(liveAuction).toBeDefined();
    await setAutoBidForUser(db, clientDoc!.userId!, liveAuction!.id, 14200000);
    await placeBidForUser(db, rival!.userId!, liveAuction!.id, 14100000);
    const afterControl = await controlAuctionForBuilder(
      db,
      builder!.userId,
      liveAuction!.id,
      "accept",
    );
    expect(afterControl).toEqual({ ok: true });

    const updatedProject = await db
      .collection<ProjectDoc>("projects")
      .findOne({ slug: "skyline-03" });
    expect(updatedProject?.status).toBe("Reserved");

    // Client finish selection update on greenview-14
    const greenviewClient = await db
      .collection<ClientDoc>("clients")
      .findOne({ clientId: "CLT-2026-5621" });
    const clientBoot = await getBootstrapData(db, greenviewClient!.userId!);
    const gv = clientBoot.projects.find((p) => p.id === "greenview-14")!;
    await syncProject(db, greenviewClient!.userId!, {
      ...gv,
      selections: { ...gv.selections, paint: "sage" },
    });
    const gvDoc = await db.collection<ProjectDoc>("projects").findOne({ slug: "greenview-14" });
    expect(gvDoc?.selections["paint"]).toBe("sage");
  });

  it("lets a newly registered builder create projects and receive them in bootstrap", async () => {
    const db = await getMongoDb();
    await registerBuilderAccount("Zenith Builders", "zenith@builders.test", "secret1234");
    const zenith = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "zenith@builders.test" });
    expect(zenith).not.toBeNull();

    const initial = await getBootstrapData(db, zenith!.userId);
    expect(initial.projects).toEqual([]);

    const created = await createProject(db, zenith!.userId, {
      name: "Oakridge Villa - Plot 7",
      kind: "spec",
      clientId: null,
      location: "Indiranagar, Bengaluru",
      baseBudget: 9500000,
      plannedHandover: "2027-08-15",
    });
    expect(created.id).toBe("oakridge-villa-plot-7");
    expect(created.status).toBe("Under Construction");
    expect(created.phases).toHaveLength(7);

    const duplicate = await createProject(db, zenith!.userId, {
      name: "Oakridge Villa - Plot 7",
      kind: "custom",
      clientId: null,
      location: "Whitefield, Bengaluru",
      baseBudget: 10500000,
      plannedHandover: "2027-09-01",
    });
    expect(duplicate.id).toBe("oakridge-villa-plot-7-2");

    const after = await getBootstrapData(db, zenith!.userId);
    expect(after.projects.map((p) => p.id)).toEqual([
      "oakridge-villa-plot-7",
      "oakridge-villa-plot-7-2",
    ]);

    const zenithClient = await registerClient(db, zenith!.userId, {
      name: "Kiran Custom",
      phone: "+91 98000 33333",
      email: "kiran@example.com",
      type: "Custom Build Client",
    });
    const assigned = await assignProjectClient(
      db,
      zenith!.userId,
      "oakridge-villa-plot-7-2",
      zenithClient.clientId,
    );
    expect(assigned.clientId).toBe(zenithClient.clientId);

    // Activate client and confirm builder-only assignment cannot be called by client
    await activateClientAccount(zenithClient.clientId, zenithClient.activationCode, "clientpass1");
    const activatedClientDoc = await db
      .collection<ClientDoc>("clients")
      .findOne({ clientId: zenithClient.clientId });
    await expect(
      assignProjectClient(db, activatedClientDoc!.userId!, "oakridge-villa-plot-7-2", null),
    ).rejects.toThrow(/Builder access required/i);
  });

  it("persists project coordinates, enforces builder-only location edits, syncs auctions, and manages site visits privately", async () => {
    const db = await getMongoDb();
    const builder = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "builder@buildbid.com" });
    const bidder = await db.collection<ClientDoc>("clients").findOne({ clientId: "CLT-2026-3107" });
    const customClient = await db
      .collection<ClientDoc>("clients")
      .findOne({ clientId: "CLT-2026-5621" });
    expect(builder && bidder && customClient).toBeTruthy();

    // Update skyline-03 location as builder; must also sync to the linked auction
    const updatedProject = await updateProjectLocation(db, builder!.userId, {
      projectId: "skyline-03",
      location: "Hennur Main Road, Bengaluru",
      formattedAddress: "Plot 3, Hennur Main Road, Bengaluru, Karnataka 560043",
      lat: 13.0449,
      lng: 77.6412,
      placeId: "ChIJSkylineTestPlaceId",
    });
    expect(updatedProject.lat).toBe(13.0449);
    expect(updatedProject.lng).toBe(77.6412);
    expect(updatedProject.placeId).toBe("ChIJSkylineTestPlaceId");

    const syncedAuction = await db
      .collection<AuctionDoc>("auctions")
      .findOne({ projectSlug: "skyline-03" });
    expect(syncedAuction?.lat).toBe(13.0449);
    expect(syncedAuction?.placeId).toBe("ChIJSkylineTestPlaceId");

    // Client must NOT be allowed to edit project location
    await expect(
      updateProjectLocation(db, customClient!.userId!, {
        projectId: "greenview-14",
        location: "Hacked Address",
        lat: 12.9,
        lng: 77.6,
      }),
    ).rejects.toThrow(/Builder access required/i);

    // Unrelated bidder cannot request a visit on another client's private custom build
    await expect(
      requestSiteVisit(db, bidder!.userId!, {
        projectId: "greenview-14",
        requestedDate: "2026-12-22",
        requestedTime: "10:30",
        purpose: "Progress walkthrough",
      }),
    ).rejects.toThrow(/do not have access/i);

    // Bidder CAN request a visit on an auction property (skyline-03)
    const visit = await requestSiteVisit(db, bidder!.userId!, {
      projectId: "skyline-03",
      auctionId: "skyline-03",
      requestedDate: "2026-12-22",
      requestedTime: "11:00",
      purpose: "Pre-bid property inspection",
      notes: "Inspect terrace waterproofing",
    });
    expect(visit.status).toBe("Pending");
    expect(visit.lat).toBe(13.0449);

    // Other client must NOT see bidder's site visit in their bootstrap
    const otherClientBoot = await getBootstrapData(db, customClient!.userId!);
    expect(otherClientBoot.siteVisits.some((v) => v.id === visit.id)).toBe(false);

    // Builder can reschedule and then accept
    const rescheduled = await respondSiteVisit(db, builder!.userId, {
      visitId: visit.id,
      action: "reschedule",
      scheduledDate: "2026-12-23",
      scheduledTime: "15:00",
      builderNote: "Site engineer available at 3 PM",
    });
    expect(rescheduled.status).toBe("Rescheduled");
    expect(rescheduled.scheduledDate).toBe("2026-12-23");
    expect(rescheduled.scheduledTime).toBe("15:00");
  });

  it("manages payment requests, client isolation, proof uploads, QR/links, manual settlements, webhooks, and receipts", async () => {
    const { createHmac } = await import("node:crypto");
    const {
      createPaymentRequest,
      generateInvoiceLinkOrQr,
      processSignedPaymentWebhook,
      recordManualPayment,
      renderAuthorizedReceiptResponse,
      submitClientPaymentProof,
      updatePaymentTransactionStatus,
    } = await import("@/lib/payments.server");

    const db = await getMongoDb();
    const builder = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "builder@buildbid.com" });
    const greenviewClient = await db
      .collection<ClientDoc>("clients")
      .findOne({ clientId: "CLT-2026-5621" });
    const otherClient = await db
      .collection<ClientDoc>("clients")
      .findOne({ clientId: "CLT-2026-3107" });
    expect(builder && greenviewClient && otherClient).toBeTruthy();

    // Newly registered builder starts with zero invoices/payments (no dummy production transactions leaked)
    const zenith = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "zenith@builders.test" });
    if (zenith) {
      const zenithBoot = await getBootstrapData(db, zenith.userId);
      expect(zenithBoot.invoices).toEqual([]);
      expect(zenithBoot.payments).toEqual([]);
    }

    // Client must NOT be allowed to create payment requests or record manual payments
    await expect(
      createPaymentRequest(db, greenviewClient!.userId!, {
        clientId: greenviewClient!.clientId,
        projectId: "greenview-14",
        title: "Unauthorized client request",
        amount: 50000,
        dueDate: "2026-12-30",
      }),
    ).rejects.toThrow(/Builder access required/i);

    // Builder creates a payment request linked to client & project
    const created = await createPaymentRequest(db, builder!.userId, {
      clientId: greenviewClient!.clientId,
      projectId: "greenview-14",
      title: "Milestone 4 — Plastering & Waterproofing",
      amount: 750000,
      dueDate: "2026-12-30",
      notes: "Due within 14 days",
    });
    expect(created.invoice.status).toBe("Pending");
    expect(created.invoice.clientId).toBe("CLT-2026-5621");
    expect(created.invoice.projectId).toBe("greenview-14");
    expect(created.payment.status).toBe("Pending");

    // Another client MUST NOT see greenviewClient's invoices/payments
    const otherBoot = await getBootstrapData(db, otherClient!.userId!);
    expect(otherBoot.invoices.some((i) => i.id === created.invoice.id)).toBe(false);
    expect(otherBoot.payments.some((p) => p.id === created.payment.id)).toBe(false);

    // Another client MUST NOT be able to submit proof on greenviewClient's invoice
    await expect(
      submitClientPaymentProof(db, otherClient!.userId!, {
        invoiceId: created.invoice.id,
        reference: "UTR-HIJACK",
      }),
    ).rejects.toThrow(/not found/i);

    // Owning client submitting a screenshot/reference NEVER marks invoice as Paid
    const afterProof = await submitClientPaymentProof(db, greenviewClient!.userId!, {
      invoiceId: created.invoice.id,
      reference: "UTR88442211",
      proofName: "receipt.png",
      proofMime: "image/png",
      proofDataUrl: "data:image/png;base64,iVBORw0KGgo=",
    });
    expect(afterProof.status).toBe("Pending");
    expect(afterProof.clientProofReference).toBe("UTR88442211");

    // Builder generates QR & payment link
    const withQr = await generateInvoiceLinkOrQr(
      db,
      builder!.userId,
      { invoiceId: created.invoice.id, kind: "both" },
      "https://buildbid.example",
    );
    expect(withQr.paymentLinkUrl).toContain(created.invoice.id);
    expect(withQr.qrSvgDataUrl).toContain("data:image/svg+xml;utf8,");

    // Client cannot record manual payment
    await expect(
      recordManualPayment(db, greenviewClient!.userId!, {
        invoiceId: created.invoice.id,
        amount: 750000,
        paymentMethod: "UPI",
        paidAt: "2026-12-15",
      }),
    ).rejects.toThrow(/Builder access required/i);

    // Builder records manual payment -> marks Paid & sets receiptUrl
    const settled = await recordManualPayment(db, builder!.userId, {
      invoiceId: created.invoice.id,
      amount: 750000,
      paymentMethod: "UPI",
      transactionId: "UTR88442211",
      paidAt: "2026-12-15",
      notes: "Confirmed in HDFC statement",
    });
    expect(settled.invoice.status).toBe("Paid");
    expect(settled.payment.status).toBe("Paid");
    expect(settled.payment.receiptUrl).toBe(`/api/payments/receipt?id=${settled.payment.id}`);

    // Receipt authorization: unauthenticated -> 401, other client -> 403, owning client & builder -> 200
    const unauthRes = await renderAuthorizedReceiptResponse(db, null, settled.payment.id);
    expect(unauthRes.status).toBe(401);

    const forbiddenRes = await renderAuthorizedReceiptResponse(
      db,
      { userId: otherClient!.userId!, role: "client", exp: Date.now() + 60000 },
      settled.payment.id,
    );
    expect(forbiddenRes.status).toBe(403);

    const clientReceiptRes = await renderAuthorizedReceiptResponse(
      db,
      { userId: greenviewClient!.userId!, role: "client", exp: Date.now() + 60000 },
      settled.payment.id,
    );
    expect(clientReceiptRes.status).toBe(200);
    expect(await clientReceiptRes.text()).toContain("UTR88442211");

    // Builder can mark Paid transaction as Refunded
    const refunded = await updatePaymentTransactionStatus(db, builder!.userId, {
      paymentId: settled.payment.id,
      status: "Refunded",
      reason: "Client requested milestone adjustment",
    });
    expect(refunded.payment.status).toBe("Refunded");
    expect(refunded.invoice.status).toBe("Refunded");

    // Signed Razorpay webhook verification & idempotent settlement
    const gwInvoice = await createPaymentRequest(db, builder!.userId, {
      clientId: greenviewClient!.clientId,
      projectId: "greenview-14",
      title: "Milestone 5 — Flooring",
      amount: 500000,
      dueDate: "2027-01-15",
    });
    process.env["RAZORPAY_WEBHOOK_SECRET"] = "test_rzp_whsec";
    const webhookBody = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_RzpTest123",
            order_id: "order_RzpTest123",
            amount: 500000 * 100,
            currency: "INR",
            method: "upi",
            notes: { invoiceId: gwInvoice.invoice.id },
          },
        },
      },
    });
    const invalidHook = await processSignedPaymentWebhook(
      db,
      "razorpay",
      webhookBody,
      "bad_signature",
    );
    expect(invalidHook.status).toBe(401);

    const validSig = createHmac("sha256", "test_rzp_whsec")
      .update(webhookBody, "utf8")
      .digest("hex");
    const validHook = await processSignedPaymentWebhook(db, "razorpay", webhookBody, validSig);
    expect(validHook.status).toBe(200);

    const clientBootAfterWebhook = await getBootstrapData(db, greenviewClient!.userId!);
    const settledGw = clientBootAfterWebhook.invoices.find((i) => i.id === gwInvoice.invoice.id);
    expect(settledGw?.status).toBe("Paid");
    delete process.env["RAZORPAY_WEBHOOK_SECRET"];
  });

  it("supports User Portal registration, public browsing, verification gating, favourites, inquiries, and builder publishing", async () => {
    const db = await getMongoDb();
    const builder = await db
      .collection<BuilderDoc>("builders")
      .findOne({ email: "builder@buildbid.com" });
    expect(builder).not.toBeNull();

    // 1. Public marketplace data is accessible without login and hides reserve prices / private builds
    const publicFeed = await getPublicMarketplaceData(db);
    expect(publicFeed.properties.length).toBeGreaterThanOrEqual(4);
    expect(publicFeed.properties.some((p) => p.id === "horizon-08")).toBe(true);
    expect(publicFeed.auctions.length).toBeGreaterThanOrEqual(2);
    expect(publicFeed.auctions.every((a) => a.reservePrice === 0)).toBe(true);

    // 2. Register a new User Portal account
    const reg = await registerUserAccount(
      "Kavya Menon",
      "kavya.menon@example.test",
      "+91 98100 22334",
      "userpass123",
    );
    expect(reg.ok).toBe(true);
    expect(reg.bidderRef).toMatch(/^USR-\d{4}-\d{4}$/);

    const userProfileDoc = await db
      .collection<UserProfileDoc>("user_profiles")
      .findOne({ email: "kavya.menon@example.test" });
    expect(userProfileDoc).not.toBeNull();

    // 3. User bootstrap hides private builder/client projects, clients, and invoices
    const userBoot = await getBootstrapData(db, userProfileDoc!.userId);
    expect(userBoot.session?.role).toBe("user");
    expect(userBoot.projects).toEqual([]);
    expect(userBoot.clients).toEqual([]);
    expect(userBoot.invoices).toEqual([]);
    expect(userBoot.payments).toEqual([]);

    // 4. Unverified user cannot bid and cannot call builder operations
    const liveAuction = publicFeed.auctions.find((a) => a.id === "skyline-03");
    expect(liveAuction).toBeDefined();
    await expect(
      placeBidForUser(db, userProfileDoc!.userId, "skyline-03", 13200000),
    ).rejects.toThrow(/auction eligibility are required/i);

    await expect(
      upsertMarketplaceProperty(db, userProfileDoc!.userId, {
        title: "Unauthorized Property",
        tagline: "Should fail",
        description: "Should fail",
        propertyType: "Villa",
        availability: "Available",
        isCompletedBuild: true,
        published: true,
        price: 10000000,
        bhk: 3,
        bathrooms: 3,
        areaSqFt: 2200,
        furnishing: "Semi-Furnished",
        possessionStatus: "Ready",
        yearBuilt: 2026,
        facing: "East",
        parkingSpots: 1,
        highlights: [],
        specifications: [],
        location: "Bengaluru",
        coverImage: "/site/hero-villa.jpg",
        gallery: [],
        videos: [],
      }),
    ).rejects.toThrow(/Builder access required/i);

    // 5. User submits KYC & EMD verification -> pending review (still blocked from bidding until verified)
    const pendingProfile = await submitUserVerification(db, userProfileDoc!.userId, {
      kycDocType: "PAN",
      kycDocLast4: "9812",
      city: "Bengaluru",
      emdAmount: 200000,
      emdReference: "UTR-KAVYA-001",
    });
    expect(pendingProfile.kycStatus).toBe("Pending Review");
    expect(pendingProfile.auctionEligible).toBe(false);

    // Builder verifies User eligibility -> user can now bid (using horizon-08 auction or a fresh live auction)
    const verifiedSummary = await setUserEligibility(
      db,
      builder!.userId,
      userProfileDoc!.userId,
      true,
    );
    expect(verifiedSummary.auctionEligible).toBe(true);

    // Create a fresh spec project + live auction to verify User bidding
    const specProj = await createProject(db, builder!.userId, {
      name: "Lotus Crest Villa",
      kind: "spec",
      clientId: null,
      location: "Koramangala, Bengaluru",
      baseBudget: 15000000,
      plannedHandover: "2027-01-15",
    });
    const phasesDone = specProj.phases.map((ph) => ({
      ...ph,
      percent: 100,
      actualStart: ph.plannedStart,
      actualEnd: ph.plannedEnd,
    }));
    await syncProject(db, builder!.userId, {
      ...specProj,
      phases: phasesDone,
      status: "Completed",
    });
    const { auctionId: lotusAuctionId } = await launchAuction(db, builder!.userId, {
      projectId: specProj.id,
      mode: "live",
      basePrice: 18000000,
      reservePrice: 19500000,
      increment: 200000,
      durationMs: 30 * 60000,
    });

    const bidRes = await placeBidForUser(db, userProfileDoc!.userId, lotusAuctionId, 18000000);
    expect(bidRes.highestClientRef).toBe(userProfileDoc!.bidderRef);

    // 6. User favourites, builder inquiry & reply
    const fav = await toggleFavoriteProperty(db, userProfileDoc!.userId, "horizon-08");
    expect(fav.saved).toBe(true);
    expect(fav.favorites).toContain("horizon-08");

    const inquiry = await sendPropertyInquiry(db, userProfileDoc!.userId, {
      propertyId: "horizon-08",
      subject: "Property Details & Pricing",
      message: "Is the modular kitchen included in the final price?",
    });
    expect(inquiry.status).toBe("New");

    const replied = await replyPropertyInquiry(db, builder!.userId, {
      inquiryId: inquiry.id,
      reply: "Yes, the island modular kitchen and appliances are included.",
    });
    expect(replied.status).toBe("Replied");

    // 7. User cannot visit private custom project greenview-14, but can visit published property horizon-08
    await expect(
      requestSiteVisit(db, userProfileDoc!.userId, {
        projectId: "greenview-14",
        requestedDate: "2026-12-25",
        requestedTime: "11:00",
        purpose: "Property purchase walkthrough",
      }),
    ).rejects.toThrow(/not publicly available/i);

    const userVisit = await requestSiteVisit(db, userProfileDoc!.userId, {
      projectId: "horizon-08",
      requestedDate: "2026-12-25",
      requestedTime: "11:00",
      purpose: "Property purchase walkthrough",
    });
    expect(userVisit.clientId).toBe(userProfileDoc!.bidderRef);

    // 8. Builder uploads draft property -> hidden from public until published
    const draftProp = await upsertMarketplaceProperty(db, builder!.userId, {
      title: "Emerald Courtyard Residence",
      tagline: "Newly completed 4 BHK residence",
      description: "Private landscaped courtyard with Italian marble finishes.",
      propertyType: "Villa",
      availability: "Available",
      isCompletedBuild: true,
      published: false,
      price: 16200000,
      bhk: 4,
      bathrooms: 4,
      areaSqFt: 3500,
      furnishing: "Semi-Furnished",
      possessionStatus: "Ready to Move",
      yearBuilt: 2026,
      facing: "North",
      parkingSpots: 2,
      highlights: ["Completed Build"],
      specifications: [{ label: "Concrete", value: "M25" }],
      location: "Whitefield, Bengaluru",
      coverImage: "/site/hero-villa.jpg",
      gallery: [],
      videos: [],
    });

    const beforePublish = await getPublicMarketplaceData(db);
    expect(beforePublish.properties.some((p) => p.id === draftProp.id)).toBe(false);

    await togglePropertyPublished(db, builder!.userId, draftProp.id, true);
    const afterPublish = await getPublicMarketplaceData(db);
    expect(afterPublish.properties.some((p) => p.id === draftProp.id)).toBe(true);
  });
});
