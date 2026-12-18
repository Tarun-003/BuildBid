import { createFileRoute } from "@tanstack/react-router";
import { BuilderOverview } from "./builder.index";

export const Route = createFileRoute("/builder/dashboard")({
  head: () => ({
    meta: [
      { title: "Builder Dashboard — BuildBid" },
      { name: "description", content: "Builder dashboard." },
      { property: "og:title", content: "Builder Dashboard — BuildBid" },
      { property: "og:description", content: "Builder dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BuilderOverview,
});
