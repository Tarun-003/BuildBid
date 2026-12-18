import { DEMO_BUILDER, SEED_CLIENTS } from "@/lib/clients";
import { DEMO_USER } from "@/lib/marketplace";

export type DemoPersonaId = "builder" | "client-build" | "client-bidder" | "user";

export interface DemoPersona {
  id: DemoPersonaId;
  role: "builder" | "client" | "user";
  name: string;
  email: string;
  password: string;
  refCode?: string;
  redirectTo: "/builder/dashboard" | "/client/dashboard" | "/client/auctions" | "/user/dashboard";
}

const CUSTOM_BUILD_CLIENT = SEED_CLIENTS[1]!;
const AUCTION_BIDDER_CLIENT = SEED_CLIENTS[2]!;
const PENDING_CLIENT = SEED_CLIENTS[0]!;

export const SAMPLE_DEMO_PERSONAS: Record<DemoPersonaId, DemoPersona> = {
  builder: {
    id: "builder",
    role: "builder",
    name: DEMO_BUILDER.name,
    email: DEMO_BUILDER.email,
    password: DEMO_BUILDER.password,
    redirectTo: "/builder/dashboard",
  },
  "client-build": {
    id: "client-build",
    role: "client",
    name: CUSTOM_BUILD_CLIENT.name,
    email: CUSTOM_BUILD_CLIENT.email,
    password: CUSTOM_BUILD_CLIENT.password ?? "demo1234",
    refCode: CUSTOM_BUILD_CLIENT.clientId,
    redirectTo: "/client/dashboard",
  },
  "client-bidder": {
    id: "client-bidder",
    role: "client",
    name: AUCTION_BIDDER_CLIENT.name,
    email: AUCTION_BIDDER_CLIENT.email,
    password: AUCTION_BIDDER_CLIENT.password ?? "demo1234",
    refCode: AUCTION_BIDDER_CLIENT.clientId,
    redirectTo: "/client/auctions",
  },
  user: {
    id: "user",
    role: "user",
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    password: DEMO_USER.password,
    refCode: DEMO_USER.bidderRef,
    redirectTo: "/user/dashboard",
  },
};

export const SAMPLE_PENDING_CLIENT = {
  name: PENDING_CLIENT.name,
  clientId: PENDING_CLIENT.clientId,
  activationCode: PENDING_CLIENT.activationCode,
} as const;
