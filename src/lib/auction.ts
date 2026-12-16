import skylineImage from "../assets/skyline.asset.json";
export type AuctionMode = "live" | "sealed";
export type AuctionStatus = "Upcoming" | "Live" | "Paused" | "Ended" | "Reserved";
export interface Bid {
  clientId: string;
  name: string;
  amount: number;
  at: number;
  auto?: boolean;
}
export interface Bidder {
  clientId: string;
  name: string;
}
export interface Invoice {
  id: string;
  amount: number;
  issuedAt: number;
  dueAt: number;
}
export interface BuildSpecs {
  concrete: string;
  steel: string;
  cement: string;
  brands: { item: string; brand: string }[];
  waterproofing: { check: string; result: string; date: string }[];
  documents: { name: string; ref: string }[];
}
export interface Auction {
  id: string;
  projectId: string;
  title: string;
  location: string;
  image: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
  mode: AuctionMode;
  basePrice: number;
  reservePrice: number;
  increment: number;
  startsAt?: number | null;
  endsAt: number;
  pausedRemaining: number | null;
  status: AuctionStatus;
  bids: Bid[];
  autoBids: Record<string, number>;
  winner: Bid | null;
  invoice: Invoice | null;
  specs: BuildSpecs;
  extensions: number;
}

const MIN = 60000;
export const SNIPE_WINDOW = 2 * MIN;
export const SNIPE_EXTENSION = 3 * MIN;
export const TOKEN_RATE = 0.02;
export const TOKEN_HOURS = 48;

export const highestBid = (a: Auction): Bid | null =>
  a.bids.reduce<Bid | null>((h, b) => (!h || b.amount > h.amount ? b : h), null);
export const minNextBid = (a: Auction) => {
  const h = highestBid(a);
  return h ? h.amount + a.increment : a.basePrice;
};
export const remainingMs = (a: Auction, now: number) =>
  a.status === "Paused"
    ? (a.pausedRemaining ?? 0)
    : typeof a.startsAt === "number" && now < a.startsAt
      ? Math.max(0, a.startsAt - now)
      : Math.max(0, a.endsAt - now);
/** Status shown to users: supports scheduled Upcoming start times and Ended expiration. */
export const effectiveStatus = (a: Auction, now: number): AuctionStatus => {
  if (a.status === "Reserved" || a.status === "Paused" || a.status === "Ended") return a.status;
  if (typeof a.startsAt === "number" && now < a.startsAt) return "Upcoming";
  if (now >= a.endsAt) return "Ended";
  return "Live";
};
export const reserveMet = (a: Auction) => (highestBid(a)?.amount ?? 0) >= a.reservePrice;

export type BidResult = { ok: true; auction: Auction } | { ok: false; error: string };

function antiSnipe(a: Auction, now: number): Auction {
  return a.endsAt - now <= SNIPE_WINDOW
    ? { ...a, endsAt: a.endsAt + SNIPE_EXTENSION, extensions: a.extensions + 1 }
    : a;
}

/** Let auto-bidders answer each other in increments until no one can top the leader. */
export function resolveAutoBids(a: Auction, now: number, names: Record<string, string>): Auction {
  if (a.mode === "sealed") return a;
  let cur = a;
  for (let i = 0; i < 500; i++) {
    const lead = highestBid(cur);
    const next = minNextBid(cur);
    const rival = Object.entries(cur.autoBids)
      .filter(([id, max]) => id !== lead?.clientId && max >= next)
      .sort((x, y) => y[1] - x[1])[0];
    if (!rival) break;
    const [id] = rival;
    cur = antiSnipe(
      {
        ...cur,
        bids: [
          ...cur.bids,
          { clientId: id, name: names[id] ?? id, amount: next, at: now, auto: true },
        ],
      },
      now,
    );
  }
  return cur;
}

export function placeBid(
  a: Auction,
  bidder: Bidder & { emdVerified: boolean },
  amount: number,
  now: number,
  names: Record<string, string> = {},
): BidResult {
  if (!bidder.emdVerified)
    return { ok: false, error: "Your EMD isn't verified yet, so you can't bid." };
  if (effectiveStatus(a, now) !== "Live")
    return { ok: false, error: "This auction isn't accepting bids right now." };
  if (!Number.isFinite(amount) || amount <= 0)
    return { ok: false, error: "Enter a valid bid amount." };
  if (a.mode === "sealed") {
    if (amount < a.basePrice)
      return { ok: false, error: "Tender must be at least the starting price." };
    const bids = [
      ...a.bids.filter((b) => b.clientId !== bidder.clientId),
      { ...bidder, amount, at: now },
    ];
    return { ok: true, auction: antiSnipe({ ...a, bids }, now) };
  }
  const min = minNextBid(a);
  if (highestBid(a)?.clientId === bidder.clientId)
    return { ok: false, error: "You're already the highest bidder." };
  if (amount < min) return { ok: false, error: `Bid must be at least ${min}.` };
  const placed = antiSnipe(
    { ...a, bids: [...a.bids, { clientId: bidder.clientId, name: bidder.name, amount, at: now }] },
    now,
  );
  return {
    ok: true,
    auction: resolveAutoBids(placed, now, { ...names, [bidder.clientId]: bidder.name }),
  };
}

