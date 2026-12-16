export type ClientType = "Custom Build Client" | "Auction Bidder";
export type ClientStatus = "Pending Activation" | "Active";

export interface Client {
  clientId: string;
  name: string;
  phone: string;
  email: string;
  type: ClientType;
  status: ClientStatus;
  activationCode: string;
  password: string | null;
  emdVerified: boolean;
  createdAt: string;
}

export function generateClientId(
  existing: string[],
  year: number,
  rand: () => number = Math.random,
): string {
  for (;;) {
    const id = `CLT-${year}-${String(Math.floor(rand() * 9000) + 1000)}`;
    if (!existing.includes(id)) return id;
  }
}

export function generateActivationCode(rand: () => number = Math.random): string {
  return String(Math.floor(rand() * 900000) + 100000);
}

export type Result = { ok: true; client: Client } | { ok: false; error: string };

export type BuilderSignupResult =
  { ok: true; name: string; email: string; password: string } | { ok: false; error: string };

/** Validate builder registration fields consistently across client and server. */
export function validateBuilderSignup(
  name: string,
  email: string,
  password: string,
  confirm?: string,
): BuilderSignupResult {
  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!trimmedName) return { ok: false, error: "Enter your name or company name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (confirm !== undefined && password !== confirm)
    return { ok: false, error: "Passwords don't match." };
  return { ok: true, name: trimmedName, email: normalizedEmail, password };
}

export function activateClient(
  clients: Client[],
  clientId: string,
  code: string,
  password: string,
): Result {
  const c = clients.find((x) => x.clientId === clientId.trim().toUpperCase());
  if (!c) return { ok: false, error: "No client found with that Client ID." };
  if (c.status === "Active")
    return { ok: false, error: "This Client ID is already activated. Please log in." };
  if (c.activationCode !== code.trim())
    return { ok: false, error: "Activation code is incorrect." };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  return { ok: true, client: { ...c, status: "Active", password } };
}

export function loginClient(clients: Client[], clientId: string, password: string): Result {
  const c = clients.find((x) => x.clientId === clientId.trim().toUpperCase());
  if (!c) return { ok: false, error: "No client found with that Client ID." };
  if (c.status !== "Active")
    return { ok: false, error: "This account isn't activated yet. Use the Activate tab first." };
  if (c.password !== password) return { ok: false, error: "Incorrect password." };
  return { ok: true, client: c };
}

export const SEED_CLIENTS: Client[] = [
  {
    clientId: "CLT-2026-8492",
    name: "Ananya Mehta",
    phone: "+91 98201 44120",
    email: "ananya.mehta@example.com",
    type: "Custom Build Client",
    status: "Pending Activation",
    activationCode: "482913",
    password: null,
    emdVerified: false,
    createdAt: "2026-11-28",
  },
  {
    clientId: "CLT-2026-5621",
    name: "Priya Nair",
    phone: "+91 98450 77310",
    email: "priya.nair@example.com",
    type: "Custom Build Client",
    status: "Active",
    activationCode: "730561",
    password: "demo1234",
    emdVerified: false,
    createdAt: "2026-07-20",
  },
  {
    clientId: "CLT-2026-3107",
    name: "Rohan Kapoor",
    phone: "+91 99870 21533",
    email: "rohan.kapoor@example.com",
    type: "Auction Bidder",
    status: "Active",
    activationCode: "915204",
    password: "demo1234",
    emdVerified: true,
    createdAt: "2026-11-12",
  },
];

export const DEMO_BUILDER = {
  email: "builder@buildbid.com",
  password: "builder123",
  name: "Vikram Rao",
};

/** Client IDs remain the public credential; auth uses a private synthetic email mapping. */
export const clientAuthEmail = (clientId: string) =>
  `${clientId.trim().toLowerCase()}@clients.buildbid.local`;
