import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Session } from "@/lib/store";
import { clientAuthEmail, generateActivationCode, generateClientId, type Client, type ClientType } from "@/lib/clients";
import { FINISH_CATALOG, canRelease, overallProgress, type Project } from "@/lib/construction";
import { STANDARD_SPECS, type Auction, type Bid, type BuildSpecs } from "@/lib/auction";
import horizonImage from "@/assets/horizon.asset.json";

type Db = SupabaseClient<Database>;
type BuilderRow = Database["public"]["Tables"]["builders"]["Row"];
type ClientRow = Database["public"]["Tables"]["clients"]["Row"];
type ProjectBase = Database["public"]["Tables"]["projects"]["Row"];
type MilestoneRow = Database["public"]["Tables"]["milestones"]["Row"];
type LogRow = Database["public"]["Tables"]["daily_updates"]["Row"];
type ChangeRow = Database["public"]["Tables"]["change_orders"]["Row"];
type SelectionRow = Database["public"]["Tables"]["selections"]["Row"];
type SnagRow = Database["public"]["Tables"]["snag_items"]["Row"];
type AuctionBase = Database["public"]["Tables"]["auctions"]["Row"];
type BidRow = Database["public"]["Tables"]["bids"]["Row"];
type AutoBidRow = Database["public"]["Tables"]["auto_bids"]["Row"];
type InvoiceRow = Database["public"]["Tables"]["booking_invoices"]["Row"];

type ProjectRow = ProjectBase & {
  clients: { client_id: string } | null;
  milestones: MilestoneRow[];
  daily_updates: LogRow[];
  change_orders: ChangeRow[];
  selections: SelectionRow[];
  snag_items: SnagRow[];
};
type AuctionRow = AuctionBase & {
  auction_private: { reserve_price: number } | null;
  bids: BidRow[];
  auto_bids: AutoBidRow[];
  booking_invoices: InvoiceRow | null;
};

export interface Bootstrap {
  session: Session;
  clients: Client[];
  projects: Project[];
  auctions: Auction[];
  bidderNames: Record<string, string>;
}

const PROJECT_SELECT = "*, clients(client_id), milestones(*), daily_updates(*), change_orders(*), selections(*), snag_items(*)";
const AUCTION_SELECT = "*, auction_private(reserve_price), bids(*), auto_bids(*), booking_invoices(*)";

function required<T>(value: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  if (value === null) throw new Error("The requested record was not found.");
  return value;
}

function mapClient(row: ClientRow): Client {
  return {
    clientId: row.client_id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    type: row.type as Client["type"],
    status: row.is_activated ? "Active" : "Pending Activation",
    activationCode: row.activation_code,
    password: null,
    emdVerified: row.emd_verified,
    createdAt: row.created_at,
  };
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.slug,
    name: row.name,
    kind: row.kind as Project["kind"],
    clientId: row.clients?.client_id ?? null,
    location: row.location,
    baseBudget: row.base_budget,
    plannedHandover: row.planned_handover,
    status: row.status as Project["status"],
    passportId: row.passport_id,
    phases: [...row.milestones].sort((a, b) => a.position - b.position).map((m) => ({
      name: m.name,
      plannedStart: m.planned_start,
      plannedEnd: m.planned_end,
      actualStart: m.actual_start,
      actualEnd: m.actual_end,
      percent: m.percent,
    })),
    logs: [...row.daily_updates].sort((a, b) => b.date.localeCompare(a.date)).map((l) => ({
      id: l.id, date: l.date, weather: l.weather as Project["logs"][number]["weather"], notes: l.notes, photos: l.photos, author: l.author,
    })),
    changeOrders: row.change_orders.map((c) => ({
      id: c.id, title: c.title, description: c.description, cost: c.cost, days: c.days,
      status: c.status as Project["changeOrders"][number]["status"], createdAt: c.created_at,
      ...(c.signed_by ? { signedBy: c.signed_by } : {}), ...(c.signed_at ? { signedAt: c.signed_at } : {}),
    })),
    selections: Object.fromEntries(row.selections.map((s) => [s.category_id, s.option_id])),
    snags: row.snag_items.map((s) => ({ id: s.id, room: s.room, description: s.description, resolved: s.resolved, loggedAt: s.logged_at })),
    ...(row.image_url ? { image: row.image_url } : {}),
  };
}

