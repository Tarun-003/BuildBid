import { createContext, useContext, useState, type ReactNode } from "react";
import { SEED_CLIENTS, type Client } from "./clients";
import { SEED_PROJECTS, type Project } from "./construction";
import { seedAuctions, type Auction } from "./auction";

export type Session = { role: "builder"; name: string } | { role: "client"; clientId: string } | null;

interface Store {
  clients: Client[];
  setClients: (fn: (c: Client[]) => Client[]) => void;
  session: Session;
  projects: Project[];
  updateProject: (id: string, fn: (p: Project) => Project) => void;
  auctions: Auction[];
  updateAuction: (id: string, fn: (a: Auction) => Auction) => void;
  addAuction: (a: Auction) => void;
  bidderNames: Record<string, string>;
  setSession: (s: Session) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [clients, setClientsState] = useState<Client[]>(SEED_CLIENTS);
  const [session, setSession] = useState<Session>(null);
  const [projects, setProjects] = useState<Project[]>(SEED_PROJECTS);
  const [auctions, setAuctions] = useState<Auction[]>(() => seedAuctions(Date.now()));
  const updateAuction = (id: string, fn: (a: Auction) => Auction) => setAuctions((as) => as.map((a) => (a.id === id ? fn(a) : a)));
  const addAuction = (a: Auction) => setAuctions((as) => [a, ...as.filter((x) => x.id !== a.id)]);
  const bidderNames: Record<string, string> = Object.fromEntries([...auctions.flatMap((a) => a.bids.map((b) => [b.clientId, b.name])), ...clients.map((c) => [c.clientId, c.name])]);
  const updateProject = (id: string, fn: (p: Project) => Project) => setProjects((ps) => ps.map((p) => (p.id === id ? fn(p) : p)));
  return (
    <Ctx.Provider value={{ clients, setClients: (fn) => setClientsState(fn), session, setSession, projects, updateProject, auctions, updateAuction, addAuction, bidderNames }}>
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
