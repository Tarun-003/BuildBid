import { createFileRoute } from "@tanstack/react-router";
import { ClientDashboardView } from "./client.index";

export const Route = createFileRoute("/client/dashboard")({
  head: () => ({
    meta: [
      { title: "Client Dashboard — BuildBid" },
      { name: "description", content: "Your builds, site photos, and payments." },
      { property: "og:title", content: "Client Dashboard — BuildBid" },
      { property: "og:description", content: "Your builds, site photos, and payments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientDashboardView,
});
