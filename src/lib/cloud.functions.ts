import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Project } from "@/lib/construction";
import type { AuctionMode } from "@/lib/auction";
import type { ClientType } from "@/lib/clients";
export type { Bootstrap } from "./cloud.server";

export const getBootstrapFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getBootstrapData } = await import("./cloud.server");
    return getBootstrapData(context.supabase, context.userId);
  });

export const registerClientFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { name: string; phone: string; email: string; type: ClientType }) => data)
  .handler(async ({ data, context }) => {
    const { registerClient } = await import("./cloud.server");
    return registerClient(context.supabase, context.userId, data);
  });

export const setClientEmdFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { clientId: string; verified: boolean }) => data)
  .handler(async ({ data, context }) => {
    const { setClientEmd } = await import("./cloud.server");
    return setClientEmd(context.supabase, context.userId, data.clientId, data.verified);
  });

export const activateClientFn = createServerFn({ method: "POST" })
  .inputValidator((data: { clientId: string; code: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { activateClientAccount } = await import("./cloud.server");
    return activateClientAccount(data.clientId, data.code, data.password);
  });

export const syncProjectFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { project: Project }) => data)
  .handler(async ({ data, context }) => {
    const { syncProject } = await import("./cloud.server");
    return syncProject(context.supabase, context.userId, data.project);
  });

export const launchAuctionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; mode: AuctionMode; basePrice: number; reservePrice: number; increment: number; durationMs: number }) => data)
  .handler(async ({ data, context }) => {
    const { launchAuction } = await import("./cloud.server");
    return launchAuction(context.supabase, context.userId, data);
  });

export const placeBidFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { auctionId: string; amount: number }) => data)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("place_bid", { p_auction_id: data.auctionId, p_amount: data.amount });
    if (error) throw new Error(error.message);
    return result;
  });

export const setAutoBidFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { auctionId: string; max: number }) => data)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("set_auto_bid", { p_auction_id: data.auctionId, p_max: data.max });
    if (error) throw new Error(error.message);
    return result;
  });

export const controlAuctionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { auctionId: string; action: "pause" | "resume" | "extend" | "accept"; extensionMs?: number }) => data)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("control_auction", { p_auction_id: data.auctionId, p_action: data.action, p_extension_ms: data.extensionMs ?? 0 });
    if (error) throw new Error(error.message);
    return result;
  });

// Temporary one-off provisioning for the fixed sample accounts. Removed after use.
export const provisionDemoAccountsFn = createServerFn({ method: "POST" }).handler(async () => {
  const { provisionDemoAccounts } = await import("./cloud.server");
  return provisionDemoAccounts();
});
