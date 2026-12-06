import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, BadgeCheck, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProjectWorkspace } from "@/components/construction/ProjectWorkspace";
import { PassportDialog } from "@/components/construction/PassportDialog";
import { LaunchAuctionDialog } from "@/components/auction/LaunchAuctionDialog";
import { useStore } from "@/lib/store";
import { SEED_PROJECTS, canRelease } from "@/lib/construction";

export const Route = createFileRoute("/builder/projects/$projectId")({
  loader: ({ params }) => {
    const p = SEED_PROJECTS.find((x) => x.id === params.projectId);
    if (!p) throw notFound();
    return { name: p.name };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? "Project"} — BuildBid` }, { name: "description", content: "Construction project workspace." }, { property: "og:title", content: `${loaderData?.name ?? "Project"} — BuildBid` }, { property: "og:description", content: "Construction project workspace." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  errorComponent: () => <p className="p-6">Couldn't load this project.</p>,
  notFoundComponent: () => <p className="p-6">Project not found. <Link to="/builder/projects" className="underline">Back to projects</Link></p>,
  component: ProjectPage,
});

function ProjectPage() {
  const { projectId } = Route.useParams();
  const { projects, updateProject, clients, addAuction, auctions } = useStore();
  const navigate = useNavigate();
  const [passport, setPassport] = useState(false);
  const [launch, setLaunch] = useState(false);
  const p = projects.find((x) => x.id === projectId);
  if (!p) return null;
  const owner = clients.find((c) => c.clientId === p.clientId);
  const auction = auctions.find((x) => x.projectId === p.id);
  const release = () => setLaunch(true);
  return (
    <div className="space-y-6">
      <Link to="/builder/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />All projects</Link>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{p.name}</h1>
          <p className="text-sm text-muted-foreground">{p.location} · {p.kind === "spec" ? "Spec house" : `Custom build for ${owner?.name ?? p.clientId}`}</p>
        </div>
        <StatusBadge tone={p.status === "Under Construction" ? "warning" : "success"}>{p.status}</StatusBadge>
      </div>
      {canRelease(p) && (
        <div className="grid gap-4 rounded-xl border border-success/40 bg-success/10 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div><p className="font-semibold">Construction is 100% complete</p><p className="text-sm text-muted-foreground">Generate the Construction Passport and list this home for verified bidders.</p></div>
          <Button size="lg" className="bg-success text-success-foreground hover:bg-success/90" onClick={release}><Gavel className="size-4" />Generate Construction Passport & Release for Bid</Button>
        </div>
      )}
      {p.status === "Released for Bid" && (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4">
          <p className="flex items-center gap-2 text-sm"><BadgeCheck className="size-4 text-success" />Released for bid · Passport <span className="font-mono">{p.passportId}</span></p>
          <span className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPassport(true)}>View passport</Button>
            {auction && <Button size="sm" asChild><Link to="/builder/auctions/$auctionId" params={{ auctionId: auction.id }}>Auction dashboard</Link></Button>}
          </span>
        </div>
      )}
      <ProjectWorkspace p={p} mode="builder" update={(fn) => updateProject(p.id, fn)} />
      <PassportDialog p={p} open={passport} onOpenChange={setPassport} />
      <LaunchAuctionDialog p={p} open={launch} onOpenChange={setLaunch} onLaunch={(a) => {
        updateProject(p.id, (x) => ({ ...x, status: "Released for Bid", passportId: `CP-${x.id.toUpperCase()}-${new Date().getFullYear()}` }));
        addAuction(a);
        setLaunch(false);
        void navigate({ to: "/builder/auctions/$auctionId", params: { auctionId: a.id } });
      }} />
    </div>
  );
}