export function setAutoBid(
  a: Auction,
  bidder: Bidder & { emdVerified: boolean },
  max: number,
  now: number,
  names: Record<string, string> = {},
): BidResult {
  if (!bidder.emdVerified)
    return { ok: false, error: "Your EMD isn't verified yet, so you can't bid." };
  if (effectiveStatus(a, now) !== "Live")
    return { ok: false, error: "This auction isn't accepting bids right now." };
  if (!Number.isFinite(max)) return { ok: false, error: "Enter a valid auto-bid limit." };
  if (max < minNextBid(a))
    return { ok: false, error: "Max auto-bid must be above the next minimum bid." };
  const withMax = { ...a, autoBids: { ...a.autoBids, [bidder.clientId]: max } };
  return {
    ok: true,
    auction: resolveAutoBids(withMax, now, { ...names, [bidder.clientId]: bidder.name }),
  };
}

export const pauseAuction = (a: Auction, now: number): Auction => ({
  ...a,
  status: "Paused",
  pausedRemaining: Math.max(0, a.endsAt - now),
});
export const resumeAuction = (a: Auction, now: number): Auction => ({
  ...a,
  status: "Live",
  endsAt: now + (a.pausedRemaining ?? 0),
  pausedRemaining: null,
});
export const extendAuction = (a: Auction, ms: number, now: number): Auction =>
  a.status === "Paused"
    ? { ...a, pausedRemaining: (a.pausedRemaining ?? 0) + ms }
    : { ...a, status: "Live", endsAt: Math.max(a.endsAt, now) + ms };

export function acceptWinningBid(a: Auction, now: number): Auction {
  const w = highestBid(a);
  if (
    !w ||
    !reserveMet(a) ||
    a.status === "Reserved" ||
    (a.mode === "sealed" && effectiveStatus(a, now) !== "Ended")
  )
    return a;
  return {
    ...a,
    status: "Reserved",
    winner: w,
    pausedRemaining: null,
    endsAt: Math.min(a.endsAt, now),
    invoice: {
      id: `BTI-${a.id.toUpperCase()}-${String(now).slice(-5)}`,
      amount: Math.round(w.amount * TOKEN_RATE),
      issuedAt: now,
      dueAt: now + TOKEN_HOURS * 3600000,
    },
  };
}

export function formatCountdown(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
export const formatLakh = (n: number) =>
  n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : `₹${(n / 1e5).toFixed(2)} L`;

export const STANDARD_SPECS: BuildSpecs = {
  concrete: "M25 (slabs, beams) · M30 (columns)",
  steel: "Fe 550D TMT — JSW Neosteel",
  cement: "UltraTech OPC 53 Grade",
  brands: [
    { item: "Electrical wiring", brand: "Finolex FR-LSH" },
    { item: "Plumbing (CPVC/UPVC)", brand: "Astral" },
    { item: "Switches", brand: "Legrand Myrius" },
    { item: "Windows", brand: "Fenesta uPVC" },
    { item: "Waterproofing chemicals", brand: "Dr. Fixit" },
  ],
  waterproofing: [
    { check: "Terrace ponding test (48 hr)", result: "Passed — no seepage", date: "2026-06-30" },
    { check: "Bathroom flood test", result: "Passed", date: "2026-08-12" },
    { check: "Sump & overhead tank leak test", result: "Passed", date: "2026-08-20" },
  ],
  documents: [
    { name: "RERA Registration", ref: "PRM/KA/RERA/1251/308/PR/2026" },
    { name: "Occupancy Certificate", ref: "OC/BBMP/2026/4471" },
    { name: "Structural Stability Certificate", ref: "SSC-2026-0917" },
    { name: "Approved Building Plan", ref: "BBMP/LP/2025/2210" },
  ],
};

export function seedAuctions(now: number): Auction[] {
  return [
    {
      id: "skyline-03",
      projectId: "skyline-03",
      title: "Skyline Residency - Villa 03",
      location: "Hennur Road, Bengaluru",
      image: skylineImage.url,
      mode: "live",
      basePrice: 12500000,
      reservePrice: 14000000,
      increment: 100000,
      startsAt: null,
      endsAt: now + 25 * MIN,
      pausedRemaining: null,
      status: "Live",
      extensions: 0,
      bids: [
        { clientId: "CLT-2026-7744", name: "Arjun Shetty", amount: 12500000, at: now - 40 * MIN },
        { clientId: "CLT-2026-6218", name: "Neha Gupta", amount: 12800000, at: now - 22 * MIN },
        { clientId: "CLT-2026-7744", name: "Arjun Shetty", amount: 13100000, at: now - 6 * MIN },
      ],
      autoBids: { "CLT-2026-6218": 13600000 },
      winner: null,
      invoice: null,
      specs: STANDARD_SPECS,
    },
    {
      id: "aurelia-12",
      projectId: "aurelia-penthouse-12",
      title: "Aurelia Sky Penthouse — Residence 12",
      location: "Sadashivanagar, Bengaluru",
      formattedAddress: "Sankey Tank Road, Sadashivanagar, Bengaluru, Karnataka 560080",
      lat: 13.0068,
      lng: 77.5813,
      placeId: null,
      image: "/site/hero-villa.jpg",
      mode: "live",
      basePrice: 26500000,
      reservePrice: 29000000,
      increment: 250000,
      startsAt: now + 120 * MIN,
      endsAt: now + 240 * MIN,
      pausedRemaining: null,
      status: "Upcoming",
      extensions: 0,
      bids: [],
      autoBids: {},
      winner: null,
      invoice: null,
      specs: STANDARD_SPECS,
    },
  ];
}
