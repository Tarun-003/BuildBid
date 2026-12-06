import { describe, expect, it } from "vitest";
import { acceptWinningBid, highestBid, placeBid, seedAuctions, setAutoBid, type Auction } from "../lib/auction";

const NOW = 1_800_000_000_000;
const base = () => seedAuctions(NOW)[0] as Auction;
const rohan = { clientId: "CLT-2026-3107", name: "Rohan Kapoor", emdVerified: true };

describe("auction rules", () => {
  it("unverified EMD clients cannot bid", () => {
    expect(placeBid(base(), { ...rohan, emdVerified: false }, 20000000, NOW).ok).toBe(false);
  });
  it("bid must be at least highest + increment", () => {
    expect(placeBid(base(), rohan, 13150000, NOW).ok).toBe(false);
  });
  it("rival auto-bid answers one increment above, up to its max", () => {
    const r = placeBid({ ...base(), autoBids: {} }, rohan, 13200000, NOW);
    expect(r.ok && highestBid(r.auction)?.clientId).toBe(rohan.clientId);
    const r2 = placeBid(base(), rohan, 13200000, NOW);
    expect(r2.ok && highestBid(r2.auction)?.amount).toBe(13300000); // Neha's auto-bid
    const r3 = placeBid(base(), rohan, 13600000, NOW);
    expect(r3.ok && highestBid(r3.auction)?.clientId).toBe(rohan.clientId); // beyond Neha's max
  });
  it("two auto-bidders climb in increments until the lower max is used up", () => {
    const r = setAutoBid(base(), rohan, 15000000, NOW);
    const h = r.ok ? highestBid(r.auction) : null;
    expect(h?.clientId).toBe(rohan.clientId);
    expect(h?.amount).toBe(13600000);
  });
  it("a bid in the final 2 minutes adds 3 minutes", () => {
    const a = { ...base(), endsAt: NOW + 90_000, autoBids: {} };
    const r = placeBid(a, rohan, 13200000, NOW);
    expect(r.ok && r.auction.endsAt).toBe(NOW + 90_000 + 180_000);
    const r2 = placeBid({ ...a, endsAt: NOW + 10 * 60_000 }, rohan, 13200000, NOW);
    expect(r2.ok && r2.auction.endsAt).toBe(NOW + 10 * 60_000);
  });
  it("accepting the winning bid reserves the home with a 48h token invoice", () => {
    const a = acceptWinningBid(base(), NOW);
    expect(a.status).toBe("Reserved");
    expect(a.winner?.amount).toBe(13100000);
    expect(a.invoice?.dueAt).toBe(NOW + 48 * 3600000);
  });
  it("sealed tender: no bidding after it ends", () => {
    const a = { ...base(), mode: "sealed" as const, endsAt: NOW - 1 };
    expect(placeBid(a, rohan, 13000000, NOW).ok).toBe(false);
  });
});
