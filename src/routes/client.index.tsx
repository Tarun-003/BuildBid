import { Link, createFileRoute } from "@tanstack/react-router";
import { Gavel, HardHat, ShieldCheck, Timer } from "lucide-react";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProgressBar } from "@/components/construction/ProgressBar";
import { useStore } from "@/lib/store";
import { formatDate, overallProgress, projectedHandover } from "@/lib/construction";

export const Route = createFileRoute("/client/")({
  head: () => ({ meta: [{ title: "Client Dashboard — BuildBid" }, { name: "description", content: "Your builds and auctions." }, { property: "og:title", content: "Client Dashboard — BuildBid" }, { property: "og:description", content: "Your builds and auctions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ClientHome,
});

function ClientHome() {
  const { session, clients, projects } = useStore();
  const me = session?.role === "client" ? clients.find((c) => c.clientId === session.clientId) : undefined;
  if (!me) return null;
  const project = projects.find((p) => p.clientId === me.clientId);
  return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hello, {me.name.split(" ")[0]}</h1>
          <p className="text-sm text-muted-foreground">{me.type}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border bg-card p-5">
            <ShieldCheck className="size-5 text-success" />
            <p className="mt-3 text-sm text-muted-foreground">EMD Bid Verification</p>
            <div className="mt-2">{me.emdVerified ? <StatusBadge tone="success">Verified — you can bid</StatusBadge> : <StatusBadge tone="warning">Awaiting verification</StatusBadge>}</div>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <HardHat className="size-5 text-primary" />
            <p className="mt-3 font-medium">My Build</p>
            {project ? (
              <Link to="/client/project" className="block">
                <p className="text-sm text-muted-foreground">{project.name} · {overallProgress(project)}%</p>
                <ProgressBar value={overallProgress(project)} className="mt-2" />
                <p className="mt-2 text-xs text-muted-foreground">Handover {formatDate(projectedHandover(project))}</p>
              </Link>
            ) : <p className="text-sm text-muted-foreground">No construction project linked.</p>}
          </div>
          <div className="rounded-xl border bg-card p-5">
            <Gavel className="size-5 text-primary" />
            <p className="mt-3 font-medium">Live Auctions</p>
            <p className="flex items-center gap-1 text-sm text-warning-foreground"><Timer className="size-3.5 text-warning" /> Coming soon</p>
          </div>
        </div>
      </div>
  );
}
