import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/app/ComingSoon";

export const Route = createFileRoute("/builder/projects")({
  head: () => ({ meta: [{ title: "Projects — BuildBid" }, { name: "description", content: "Projects module coming soon." }, { property: "og:title", content: "Projects — BuildBid" }, { property: "og:description", content: "Projects module coming soon." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ComingSoon title="Projects" />,
});
