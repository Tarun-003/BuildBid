import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Client, ClientType } from "./clients";
import type { Project } from "./construction";
import type { Auction, AuctionMode } from "./auction";
import {
  controlAuctionFn, getBootstrapFn, launchAuctionFn, placeBidFn, registerClientFn,
  setAutoBidFn, setClientEmdFn, syncProjectFn, type Bootstrap,
} from "./cloud.functions";

export type Session = { role: "builder"; name: string } | { role: "client"; clientId: string } | null;
export interface BidActionResult {
  highestClientRef?: string;
  highestAmount?: number;
  endsAt?: string;
  extensions?: number;
}

interface Store {
  clients: Client[];
  session: Session;
  projects: Project[];
  auctions: Auction[];
  bidderNames: Record<string, string>;
  isLoading: boolean;
  updateProject: (id: string, fn: (p: Project) => Project) => void;
  refresh: () => Promise<void>;
  registerClient: (input: { name: string; phone: string; email: string; type: ClientType }) => Promise<Client>;
  setClientEmd: (clientId: string, verified: boolean) => Promise<void>;
  placeBid: (auctionId: string, amount: number) => Promise<BidActionResult>;
  setAutoBid: (auctionId: string, max: number) => Promise<BidActionResult>;
  controlAuction: (auctionId: string, action: "pause" | "resume" | "extend" | "accept", extensionMs?: number) => Promise<void>;
  launchAuction: (input: { projectId: string; mode: AuctionMode; basePrice: number; reservePrice: number; increment: number; durationMs: number }) => Promise<{ auctionId: string }>;
}

const Ctx = createContext<Store | null>(null);
const EMPTY: Bootstrap = { session: null, clients: [], projects: [], auctions: [], bidderNames: {} };

export function StoreProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const getBootstrap = useServerFn(getBootstrapFn);
  const register = useServerFn(registerClientFn);
  const setEmd = useServerFn(setClientEmdFn);
  const syncProject = useServerFn(syncProjectFn);
  const launch = useServerFn(launchAuctionFn);
  const bid = useServerFn(placeBidFn);
  const autoBid = useServerFn(setAutoBidFn);
  const control = useServerFn(controlAuctionFn);
  const [authReady, setAuthReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    let mounted = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUserId(data.user?.id ?? null);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      const nextId = session?.user.id ?? null;
      setUserId(nextId);
      setAuthReady(true);
      if (event === "SIGNED_OUT") {
        for (const timer of timers.current.values()) clearTimeout(timer);
        timers.current.clear();
        void queryClient.cancelQueries();
        queryClient.clear();
      } else {
        void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      }
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      for (const timer of timers.current.values()) clearTimeout(timer);
    };
  }, [queryClient]);

  const query = useQuery({
    queryKey: ["bootstrap", userId],
    queryFn: () => getBootstrap(),
    enabled: authReady && Boolean(userId),
    staleTime: 0,
    retry: 1,
  });
  const data = userId ? query.data ?? EMPTY : EMPTY;

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
  };

  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void queryClient.invalidateQueries({ queryKey: ["bootstrap"] }); }, 120);
    };
    const channel = supabase.channel(`buildbid-live-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "bids" }, (payload) => {
        const row = payload.new as { auction_id: string; client_ref: string | null; amount: number };
        const cached = queryClient.getQueryData<Bootstrap>(["bootstrap", userId]);
        const me = cached?.session?.role === "client" ? cached.session.clientId : null;
        const auction = cached?.auctions.find((a) => a.id === row.auction_id);
        const previous = auction?.bids.reduce((top, b) => !top || b.amount > top.amount ? b : top, auction.bids[0] ?? null);
        if (me && previous?.clientId === me && row.client_ref !== me) {
          toast.warning("You've been outbid", { description: "Open the auction room to see the new highest bid." });
        }
        scheduleRefresh();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "auctions" }, (payload) => {
        const row = payload.new as { id: string; ends_at: string; extensions: number };
        const cached = queryClient.getQueryData<Bootstrap>(["bootstrap", userId]);
        const before = cached?.auctions.find((a) => a.id === row.id);
        if (before && row.extensions > before.extensions && Date.parse(row.ends_at) > before.endsAt) {
          toast.info("Anti-sniping: 3 minutes added");
        }
        scheduleRefresh();
      })
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);

  const updateProject = (id: string, fn: (p: Project) => Project) => {
    if (!userId) return;
    const key = ["bootstrap", userId] as const;
    const cached = queryClient.getQueryData<Bootstrap>(key);
    const current = cached?.projects.find((p) => p.id === id);
    if (!cached || !current) return;
    const next = fn(current);
    queryClient.setQueryData<Bootstrap>(key, { ...cached, projects: cached.projects.map((p) => p.id === id ? next : p) });
    const previousTimer = timers.current.get(id);
    if (previousTimer) clearTimeout(previousTimer);
    timers.current.set(id, setTimeout(() => {
      timers.current.delete(id);
      void syncProject({ data: { project: next } })
        .then(refresh)
        .catch((error: unknown) => {
          toast.error(error instanceof Error ? error.message : "Could not save the project");
          return refresh();
        });
    }, 250));
  };

  const registerClient = async (input: { name: string; phone: string; email: string; type: ClientType }) => {
    const client = await register({ data: input });
    await refresh();
    return client;
  };
  const setClientEmd = async (clientId: string, verified: boolean) => {
    await setEmd({ data: { clientId, verified } });
    await refresh();
  };
  const placeBid = async (auctionId: string, amount: number) => {
    const result = await bid({ data: { auctionId, amount } });
    await refresh();
    return result as BidActionResult;
  };
  const setAutoBid = async (auctionId: string, max: number) => {
    const result = await autoBid({ data: { auctionId, max } });
    await refresh();
    return result as BidActionResult;
  };
  const controlAuction = async (auctionId: string, action: "pause" | "resume" | "extend" | "accept", extensionMs = 0) => {
    await control({ data: { auctionId, action, extensionMs } });
    await refresh();
  };
  const launchAuction = async (input: { projectId: string; mode: AuctionMode; basePrice: number; reservePrice: number; increment: number; durationMs: number }) => {
    const result = await launch({ data: input });
    await refresh();
    return result;
  };

  return (
    <Ctx.Provider value={{
      ...data,
      isLoading: !authReady || (Boolean(userId) && query.isLoading),
      updateProject, refresh, registerClient, setClientEmd, placeBid, setAutoBid, controlAuction, launchAuction,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
