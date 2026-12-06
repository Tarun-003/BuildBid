import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/app/ComingSoon";

export const Route = createFileRoute("/builder/payments")({
  head: () => ({ meta: [{ title: "Payments — BuildBid" }, { name: "description", content: "Payments module coming soon." }, { property: "og:title", content: "Payments — BuildBid" }, { property: "og:description", content: "Payments module coming soon." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ComingSoon title="Payments" />,
});
