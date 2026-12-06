import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/app/ComingSoon";

export const Route = createFileRoute("/builder/auctions")({
  head: () => ({ meta: [{ title: "Auctions — BuildBid" }, { name: "description", content: "Auctions module coming soon." }, { property: "og:title", content: "Auctions — BuildBid" }, { property: "og:description", content: "Auctions module coming soon." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ComingSoon title="Auctions" />,
});
