import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { ProjectWorkspace } from "@/components/construction/ProjectWorkspace";
import { displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/client/project")({
  head: () => ({
    meta: [
      { title: "My Construction Project — BuildBid" },
      { name: "description", content: "Progress, milestones and approvals for your home." },
      { property: "og:title", content: "My Construction Project — BuildBid" },
      { property: "og:description", content: "Progress, milestones and approvals for your home." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyProject,
});

function MyProject() {
  const { session, projects, updateProject } = useStore();
  const { dict } = useI18n();
  const clientId = session?.role === "client" ? session.clientId : undefined;
  const p = projects.find((x) => x.clientId === clientId);
  if (!clientId) return null;
  if (!p) return <p className="text-sm text-muted-foreground">{dict.client.noProjectLinkedLong}</p>;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{dict.client.myProjectTitle}</h1>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5" />
          {p.name} · {displayAddress(p)}
        </p>
      </div>
      <ProjectWorkspace
        p={p}
        mode="client"
        update={(fn) => updateProject(p.id, fn)}
        clientId={clientId}
      />
    </div>
  );
}
