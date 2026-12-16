import skylineImage from "../assets/skyline.asset.json";
import horizonImage from "../assets/horizon.asset.json";
export const PHASE_NAMES = [
  "Excavation",
  "Foundation",
  "Structure/Framing",
  "Roofing",
  "MEP (Plumbing & Electrical)",
  "Flooring & Finishes",
  "Snag-List & Handover",
] as const;

export interface Phase {
  name: string;
  plannedStart: string;
  plannedEnd: string;
  actualStart: string | null;
  actualEnd: string | null;
  percent: number;
}
export interface SiteLocation {
  location: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
}

export interface SitePhotoGeo {
  lat: number;
  lng: number;
  accuracy?: number | null;
  capturedAt: string;
}

export interface SitePhotoMeta {
  id: string;
  src: string;
  area: string;
  stage: string;
  description: string;
  uploadedAt: string;
  geo?: SitePhotoGeo | null;
}

export interface SiteLog {
  id: string;
  date: string;
  weather: Weather;
  notes: string;
  photos: string[];
  photoItems?: SitePhotoMeta[];
  author: string;
}
export type Weather = "Sunny" | "Cloudy" | "Rain" | "Heavy Rain" | "Windy";
export const WEATHER: Weather[] = ["Sunny", "Cloudy", "Rain", "Heavy Rain", "Windy"];
export interface ChangeOrder {
  id: string;
  title: string;
  description: string;
  cost: number;
  days: number;
  status: "Pending" | "Approved";
  createdAt: string;
  signedBy?: string;
  signedAt?: string;
}
export interface Snag {
  id: string;
  room: string;
  description: string;
  resolved: boolean;
  loggedAt: string;
}
export interface Project {
  id: string;
  name: string;
  kind: "custom" | "spec";
  clientId: string | null;
  location: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
  baseBudget: number;
  plannedHandover: string;
  status: "Under Construction" | "Completed" | "Released for Bid" | "Reserved";
  passportId: string | null;
  phases: Phase[];
  logs: SiteLog[];
  changeOrders: ChangeOrder[];
  selections: Record<string, string>;
  snags: Snag[];
  image?: string;
}

export interface FinishOption {
  id: string;
  name: string;
  detail: string;
  price: number;
  swatch: string;
}
export interface FinishCategory {
  id: string;
  name: string;
  options: FinishOption[];
}
// price = add-on over the base budget (INR). swatch = oklch colour used for the preview chip.
export const FINISH_CATALOG: FinishCategory[] = [
  {
    id: "flooring",
    name: "Flooring Tiles",
    options: [
      {
        id: "vit",
        name: "Vitrified 2x2 (Standard)",
        detail: "Glossy ivory, 2400 sq ft",
        price: 0,
        swatch: "oklch(0.93 0.02 85)",
      },
      {
        id: "marble",
        name: "Italian Marble Look",
        detail: "Large-format 4x2 slabs",
        price: 285000,
        swatch: "oklch(0.95 0.005 250)",
      },
      {
        id: "wood",
        name: "Engineered Oak Wood",
        detail: "Bedrooms + living",
        price: 420000,
        swatch: "oklch(0.62 0.08 60)",
      },
    ],
  },
  {
    id: "sanitary",
    name: "Sanitaryware",
    options: [
      {
        id: "std",
        name: "Hindware Classic (Standard)",
        detail: "4 bathrooms",
        price: 0,
        swatch: "oklch(0.97 0 0)",
      },
      {
        id: "jaquar",
        name: "Jaquar Signature",
        detail: "Wall-hung + concealed",
        price: 165000,
        swatch: "oklch(0.85 0.01 250)",
      },
      {
        id: "kohler",
        name: "Kohler Premium",
        detail: "Rain showers, smart WCs",
        price: 310000,
        swatch: "oklch(0.3 0.01 250)",
      },
    ],
  },
  {
    id: "paint",
    name: "Paint Shades",
    options: [
      {
        id: "white",
        name: "Classic White (Standard)",
        detail: "Asian Paints Royale",
        price: 0,
        swatch: "oklch(0.98 0.005 90)",
      },
      {
        id: "sage",
        name: "Sage Green Accent",
        detail: "Living + master bed",
        price: 28000,
        swatch: "oklch(0.72 0.05 150)",
      },
      {
        id: "terracotta",
        name: "Terracotta Warm",
        detail: "Exterior + feature walls",
        price: 45000,
        swatch: "oklch(0.62 0.12 45)",
      },
    ],
  },
  {
    id: "kitchen",
    name: "Modular Kitchen",
    options: [
      {
        id: "basic",
        name: "L-Shape Laminate (Standard)",
        detail: "Granite counter",
        price: 0,
        swatch: "oklch(0.8 0.03 70)",
      },
      {
        id: "acrylic",
        name: "Parallel Acrylic Gloss",
        detail: "Quartz counter, soft-close",
        price: 240000,
        swatch: "oklch(0.35 0.03 255)",
      },
      {
        id: "island",
        name: "Island Kitchen Premium",
        detail: "Built-in appliances",
        price: 520000,
        swatch: "oklch(0.55 0.02 40)",
      },
    ],
  },
];