function mapAuction(row: AuctionRow, builder: boolean): Auction {
  const bids: Bid[] = [...row.bids].sort((a, b) => a.placed_at.localeCompare(b.placed_at)).map((b) => ({
    clientId: b.client_ref ?? "Client", name: b.client_name ?? "Bidder", amount: b.amount,
    at: Date.parse(b.placed_at), ...(b.is_auto ? { auto: true } : {}),
  }));
  const winnerRow = row.bids.find((b) => b.id === row.winner_bid_id);
  const winner = winnerRow ? bids.find((b) => b.clientId === winnerRow.client_ref && b.amount === winnerRow.amount) ?? null : null;
  return {
    id: row.id,
    projectId: "",
    title: row.title,
    location: row.location,
    image: row.image_url,
    mode: row.mode as Auction["mode"],
    basePrice: row.base_price,
    reservePrice: builder ? row.auction_private?.reserve_price ?? 0 : 0,
    increment: row.increment,
    endsAt: Date.parse(row.ends_at),
    pausedRemaining: row.paused_remaining_ms,
    status: row.status as Auction["status"],
    bids,
    autoBids: Object.fromEntries(row.auto_bids.map((a) => [a.client_id, a.max_amount])),
    winner,
    invoice: row.booking_invoices ? {
      id: row.booking_invoices.id, amount: row.booking_invoices.amount,
      issuedAt: Date.parse(row.booking_invoices.issued_at), dueAt: Date.parse(row.booking_invoices.due_at),
    } : null,
    specs: row.specs as unknown as BuildSpecs,
    extensions: row.extensions,
  };
}

async function loadProjects(db: Db): Promise<ProjectRow[]> {
  const result = await db.from("projects").select(PROJECT_SELECT).order("created_at");
  return required(result.data, result.error) as unknown as ProjectRow[];
}

async function loadAuctions(db: Db): Promise<AuctionRow[]> {
  const result = await db.from("auctions").select(AUCTION_SELECT).order("created_at");
  return required(result.data, result.error) as unknown as AuctionRow[];
}

export async function getBootstrapData(db: Db, userId: string): Promise<Bootstrap> {
  const [builderResult, ownClientResult] = await Promise.all([
    db.from("builders").select("*").eq("user_id", userId).maybeSingle(),
    db.from("clients").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  const builder = required(builderResult.data, builderResult.error);
  const ownClient = required(ownClientResult.data, ownClientResult.error);
  if (!builder && !ownClient) return { session: null, clients: [], projects: [], auctions: [], bidderNames: {} };

  const [projectRows, auctionRows] = await Promise.all([loadProjects(db), loadAuctions(db)]);
  const projects = projectRows.map(mapProject);
  const projectByUuid = new Map(projectRows.map((p) => [p.id, p.slug]));
  let clientRows: ClientRow[];
  let session: Session;
  if (builder) {
    const result = await db.from("clients").select("*").eq("builder_id", builder.id).order("created_at", { ascending: false });
    clientRows = required(result.data, result.error);
    session = { role: "builder", name: builder.name };
  } else {
    clientRows = ownClient ? [ownClient] : [];
    session = ownClient?.is_activated ? { role: "client", clientId: ownClient.client_id } : null;
  }
  const auctions = auctionRows.map((row) => ({ ...mapAuction(row, Boolean(builder)), projectId: projectByUuid.get(row.project_id) ?? "" }));
  const clients = clientRows.map(mapClient);
  const bidderNames: Record<string, string> = {};
  for (const c of clients) bidderNames[c.clientId] = c.name;
  for (const a of auctions) for (const b of a.bids) bidderNames[b.clientId] = b.name;
  // Client-facing auto-bid keys use public Client IDs, never internal UUIDs.
  if (!builder && ownClient) {
    for (const row of auctionRows) {
      const own = row.auto_bids.find((a) => a.client_id === ownClient.id);
      const target = auctions.find((a) => a.id === row.id);
      if (target) target.autoBids = own ? { [ownClient.client_id]: own.max_amount } : {};
    }
  }
  return { session, clients, projects, auctions, bidderNames };
}

async function requireBuilder(db: Db, userId: string): Promise<BuilderRow> {
  const result = await db.from("builders").select("*").eq("user_id", userId).maybeSingle();
  const builder = required(result.data, result.error);
  if (!builder) throw new Error("Builder access required.");
  return builder;
}

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

async function audit(builderId: string, userId: string, action: string, entityType: string, entityId: string, details: Record<string, string | number | boolean> = {}) {
  const db = await admin();
  const { error } = await db.from("audit_logs").insert({ builder_id: builderId, actor_user_id: userId, action, entity_type: entityType, entity_id: entityId, details });
  if (error) throw new Error(error.message);
}

function secureRandom(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return (values[0] ?? 0) / 4294967296;
}

export async function registerClient(db: Db, userId: string, input: { name: string; phone: string; email: string; type: ClientType }): Promise<Client> {
  const builder = await requireBuilder(db, userId);
  if (!input.name.trim() || !input.phone.trim() || !input.email.includes("@")) throw new Error("Enter valid client details.");
  const existing = await db.from("clients").select("client_id").eq("builder_id", builder.id);
  const ids = required(existing.data, existing.error).map((c) => c.client_id);
  const clientId = generateClientId(ids, new Date().getFullYear(), secureRandom);
  const activationCode = generateActivationCode(secureRandom);
  const write = await admin();
  const result = await write.from("clients").insert({
    builder_id: builder.id, client_id: clientId, activation_code: activationCode,
    name: input.name.trim(), phone: input.phone.trim(), email: input.email.trim(), type: input.type,
  }).select("*").single();
  const row = required(result.data, result.error);
  await audit(builder.id, userId, "client.registered", "client", row.id, { clientId });
  return mapClient(row);
}

export async function setClientEmd(db: Db, userId: string, clientId: string, verified: boolean) {
  const builder = await requireBuilder(db, userId);
  const owned = await db.from("clients").select("id").eq("client_id", clientId).eq("builder_id", builder.id).single();
  const row = required(owned.data, owned.error);
  const write = await admin();
  const result = await write.from("clients").update({ emd_verified: verified }).eq("id", row.id);
  if (result.error) throw new Error(result.error.message);
  await audit(builder.id, userId, verified ? "client.emd_verified" : "client.emd_unverified", "client", row.id, { clientId });
  return { ok: true };
}

async function findOrCreateAuthUser(email: string, password: string): Promise<string> {
  const db = await admin();
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.data.user) return created.data.user.id;
  const users = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = users.data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!existing) throw new Error(created.error?.message ?? "Could not create the sign-in account.");
  return existing.id;
}

