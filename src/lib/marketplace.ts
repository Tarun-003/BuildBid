import skylineImage from "../assets/skyline.asset.json";
import horizonImage from "../assets/horizon.asset.json";
import { filterListingsByLocation, type Coordinates } from "./google-maps";

export type PropertyType = "Villa" | "Apartment" | "Penthouse" | "Townhouse" | "Plot & Build";
export type PropertyAvailability =
  "Available" | "Upcoming Auction" | "Auction Live" | "Reserved" | "Sold";
export type PropertyFurnishing = "Unfurnished" | "Semi-Furnished" | "Fully Furnished";

export const PROPERTY_TYPES: PropertyType[] = [
  "Villa",
  "Apartment",
  "Penthouse",
  "Townhouse",
  "Plot & Build",
];

export const PROPERTY_AVAILABILITIES: PropertyAvailability[] = [
  "Available",
  "Upcoming Auction",
  "Auction Live",
  "Reserved",
  "Sold",
];

export const PROPERTY_FURNISHINGS: PropertyFurnishing[] = [
  "Unfurnished",
  "Semi-Furnished",
  "Fully Furnished",
];

export interface PropertyGalleryItem {
  id: string;
  url: string;
  caption: string;
}

export interface PropertyVideoItem {
  id: string;
  url: string;
  title: string;
}

export interface PropertySpecItem {
  label: string;
  value: string;
}

