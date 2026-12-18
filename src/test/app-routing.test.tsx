import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches pages for /, /login, /register, /activate, and /forgot-password", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of [
      "/",
      "/demo",
      "/login",
      "/register",
      "/activate",
      "/forgot-password",
      "/builder/dashboard",
      "/builder/payments",
      "/builder/properties",
      "/client/dashboard",
      "/client/payments",
      "/properties",
      "/properties/horizon-08",
      "/user",
      "/user/login",
      "/user/register",
      "/user/dashboard",
      "/user/auctions",
      "/user/auctions/skyline-03",
    ]) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });
});
