import { Link, createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProgressBar } from "@/components/construction/ProgressBar";
import { useStore } from "@/lib/store";
import { formatDate, overallProgress, projectedHandover } from "@/lib/construction";

export const Route = createFileRoute("/builder/projects/")({
  head: () => ({ meta: [{ title: "Projects — BuildBid" }, { name: "description", content: "Construction projects and milestones." }, { property: "og:title", content: "Projects — BuildBid" }, { property: "og:description", content: "Construction projects and milestones." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { projects, clients } = useStore();
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold tracking-tight">Projects</h1><p className="text-sm text-muted-foreground">Track every build from excavation to handover.</p></div>
      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((p) => {
          const pct = overallProgress(p);
          const owner = clients.find((c) => c.clientId === p.clientId);
          return (
            <Link key={p.id} to="/builder/projects/$projectId" params={{ projectId: p.id }} className="rounded-xl border bg-card p-5 transition-shadow hover:shadow-md">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{p.location}</p>
                </div>
                <StatusBadge tone={p.status === "Under Construction" ? "warning" : "success"}>{p.status}</StatusBadge>
              </div>
              <div className="mt-4 flex justify-between text-sm"><span>{pct}% complete</span><span className="text-muted-foreground">Handover {formatDate(projectedHandover(p))}</span></div>
              <ProgressBar value={pct} className="mt-2" />
              <p className="mt-3 text-xs text-muted-foreground">{p.kind === "spec" ? "Spec house · for auction" : `Custom build · ${owner?.name ?? p.clientId}`}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