export const DEFAULT_SELECTIONS: Record<string, string> = {
  flooring: "vit",
  sanitary: "std",
  paint: "white",
  kitchen: "basic",
};

export const ROOMS = [
  "Living Room",
  "Kitchen",
  "Master Bedroom",
  "Bedroom 2",
  "Bedroom 3",
  "Bathrooms",
  "Balcony/Terrace",
  "Exterior",
];
export const PHOTO_AREAS = [...ROOMS, "Site Perimeter", "Foundation & Plinth", "Terrace / Roof"];

const DAY = 86400000;
export const addDays = (iso: string, n: number) =>
  new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / DAY);

/** Build the 7 standard construction phases evenly across [startDate, plannedHandover]. */
export function createDefaultPhases(startDate: string, plannedHandover: string): Phase[] {
  const totalDays = Math.max(PHASE_NAMES.length * 7, daysBetween(startDate, plannedHandover));
  const span = totalDays / PHASE_NAMES.length;
  return PHASE_NAMES.map((name, i) => {
    const startOffset = Math.round(i * span);
    const endOffset =
      i === PHASE_NAMES.length - 1
        ? totalDays
        : Math.max(startOffset + 1, Math.round((i + 1) * span) - 1);
    return {
      name,
      plannedStart: addDays(startDate, startOffset),
      plannedEnd: addDays(startDate, endOffset),
      actualStart: null,
      actualEnd: null,
      percent: 0,
    };
  });
}

/** Generate a unique URL-safe project slug from a project name. */
export function generateProjectSlug(name: string, existingIds: string[]): string {
  const base =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "project";
  if (!existingIds.includes(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!existingIds.includes(candidate)) return candidate;
  }
}

export const overallProgress = (p: Project) =>
  Math.round(p.phases.reduce((s, ph) => s + ph.percent, 0) / Math.max(1, p.phases.length));

/** Days the latest finished phase ended past its plan (slips cascade to later phases). */
export function scheduleSlip(p: Project): number {
  const done = p.phases.filter((ph) => ph.actualEnd);
  const last = done[done.length - 1];
  if (!last?.actualEnd) return 0;
  return Math.max(0, daysBetween(last.plannedEnd, last.actualEnd));
}

export const approvedDays = (p: Project) =>
  p.changeOrders.filter((c) => c.status === "Approved").reduce((s, c) => s + c.days, 0);
export const projectedHandover = (p: Project) =>
  addDays(p.plannedHandover, scheduleSlip(p) + approvedDays(p));

export const selectionsCost = (p: Project) =>
  FINISH_CATALOG.reduce(
    (s, cat) => s + (cat.options.find((o) => o.id === p.selections[cat.id])?.price ?? 0),
    0,
  );
export const approvedCOCost = (p: Project) =>
  p.changeOrders.filter((c) => c.status === "Approved").reduce((s, c) => s + c.cost, 0);
export const totalBudget = (p: Project) => p.baseBudget + selectionsCost(p) + approvedCOCost(p);

export const canRelease = (p: Project) =>
  p.kind === "spec" &&
  overallProgress(p) === 100 &&
  p.status !== "Released for Bid" &&
  p.status !== "Reserved";

export function setPhasePercent(p: Project, i: number, percent: number, today: string): Project {
  const pct = Math.max(0, Math.min(100, Math.round(percent)));
  const phases = p.phases.map((ph, j) =>
    j !== i
      ? ph
      : {
          ...ph,
          percent: pct,
          actualStart: ph.actualStart ?? (pct > 0 ? today : null),
          actualEnd: pct === 100 ? (ph.actualEnd ?? today) : null,
        },
  );
  const next = { ...p, phases };
  return {
    ...next,
    status:
      p.status === "Released for Bid" || p.status === "Reserved"
        ? p.status
        : overallProgress(next) === 100
          ? "Completed"
          : "Under Construction",
  };
}

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
export const formatDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function phases(rows: [string, string, string | null, string | null, number][]): Phase[] {
  return rows.map(([ps, pe, as, ae, pct], i) => ({
    name: PHASE_NAMES[i] ?? "",
    plannedStart: ps,
    plannedEnd: pe,
    actualStart: as,
    actualEnd: ae,
    percent: pct,
  }));
}

