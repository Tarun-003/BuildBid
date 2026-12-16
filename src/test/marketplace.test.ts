import { describe, expect, it } from "vitest";
import { effectiveStatus, placeBid, seedAuctions } from "@/lib/auction";
import {
  filterProperties,
  isUserAuctionEligible,
  parseVideoSource,
  seedMarketplaceProperties,
  validateUserSignup,
} from "@/lib/marketplace";

describe("Marketplace & User Portal rules", () => {
  it("validates user signup fields accurately", () => {
    expect(validateUserSignup("", "a@b.com", "9876543210", "password123").ok).toBe(false);
    expect(validateUserSignup("Aarav", "not-an-email", "9876543210", "password123").ok).toBe(false);
    expect(validateUserSignup("Aarav", "a@b.com", "123", "password123").ok).toBe(false);
    expect(validateUserSignup("Aarav", "a@b.com", "9876543210", "short").ok).toBe(false);
    expect(validateUserSignup("Aarav", "a@b.com", "9876543210", "password123", "mismatch").ok).toBe(
      false,
    );

    const valid = validateUserSignup(
      "  Aarav Sharma ",
      "AARAV@Example.com",
      "+91 98112 44908",
      "password123",
      "password123",
    );
    expect(valid).toEqual({
      ok: true,
      name: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "+91 98112 44908",
      password: "password123",
    });
  });

  it("enforces KYC + EMD + auctionEligible before allowing bids", () => {
    expect(isUserAuctionEligible(null)).toBe(false);
    expect(
      isUserAuctionEligible({
        kycStatus: "Pending Review",
        emdStatus: "Pending",
        auctionEligible: false,
      }),
    ).toBe(false);
    expect(
      isUserAuctionEligible({
        kycStatus: "Verified",
        emdStatus: "Pending",
        auctionEligible: true,
      }),
    ).toBe(false);
    expect(
      isUserAuctionEligible({
        kycStatus: "Verified",
        emdStatus: "Verified",
        auctionEligible: true,
      }),
    ).toBe(true);
  });

  it("filters and sorts published properties by location, budget, BHK, type, and category", () => {
    const props = seedMarketplaceProperties("b1", "Vikram Rao", "2026-12-01T00:00:00Z");
    props.push({
      ...props[0]!,
      id: "draft-hidden",
      title: "Unpublished Draft Villa",
      published: false,
    });

    // Unpublished property must never appear
    const all = filterProperties(props, {});
    expect(all.some((x) => x.item.id === "draft-hidden")).toBe(false);
    expect(all).toHaveLength(4);

    // Location search
    expect(filterProperties(props, { query: "Indiranagar" }).map((x) => x.item.id)).toEqual([
      "veranda-courtyard-05",
    ]);

    // Budget range
    expect(filterProperties(props, { budget: "above-2.5cr" }).map((x) => x.item.id)).toEqual([
      "aurelia-penthouse-12",
    ]);

    // BHK 5+
    expect(filterProperties(props, { bhk: "5+" }).map((x) => x.item.id)).toEqual([
      "aurelia-penthouse-12",
    ]);

    // Property type & sort
    const villas = filterProperties(props, { propertyType: "Villa", sort: "price-asc" });
    expect(villas.map((x) => x.item.id)).toEqual(["skyline-03", "horizon-08"]);

    // Auctions category includes live + upcoming auctions
    const auctionsOnly = filterProperties(props, { category: "auction" });
    expect(auctionsOnly.map((x) => x.item.id).sort()).toEqual([
      "aurelia-penthouse-12",
      "skyline-03",
    ]);
  });

  it("parses YouTube, Vimeo, and direct video URLs", () => {
    expect(parseVideoSource("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual({
      kind: "youtube",
      embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    });
    expect(parseVideoSource("https://vimeo.com/123456789")).toEqual({
      kind: "vimeo",
      embedUrl: "https://player.vimeo.com/video/123456789",
    });
    expect(parseVideoSource("https://cdn.example.com/tour.mp4")).toEqual({
      kind: "direct",
      src: "https://cdn.example.com/tour.mp4",
    });
  });

  it("treats scheduled upcoming auctions as Upcoming and blocks bidding until startsAt", () => {
    const now = 1_700_000_000_000;
    const [, upcoming] = seedAuctions(now);
    expect(upcoming).toBeDefined();
    expect(effectiveStatus(upcoming!, now)).toBe("Upcoming");

    const blocked = placeBid(
      upcoming!,
      { clientId: "USR-2026-9001", name: "Aarav", emdVerified: true },
      upcoming!.basePrice,
      now,
    );
    expect(blocked.ok).toBe(false);

    // Once start time is reached, auction transitions to Live
    const afterStart = upcoming!.startsAt! + 1000;
    expect(effectiveStatus(upcoming!, afterStart)).toBe("Live");
    const allowed = placeBid(
      upcoming!,
      { clientId: "USR-2026-9001", name: "Aarav", emdVerified: true },
      upcoming!.basePrice,
      afterStart,
    );
    expect(allowed.ok).toBe(true);
  });
});