export async function activateClientAccount(clientId: string, code: string, password: string) {
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  const db = await admin();
  const result = await db.from("clients").select("*").eq("client_id", clientId.trim().toUpperCase()).maybeSingle();
  const client = required(result.data, result.error);
  if (!client) throw new Error("No client found with that Client ID.");
  if (client.is_activated) throw new Error("This Client ID is already activated. Please log in.");
  if (client.activation_code !== code.trim()) throw new Error("Activation code is incorrect.");
  const userId = await findOrCreateAuthUser(clientAuthEmail(client.client_id), password);
  const update = await db.from("clients").update({ user_id: userId, is_activated: true }).eq("id", client.id);
  if (update.error) throw new Error(update.error.message);
  const role = await db.from("user_roles").upsert({ user_id: userId, role: "client" }, { onConflict: "user_id,role" });
  if (role.error) throw new Error(role.error.message);
  await audit(client.builder_id, userId, "client.activated", "client", client.id, { clientId: client.client_id });
  return { ok: true, clientId: client.client_id };
}

async function getProjectRow(db: Db, uuid: string): Promise<ProjectRow> {
  const result = await db.from("projects").select(PROJECT_SELECT).eq("id", uuid).single();
  return required(result.data, result.error) as unknown as ProjectRow;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export async function syncProject(db: Db, userId: string, input: Project) {
  const accessResult = await db.from("projects").select("id, builder_id, client_id").eq("slug", input.id).single();
  const access = required(accessResult.data, accessResult.error);
  const [builderResult, clientResult] = await Promise.all([
    db.from("builders").select("id").eq("user_id", userId).maybeSingle(),
    db.from("clients").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  const builder = required(builderResult.data, builderResult.error);
  const client = required(clientResult.data, clientResult.error);
  const isBuilder = Boolean(builder && access.builder_id === builder.id);
  const isClient = Boolean(client?.is_activated && access.client_id === client.id);
  if (!isBuilder && !isClient) throw new Error("You cannot edit this project.");
  const write = await admin();
  const currentRow = await getProjectRow(write, access.id);
  const current = mapProject(currentRow);
  const baseKeys = ["id", "name", "kind", "clientId", "location", "baseBudget", "plannedHandover", "passportId"] as const;
  for (const key of baseKeys) if (!same(input[key], current[key])) throw new Error("Project contract details cannot be changed here.");
  if ((input.image ?? null) !== (current.image ?? null)) throw new Error("Project images cannot be changed here.");

  if (isBuilder) {
    if (!same(input.selections, current.selections)) throw new Error("Only the assigned client can change finish selections.");
    if (input.phases.length !== current.phases.length) throw new Error("Construction phases cannot be added or removed.");
    for (let i = 0; i < current.phases.length; i++) {
      const before = current.phases[i];
      const after = input.phases[i];
      if (!before || !after || before.name !== after.name || before.plannedStart !== after.plannedStart || before.plannedEnd !== after.plannedEnd) throw new Error("Planned milestones cannot be changed here.");
      if (after.percent < 0 || after.percent > 100) throw new Error("Milestone progress must be between 0 and 100.");
    }
    const currentLogs = new Map(current.logs.map((l) => [l.id, l]));
    for (const log of input.logs) if (currentLogs.has(log.id) && !same(log, currentLogs.get(log.id))) throw new Error("Posted site logs cannot be edited.");
    const currentOrders = new Map(current.changeOrders.map((c) => [c.id, c]));
    for (const order of input.changeOrders) {
      const old = currentOrders.get(order.id);
      if (old ? !same(order, old) : order.status !== "Pending") throw new Error("Existing change orders require client approval.");
    }
    const currentSnags = new Map(current.snags.map((s) => [s.id, s]));
    if (input.snags.length !== current.snags.length) throw new Error("Builders can only resolve existing snags.");
    for (const snag of input.snags) {
      const old = currentSnags.get(snag.id);
      if (!old || !same({ ...snag, resolved: old.resolved }, old)) throw new Error("Only snag resolution can be changed.");
    }
    const expectedStatus = current.status === "Released for Bid" || current.status === "Reserved" ? current.status : overallProgress(input) === 100 ? "Completed" : "Under Construction";
    if (input.status !== expectedStatus) throw new Error("Project status does not match milestone progress.");

    for (let i = 0; i < input.phases.length; i++) {
      const phase = input.phases[i];
      if (!phase) continue;
      const result = await write.from("milestones").update({ percent: phase.percent, actual_start: phase.actualStart, actual_end: phase.actualEnd }).eq("project_id", access.id).eq("position", i);
      if (result.error) throw new Error(result.error.message);
    }
    const newLogs = input.logs.filter((l) => !currentLogs.has(l.id));
    if (newLogs.length) {
      const result = await write.from("daily_updates").insert(newLogs.map((l) => ({ id: l.id, project_id: access.id, builder_id: access.builder_id, date: l.date, weather: l.weather, notes: l.notes, photos: l.photos, author: l.author })));
      if (result.error) throw new Error(result.error.message);
    }
    const newOrders = input.changeOrders.filter((c) => !currentOrders.has(c.id));
    if (newOrders.length) {
      const result = await write.from("change_orders").insert(newOrders.map((c) => ({ id: c.id, project_id: access.id, builder_id: access.builder_id, title: c.title, description: c.description, cost: c.cost, days: c.days, status: "Pending", created_at: c.createdAt })));
      if (result.error) throw new Error(result.error.message);
    }
    for (const snag of input.snags) {
      const old = currentSnags.get(snag.id);
      if (old && old.resolved !== snag.resolved) {
        const result = await write.from("snag_items").update({ resolved: snag.resolved }).eq("id", snag.id);
        if (result.error) throw new Error(result.error.message);
      }
    }
    if (input.status !== current.status) {
      const result = await write.from("projects").update({ status: input.status }).eq("id", access.id);
      if (result.error) throw new Error(result.error.message);
    }
  } else if (client) {
    if (!same(input.phases, current.phases) || !same(input.logs, current.logs) || input.status !== current.status) throw new Error("Clients cannot edit construction progress or site logs.");
    for (const [category, option] of Object.entries(input.selections)) {
      const cat = FINISH_CATALOG.find((c) => c.id === category);
      if (!cat || !cat.options.some((o) => o.id === option)) throw new Error("Unknown finish selection.");
    }
    for (const [category, option] of Object.entries(current.selections)) if (input.selections[category] !== option && !FINISH_CATALOG.some((c) => c.id === category)) throw new Error("Unknown finish category.");
    for (const [category, option] of Object.entries(input.selections)) {
      const result = await write.from("selections").upsert({ project_id: access.id, builder_id: access.builder_id, category_id: category, option_id: option }, { onConflict: "project_id,category_id" });
      if (result.error) throw new Error(result.error.message);
    }
    const currentOrders = new Map(current.changeOrders.map((c) => [c.id, c]));
    if (input.changeOrders.length !== current.changeOrders.length) throw new Error("Clients cannot create or delete change orders.");
    for (const order of input.changeOrders) {
      const old = currentOrders.get(order.id);
      if (!old) throw new Error("Change order not found.");
      const approval = old.status === "Pending" && order.status === "Approved" && order.signedBy === client.client_id && Boolean(order.signedAt);
      if (!same({ ...order, status: old.status, signedBy: old.signedBy, signedAt: old.signedAt }, old) || (old.status !== order.status && !approval)) throw new Error("Only pending change orders can be e-signed by the assigned client.");
      if (old.status !== order.status) {
        const result = await write.from("change_orders").update({ status: "Approved", signed_by: client.client_id, signed_at: order.signedAt ?? new Date().toISOString().slice(0, 10) }).eq("id", old.id).eq("status", "Pending");
        if (result.error) throw new Error(result.error.message);
      }
    }
    const currentSnags = new Map(current.snags.map((s) => [s.id, s]));
    for (const snag of input.snags) if (currentSnags.has(snag.id) && !same(snag, currentSnags.get(snag.id))) throw new Error("Only builders can resolve snags.");
    const newSnags = input.snags.filter((s) => !currentSnags.has(s.id));
    if (newSnags.some((s) => s.resolved)) throw new Error("New snags must be unresolved.");
    if (newSnags.length) {
      const result = await write.from("snag_items").insert(newSnags.map((s) => ({ id: s.id, project_id: access.id, builder_id: access.builder_id, logged_by_client_id: client.id, room: s.room, description: s.description, resolved: false, logged_at: s.loggedAt })));
      if (result.error) throw new Error(result.error.message);
    }
  }
  await audit(access.builder_id, userId, isBuilder ? "project.builder_updated" : "project.client_updated", "project", access.id, { role: isBuilder ? "builder" : "client" });
  return { ok: true };
}

export async function launchAuction(db: Db, userId: string, input: { projectId: string; mode: "live" | "sealed"; basePrice: number; reservePrice: number; increment: number; durationMs: number }) {
  const builder = await requireBuilder(db, userId);
  const accessResult = await db.from("projects").select("id").eq("slug", input.projectId).eq("builder_id", builder.id).single();
  const access = required(accessResult.data, accessResult.error);
  const currentRow = await getProjectRow(db, access.id);
  const project = mapProject(currentRow);
  if (!canRelease(project)) throw new Error("Only a completed spec home that is not already released can be auctioned.");
  if (input.basePrice <= 0 || input.reservePrice < input.basePrice || input.increment <= 0 || input.durationMs <= 0) throw new Error("Enter valid prices and a countdown longer than zero.");
  const write = await admin();
  const passportId = `CP-${project.id.toUpperCase()}-${new Date().getFullYear()}`;
  const inserted = await write.from("auctions").insert({
    project_id: access.id, builder_id: builder.id, title: project.name, location: project.location,
    image_url: project.image ?? horizonImage.url, mode: input.mode, base_price: input.basePrice,
    increment: input.increment, ends_at: new Date(Date.now() + input.durationMs).toISOString(), status: "Live",
    specs: STANDARD_SPECS as unknown as Database["public"]["Tables"]["auctions"]["Insert"]["specs"],
  }).select("id").single();
  const auction = required(inserted.data, inserted.error);
  const reserve = await write.from("auction_private").insert({ auction_id: auction.id, builder_id: builder.id, reserve_price: input.reservePrice });
  if (reserve.error) throw new Error(reserve.error.message);
  const updated = await write.from("projects").update({ status: "Released for Bid", passport_id: passportId }).eq("id", access.id);
  if (updated.error) throw new Error(updated.error.message);
  await audit(builder.id, userId, "auction.launched", "auction", auction.id, { projectId: project.id });
  return { auctionId: auction.id };
}

export async function provisionDemoAccounts() {
  const db = await admin();
  const builderResult = await db.from("builders").select("*").eq("email", "builder@buildbid.com").single();
  const builder = required(builderResult.data, builderResult.error);
  const accounts: { email: string; password: string; role: "builder" | "client"; rowId: string }[] = [
    { email: builder.email, password: "builder123", role: "builder", rowId: builder.id },
  ];
  const clientsResult = await db.from("clients").select("*").eq("builder_id", builder.id).eq("is_activated", true);
  for (const client of required(clientsResult.data, clientsResult.error)) accounts.push({ email: clientAuthEmail(client.client_id), password: "demo1234", role: "client", rowId: client.id });
  let linked = 0;
  for (const account of accounts) {
    const userId = await findOrCreateAuthUser(account.email, account.password);
    const table = account.role === "builder" ? "builders" : "clients";
    const updated = await db.from(table).update({ user_id: userId }).eq("id", account.rowId);
    if (updated.error) throw new Error(updated.error.message);
    const role = await db.from("user_roles").upsert({ user_id: userId, role: account.role }, { onConflict: "user_id,role" });
    if (role.error) throw new Error(role.error.message);
    linked++;
  }
  return { linked };
}
