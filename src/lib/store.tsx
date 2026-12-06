import { createContext, useContext, useState, type ReactNode } from "react";
import { SEED_CLIENTS, type Client } from "./clients";

export type Session = { role: "builder"; name: string } | { role: "client"; clientId: string } | null;

interface Store {
  clients: Client[];
  setClients: (fn: (c: Client[]) => Client[]) => void;
  session: Session;
  setSession: (s: Session) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [clients, setClientsState] = useState<Client[]>(SEED_CLIENTS);
  const [session, setSession] = useState<Session>(null);
  return (
    <Ctx.Provider value={{ clients, setClients: (fn) => setClientsState(fn), session, setSession }}>
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
