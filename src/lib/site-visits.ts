export type SiteVisitStatus = "Pending" | "Accepted" | "Rescheduled" | "Rejected";

export const SITE_VISIT_PURPOSES = [
  "Pre-bid property inspection",
  "Progress walkthrough",
  "Finish & material review",
  "Snag-list review",
  "General site visit",
] as const;

export interface SiteVisit {
  id: string;
  projectId: string;
  projectName: string;
  auctionId?: string | null;
  clientId: string;
  clientName: string;
  location: string;
  formattedAddress?: string | null;
  lat?: number | null;
  lng?: number | null;
  placeId?: string | null;
  requestedDate: string;
  requestedTime: string;
  scheduledDate: string;
  scheduledTime: string;
  purpose: string;
  notes: string;
  builderNote?: string | null;
  status: SiteVisitStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RequestSiteVisitInput {
  projectId: string;
  auctionId?: string | null;
  requestedDate: string;
  requestedTime: string;
  purpose: string;
  notes?: string;
}

export interface RespondSiteVisitInput {
  visitId: string;
  action: "accept" | "reject" | "reschedule";
  scheduledDate?: string;
  scheduledTime?: string;
  builderNote?: string;
}

export function isValidIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function isValidTime24(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function validateSiteVisitInput(input: RequestSiteVisitInput): string | null {
  if (!input.projectId.trim()) return "Select a project for the site visit.";
  if (!isValidIsoDate(input.requestedDate)) return "Choose a valid visit date.";
  if (!isValidTime24(input.requestedTime)) return "Choose a valid visit time.";
  if (!input.purpose.trim()) return "Specify the purpose of your visit.";
  return null;
}

export function formatVisitSlot(date: string, time: string): string {
  const formattedDate = new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr ?? 0);
  const m = Number(mStr ?? 0);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${formattedDate} · ${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}