export interface MarketplaceProperty {
  id: string;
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

export type UserKycStatus = "Unverified" | "Pending Review" | "Verified";
export type UserEmdStatus = "None" | "Pending" | "Verified";
export type UserKycDocType = "Aadhaar" | "PAN" | "Passport";

export interface UserProfile {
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

export interface UserSummaryForBuilder {
  userId: string;
  bidderRef: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  kycStatus: UserKycStatus;
  kycDocType: UserKycDocType | null;
  kycDocLast4: string | null;
  emdStatus: UserEmdStatus;
  emdAmount: number;
  emdReference: string | null;
  auctionEligible: boolean;
  createdAt: string;
}

export interface PropertyInquiry {
  id: string;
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

export type BudgetRangeKey = "all" | "under-1cr" | "1cr-1.5cr" | "1.5cr-2.5cr" | "above-2.5cr";
export type PropertyCategoryFilter = "all" | "completed" | "for-sale" | "auction";
export type PropertySortOrder = "featured" | "price-asc" | "price-desc" | "area-desc";

export interface PropertySearchFilters {
  query?: string;
  budget?: BudgetRangeKey;
  minPrice?: number | null;
  maxPrice?: number | null;
  bhk?: string;
  propertyType?: string;
  category?: PropertyCategoryFilter;
  sort?: PropertySortOrder;
  center?: Coordinates | null;
  radiusKm?: number | null;
}

export const DEMO_USER = {
  email: "aarav.sharma@example.com",
  password: "user1234",
  name: "Aarav Sharma",
  phone: "+91 98112 44908",
  bidderRef: "USR-2026-9001",
};

export function generateUserBidderRef(
  existing: string[],
  year: number,
  rand: () => number = Math.random,
): string {
  for (;;) {
    const id = `USR-${year}-${String(Math.floor(rand() * 9000) + 1000)}`;
    if (!existing.includes(id)) return id;
  }
}

export type UserSignupValidation =
  | { ok: true; name: string; email: string; phone: string; password: string }
  | { ok: false; error: string };

export function validateUserSignup(
  name: string,
  email: string,
  phone: string,
  password: string,
  confirm?: string,
): UserSignupValidation {
  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedPhone = phone.trim();
  if (!trimmedName) return { ok: false, error: "Enter your full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (trimmedPhone.replace(/\D/g, "").length < 7) {
    return { ok: false, error: "Enter a valid phone number." };
  }
  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }
  if (confirm !== undefined && password !== confirm) {
    return { ok: false, error: "Passwords don't match." };
  }
  return {
    ok: true,
    name: trimmedName,
    email: normalizedEmail,
    phone: trimmedPhone,
    password,
  };
}

export function isUserAuctionEligible(
  profile: Pick<UserProfile, "kycStatus" | "emdStatus" | "auctionEligible"> | null | undefined,
): boolean {
  if (!profile) return false;
  return (
    profile.kycStatus === "Verified" &&
    profile.emdStatus === "Verified" &&
    Boolean(profile.auctionEligible)
  );
}

export function matchesBudgetRange(
  price: number,
  budget: BudgetRangeKey = "all",
  minPrice?: number | null,
  maxPrice?: number | null,
): boolean {
  if (
    typeof minPrice === "number" &&
    Number.isFinite(minPrice) &&
    minPrice > 0 &&
    price < minPrice
  ) {
    return false;
  }
  if (
    typeof maxPrice === "number" &&
    Number.isFinite(maxPrice) &&
    maxPrice > 0 &&
    price > maxPrice
  ) {
    return false;
  }
  switch (budget) {
    case "under-1cr":
      return price < 10000000;
    case "1cr-1.5cr":
      return price >= 10000000 && price <= 15000000;
    case "1.5cr-2.5cr":
      return price > 15000000 && price <= 25000000;
    case "above-2.5cr":
      return price > 25000000;
    default:
      return true;
  }
}

export function filterProperties(
  properties: MarketplaceProperty[],
  filters: PropertySearchFilters = {},
): Array<{ item: MarketplaceProperty; distanceKm: number | null }> {
  const locationFiltered = filterListingsByLocation(
    properties.map((p) => ({
      ...p,
      searchText: `${p.title} ${p.tagline} ${p.builderName} ${p.propertyType} ${p.location} ${p.formattedAddress ?? ""}`,
    })),
    {
      query: filters.center ? (filters.query ?? "") : "",
      ...(filters.center !== undefined ? { center: filters.center } : {}),
      ...(filters.radiusKm !== undefined ? { radiusKm: filters.radiusKm } : {}),
    },
  );

  const q = filters.query?.trim().toLowerCase() ?? "";
  const bhkFilter = filters.bhk ?? "all";
  const typeFilter = filters.propertyType ?? "all";
  const category = filters.category ?? "all";
  const budget = filters.budget ?? "all";

  const results: Array<{ item: MarketplaceProperty; distanceKm: number | null }> = [];
  for (const { item, distanceKm } of locationFiltered) {
    if (!item.published) continue;
    if (!filters.center && q) {
      if (!item.searchText.toLowerCase().includes(q)) continue;
    }
    if (!matchesBudgetRange(item.price, budget, filters.minPrice, filters.maxPrice)) continue;

    if (bhkFilter !== "all") {
      if (bhkFilter === "5+") {
        if (item.bhk < 5) continue;
      } else {
        const target = Number(bhkFilter);
        if (Number.isFinite(target) && item.bhk !== target) continue;
      }
    }

    if (typeFilter !== "all" && item.propertyType !== typeFilter) continue;

    if (category === "completed" && !item.isCompletedBuild) continue;
    if (category === "for-sale" && item.availability !== "Available") continue;
    if (
      category === "auction" &&
      item.availability !== "Auction Live" &&
      item.availability !== "Upcoming Auction" &&
      !item.auctionId
    ) {
      continue;
    }

    results.push({ item, distanceKm });
  }

  const sort = filters.sort ?? "featured";
  if (sort === "price-asc") {
    results.sort((a, b) => a.item.price - b.item.price);
  } else if (sort === "price-desc") {
    results.sort((a, b) => b.item.price - a.item.price);
  } else if (sort === "area-desc") {
    results.sort((a, b) => b.item.areaSqFt - a.item.areaSqFt);
  }

  return results;
}

export type ParsedVideoSource =
  | { kind: "youtube"; embedUrl: string }
  | { kind: "vimeo"; embedUrl: string }
  | { kind: "direct"; src: string };

export function parseVideoSource(url: string): ParsedVideoSource {
  const trimmed = url.trim();
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  if (ytMatch?.[1]) {
    return { kind: "youtube", embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return { kind: "vimeo", embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }
  return { kind: "direct", src: trimmed };
}

export function seedMarketplaceProperties(
  builderId: string,
  builderName: string,
  nowIso: string,
): MarketplaceProperty[] {
  return [
    {
      id: "horizon-08",
      builderId,
      builderName,
      projectId: "horizon-08",
      title: "Horizon Heights - Villa 08",
      tagline: "Completed bespoke limestone & oak-finish residence ready for immediate handover",
      description:
        "Built with M30 structural framing, engineered oak flooring across all bedrooms, Kohler signature sanitaryware, and a chef's island kitchen. Includes full 7-stage construction audit logs, waterproofing flood-test certification, and Occupancy Certificate.",
      propertyType: "Villa",
      availability: "Available",
      isCompletedBuild: true,
      published: true,
      price: 14800000,
      bhk: 4,
      bathrooms: 4,
      areaSqFt: 3650,
      plotAreaSqFt: 4200,
      furnishing: "Semi-Furnished",
      possessionStatus: "Ready to Move · Completed Build",
      yearBuilt: 2026,
      facing: "East",
      parkingSpots: 2,
      highlights: [
        "100% Completed & OC Received",
        "Engineered Oak Wood & Italian Marble Finishes",
        "Island Modular Kitchen with Built-in Appliances",
        "48-Hour Terrace Ponding Waterproofing Passed",
      ],
      specifications: [
        { label: "Concrete Grade", value: "M25 slabs · M30 columns" },
        { label: "Reinforcement Steel", value: "Fe 550D TMT — JSW Neosteel" },
        { label: "Flooring", value: "Engineered Oak Wood & Italian Marble" },
        { label: "Sanitaryware", value: "Kohler Premium + Rain Showers" },
        { label: "Windows", value: "Fenesta Acoustic uPVC" },
        { label: "RERA Reference", value: "PRM/KA/RERA/1251/308/PR/2026" },
      ],
      location: "Sarjapur Road, Bengaluru",
      formattedAddress: "Plot 08, Horizon Heights, Sarjapur Road, Bengaluru, Karnataka 560035",
      lat: 12.9121,
      lng: 77.6946,
      placeId: null,
      coverImage: horizonImage.url,
      gallery: [
        { id: "g1", url: horizonImage.url, caption: "Limestone facade & landscaped courtyard" },
        {
          id: "g2",
          url: "/site/hero-villa.jpg",
          caption: "Twilight cantilevered veranda & pool deck",
        },
        { id: "g3", url: "/site/structure.jpg", caption: "Verified structural framing stage" },
        { id: "g4", url: "/site/foundation.jpg", caption: "Plinth & waterproofing inspection" },
      ],
      videos: [
        {
          id: "v1",
          url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
          title: "Architectural Exterior & Courtyard Walkthrough",
        },
      ],
      auctionId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "skyline-03",
      builderId,
      builderName,
      projectId: "skyline-03",
      title: "Skyline Residency - Villa 03",
      tagline: "Construction Passport-certified courtyard villa open for live auction bidding",
      description:
        "Signature two-story courtyard residence featuring travertine terraces, double-height living volume, and verified RERA & structural stability certification. Open for live bidding with 3-minute anti-sniping protection.",
      propertyType: "Villa",
      availability: "Auction Live",
      isCompletedBuild: true,
      published: true,
      price: 12500000,
      bhk: 4,
      bathrooms: 4,
      areaSqFt: 3420,
      plotAreaSqFt: 3800,
      furnishing: "Semi-Furnished",
      possessionStatus: "Completed Build · Live Auction",
      yearBuilt: 2026,
      facing: "North-East",
      parkingSpots: 2,
      highlights: [
        "Verified Construction Passport CP-SKYLINE-03-2026",
        "Live Open Bidding with Anti-Sniping Protection",
        "Travertine Courtyard & Private Landscaped Lawn",
        "Passed 48-hr Terrace & Sump Leak Tests",
      ],
      specifications: [
        { label: "Concrete Grade", value: "M25 slabs · M30 columns" },
        { label: "Reinforcement Steel", value: "Fe 550D TMT — JSW Neosteel" },
        { label: "Electrical Wiring", value: "Finolex FR-LSH + Legrand Myrius" },
        { label: "Plumbing", value: "Astral CPVC / UPVC" },
        { label: "Waterproofing", value: "Dr. Fixit — Passed 48 hr Ponding Test" },
        { label: "Occupancy Certificate", value: "OC/BBMP/2026/4471" },
      ],
      location: "Hennur Road, Bengaluru",
      formattedAddress:
        "Villa 03, Skyline Residency, Hennur Main Road, Bengaluru, Karnataka 560043",
      lat: 13.0449,
      lng: 77.6412,
      placeId: null,
      coverImage: skylineImage.url,
      gallery: [
        { id: "s1", url: skylineImage.url, caption: "Travertine courtyard & evening elevation" },
        { id: "s2", url: "/site/structure.jpg", caption: "M30 column & slab casting" },
        { id: "s3", url: "/site/foundation.jpg", caption: "Footing & plinth waterproofing" },
        { id: "s4", url: "/site/excavation.jpg", caption: "Verified soil test & excavation" },
      ],
      videos: [
        {
          id: "sv1",
          url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
          title: "Skyline Villa 03 Inspection Reel",
        },
      ],
      auctionId: "skyline-03",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "veranda-courtyard-05",
      builderId,
      builderName,
      projectId: null,
      title: "The Veranda Courtyard Townhouse",
      tagline: "Turnkey 3 BHK architectural townhouse in prime Indiranagar",
      description:
        "Thoughtfully crafted urban townhouse combining natural lime-plaster facades, teakwood louvers, skylight stairwells, and EV-ready twin car bays. Available for direct sale with builder warranty.",
      propertyType: "Townhouse",
      availability: "Available",
      isCompletedBuild: true,
      published: true,
      price: 11200000,
      bhk: 3,
      bathrooms: 3,
      areaSqFt: 2480,
      plotAreaSqFt: 1850,
      furnishing: "Fully Furnished",
      possessionStatus: "Ready to Move",
      yearBuilt: 2026,
      facing: "North",
      parkingSpots: 2,
      highlights: [
        "Prime Indiranagar Quiet Tree-Lined Enclave",
        "Fully Furnished with Bespoke Teak Millwork",
        "5 kW Rooftop Solar & EV Charger Installed",
        "Direct Builder Sale — Zero Brokerage",
      ],
      specifications: [
        { label: "Concrete Grade", value: "M25 RCC Frame" },
        { label: "Flooring", value: "Large-format Italian Marble & Kota" },
        { label: "Kitchen", value: "Parallel Acrylic Quartz + Appliances" },
        { label: "Backup Power", value: "5 kW Solar Hybrid Inverter" },
        { label: "Smart Controls", value: "Legrand Home Automation Ready" },
      ],
      location: "Indiranagar, Bengaluru",
      formattedAddress: "12th Main, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038",
      lat: 12.9784,
      lng: 77.6408,
      placeId: null,
      coverImage: "/site/property-horizon.jpg",
      gallery: [
        {
          id: "v1",
          url: "/site/property-horizon.jpg",
          caption: "Timber louver & limestone facade",
        },
        { id: "v2", url: "/site/hero-villa.jpg", caption: "Private garden terrace lounge" },
      ],
      videos: [],
      auctionId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "aurelia-penthouse-12",
      builderId,
      builderName,
      projectId: null,
      title: "Aurelia Sky Penthouse — Residence 12",
      tagline: "5 BHK duplex sky residence scheduled for upcoming verified auction",
      description:
        "Ultra-luxury duplex penthouse overlooking Sankey Tank canopy with private plunge deck, wraparound travertine veranda, private elevator lobby, and full Construction Passport audit.",
      propertyType: "Penthouse",
      availability: "Upcoming Auction",
      isCompletedBuild: true,
      published: true,
      price: 26500000,
      bhk: 5,
      bathrooms: 5,
      areaSqFt: 4850,
      plotAreaSqFt: null,
      furnishing: "Fully Furnished",
      possessionStatus: "Completed Build · Upcoming Auction",
      yearBuilt: 2026,
      facing: "West",
      parkingSpots: 3,
      highlights: [
        "Private Plunge Pool & Panoramic Canopy Deck",
        "Upcoming Verified Property Auction",
        "Private Keycard Elevator Lobby",
        "Complete Structural & Waterproofing Dossier",
      ],
      specifications: [
        { label: "Concrete Grade", value: "M30 High-Strength RCC" },
        { label: "Reinforcement Steel", value: "Fe 550D TMT — JSW Neosteel" },
        { label: "Glazing", value: "Double-Glazed Low-E Acoustic Glass" },
        { label: "Sanitaryware", value: "Kohler Veil Smart Suite" },
        { label: "RERA Reference", value: "PRM/KA/RERA/1251/309/PR/2026" },
      ],
      location: "Sadashivanagar, Bengaluru",
      formattedAddress: "Sankey Tank Road, Sadashivanagar, Bengaluru, Karnataka 560080",
      lat: 13.0068,
      lng: 77.5813,
      placeId: null,
      coverImage: "/site/hero-villa.jpg",
      gallery: [
        {
          id: "a1",
          url: "/site/hero-villa.jpg",
          caption: "Evening sky terrace & warm architectural glow",
        },
        { id: "a2", url: skylineImage.url, caption: "Travertine lounge & courtyard view" },
        {
          id: "a3",
          url: "/site/property-horizon.jpg",
          caption: "Natural stone & timber detailing",
        },
      ],
      videos: [
        {
          id: "av1",
          url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
          title: "Aurelia Sky Penthouse Preview",
        },
      ],
      auctionId: "aurelia-12",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