export const SEED_PROJECTS: Project[] = [
  {
    id: "greenview-14",
    name: "Greenview Villa - Plot 14",
    kind: "custom",
    clientId: "CLT-2026-5621",
    location: "Whitefield, Bengaluru",
    baseBudget: 8500000,
    plannedHandover: "2027-06-30",
    status: "Under Construction",
    passportId: null,
    phases: phases([
      ["2026-08-01", "2026-08-20", "2026-08-01", "2026-08-22", 100],
      ["2026-08-21", "2026-09-25", "2026-08-23", "2026-10-02", 100],
      ["2026-09-26", "2026-12-20", "2026-10-03", null, 60],
      ["2026-12-21", "2027-01-31", null, null, 0],
      ["2027-02-01", "2027-03-31", null, null, 0],
      ["2027-04-01", "2027-05-31", null, null, 0],
      ["2027-06-01", "2027-06-30", null, null, 0],
    ]),
    logs: [
      {
        id: "l3",
        date: "2026-12-05",
        weather: "Sunny",
        notes:
          "First-floor column shuttering complete. Rebar inspection passed by structural engineer. Slab pour scheduled for Dec 9.",
        photos: ["/site/structure.jpg"],
        author: "Site Engineer – Karthik",
      },
      {
        id: "l2",
        date: "2026-10-01",
        weather: "Rain",
        notes: "Foundation curing extended 2 days due to rain. Plinth beam waterproofing applied.",
        photos: ["/site/foundation.jpg"],
        author: "Site Engineer – Karthik",
      },
      {
        id: "l1",
        date: "2026-08-03",
        weather: "Sunny",
        notes:
          "Excavation started. Boundary marking verified with survey; soil test report shared.",
        photos: ["/site/excavation.jpg"],
        author: "Site Engineer – Karthik",
      },
    ],
    changeOrders: [
      {
        id: "co1",
        title: "Additional master-bedroom balcony",
        description: "Cantilevered 6x10 ft balcony with MS railing on the first floor.",
        cost: 185000,
        days: 10,
        status: "Approved",
        createdAt: "2026-10-10",
        signedBy: "CLT-2026-5621",
        signedAt: "2026-10-12",
      },
      {
        id: "co2",
        title: "Upgrade main door to solid teak",
        description: "Replace flush door with 8 ft solid Burma teak, brass hardware.",
        cost: 68000,
        days: 4,
        status: "Pending",
        createdAt: "2026-12-02",
      },
    ],
    selections: { flooring: "marble", sanitary: "std", paint: "white", kitchen: "basic" },
    snags: [],
  },
  {
    id: "horizon-08",
    name: "Horizon Heights - Villa 08",
    kind: "spec",
    clientId: null,
    location: "Sarjapur Road, Bengaluru",
    image: horizonImage.url,
    baseBudget: 12400000,
    plannedHandover: "2026-11-30",
    status: "Completed",
    passportId: null,
    phases: phases([
      ["2025-12-01", "2025-12-20", "2025-12-01", "2025-12-19", 100],
      ["2025-12-21", "2026-02-10", "2025-12-20", "2026-02-12", 100],
      ["2026-02-11", "2026-05-15", "2026-02-13", "2026-05-14", 100],
      ["2026-05-16", "2026-06-30", "2026-05-15", "2026-06-28", 100],
      ["2026-07-01", "2026-08-31", "2026-06-29", "2026-08-30", 100],
      ["2026-09-01", "2026-10-31", "2026-08-31", "2026-10-29", 100],
      ["2026-11-01", "2026-11-30", "2026-10-30", "2026-11-28", 100],
    ]),
    logs: [
      {
        id: "h1",
        date: "2026-11-28",
        weather: "Sunny",
        notes:
          "Final snag walk-through closed. Occupancy certificate received. Deep cleaning done.",
        photos: [],
        author: "Project Manager – Meera",
      },
    ],
    changeOrders: [],
    selections: { flooring: "wood", sanitary: "kohler", paint: "sage", kitchen: "island" },
    snags: [
      {
        id: "s1",
        room: "Master Bedroom",
        description: "Wardrobe shutter misaligned",
        resolved: true,
        loggedAt: "2026-11-20",
      },
      {
        id: "s2",
        room: "Bathrooms",
        description: "Grout gap near shower tray",
        resolved: true,
        loggedAt: "2026-11-20",
      },
    ],
  },
];

const horizon = SEED_PROJECTS[1];
if (horizon) {
  SEED_PROJECTS.push({
    ...horizon,
    id: "skyline-03",
    name: "Skyline Residency - Villa 03",
    location: "Hennur Road, Bengaluru",
    image: skylineImage.url,
    baseBudget: 11800000,
    status: "Released for Bid",
    passportId: "CP-SKYLINE-03-2026",
    logs: [
      {
        id: "k3",
        date: "2026-11-20",
        weather: "Sunny",
        notes: "Handover-ready. Final finishes and landscaping complete.",
        photos: [skylineImage.url],
        author: "Project Manager – Meera",
      },
      {
        id: "k2",
        date: "2026-03-10",
        weather: "Cloudy",
        notes: "Ground-floor columns cast with M30 concrete; cube tests passed.",
        photos: ["/site/structure.jpg"],
        author: "Site Engineer – Karthik",
      },
      {
        id: "k1",
        date: "2026-01-15",
        weather: "Sunny",
        notes: "Footings poured and cured; plinth beam waterproofed.",
        photos: ["/site/foundation.jpg", "/site/excavation.jpg"],
        author: "Site Engineer – Karthik",
      },
    ],
  });
}
