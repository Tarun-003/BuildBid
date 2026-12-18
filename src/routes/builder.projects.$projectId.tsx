import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, BadgeCheck, Gavel, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProjectWorkspace } from "@/components/construction/ProjectWorkspace";
import { PassportDialog } from "@/components/construction/PassportDialog";
import { LaunchAuctionDialog } from "@/components/auction/LaunchAuctionDialog";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { canRelease } from "@/lib/construction";
import { displayAddress } from "@/lib/google-maps";

function ProjectErrorFallback() {
  const { dict } = useI18n();
  return <p className="p-6">{dict.builder.couldNotLoadProject}</p>;
}

export const Route = createFileRoute("/builder/projects/$projectId")({
  head: () => ({
    meta: [
      { title: "Project Workspace — BuildBid" },
      { name: "description", content: "Construction project workspace." },
      { property: "og:title", content: "Project Workspace — BuildBid" },
      { property: "og:description", content: "Construction project workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ProjectErrorFallback,
  component: ProjectPage,
});

function ProjectPage() {
  const { projectId } = Route.useParams();
  const { projects, updateProject, assignProjectClient, clients, launchAuction, auctions } =
    useStore();
  const { dict, tf, translateEnum, translateError } = useI18n();
  const navigate = useNavigate();
  const [passport, setPassport] = useState(false);
  const [launch, setLaunch] = useState(false);
  const [assignBusy, setAssignBusy] = useState(false);
  const p = projects.find((x) => x.id === projectId);
  if (!p) {
    return (
      <p className="text-sm text-muted-foreground">
        {dict.builder.projectNotFound}{" "}
        <Link to="/builder/projects" className="text-champagne-ink underline">
          {dict.builder.backToProjects}
        </Link>
      </p>
    );
  }
  const owner = clients.find((c) => c.clientId === p.clientId);
  const auction = auctions.find((x) => x.projectId === p.id);
  const release = () => setLaunch(true);
  return (
    <div className="space-y-6">
      <Link
        to="/builder/projects"
        className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
        {dict.builder.allProjects}
      </Link>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{p.name}</h1>
          <p className="text-sm text-muted-foreground">
            {displayAddress(p)} ·{" "}
            {p.kind === "spec"
              ? dict.builder.specHouse
              : tf(dict.builder.customBuildFor, {
                  owner: owner?.name ?? p.clientId ?? dict.builder.unassignedClient,
                })}
          </p>
        </div>
        <StatusBadge tone={p.status === "Under Construction" ? "warning" : "success"}>
          {translateEnum("projectStatuses", p.status)}
        </StatusBadge>
      </div>
      {p.kind === "custom" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-sm">
            <UserCheck className="size-4 text-champagne-ink" />
            <span className="font-medium">Assigned client:</span>
            <span className="text-muted-foreground">
              {owner ? `${owner.name} (${owner.clientId})` : dict.builder.unassignedClient}
            </span>
          </div>
          <Select
            value={p.clientId ?? "__none__"}
            disabled={assignBusy}
            onValueChange={(val) => {
              const nextId = val === "__none__" ? null : val;
              setAssignBusy(true);
              void assignProjectClient(p.id, nextId)
                .then(() => {
                  toast.success(nextId ? "Client assigned to project" : "Client unassigned");
                })
                .catch((error: unknown) => {
                  toast.error(translateError(error));
                })
                .finally(() => {
                  setAssignBusy(false);
                });
            }}
          >
            <SelectTrigger className="w-full sm:w-64" aria-label="Assign client to project">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">{dict.builder.unassignedClient}</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c.clientId} value={c.clientId}>
                  {c.name} ({c.clientId})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {canRelease(p) && (
        <div className="grid gap-4 rounded-xl border border-success/40 bg-success/10 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div>
            <p className="font-semibold">{dict.builder.constructionCompleteTitle}</p>
            <p className="text-sm text-muted-foreground">{dict.builder.constructionCompleteDesc}</p>
          </div>
          <Button
            size="lg"
            className="bg-success text-success-foreground hover:bg-success/90"
            onClick={release}
          >
            <Gavel className="size-4" />
            {dict.builder.generatePassportReleaseBtn}
          </Button>
        </div>
      )}
      {p.status === "Released for Bid" && (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4">
          <p className="flex items-center gap-2 text-sm">
            <BadgeCheck className="size-4 text-success" />
            {dict.builder.releasedForBidBanner} <span className="font-mono">{p.passportId}</span>
          </p>
          <span className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPassport(true)}>
              {dict.builder.viewPassport}
            </Button>
            {auction && (
              <Button size="sm" asChild>
                <Link to="/builder/auctions/$auctionId" params={{ auctionId: auction.id }}>
                  {dict.builder.auctionDashboard}
                </Link>
              </Button>
            )}
          </span>
        </div>
      )}
      <ProjectWorkspace p={p} mode="builder" update={(fn) => updateProject(p.id, fn)} />
      <PassportDialog p={p} open={passport} onOpenChange={setPassport} />
      <LaunchAuctionDialog
        p={p}
        open={launch}
        onOpenChange={setLaunch}
        onLaunch={async (config) => {
          const result = await launchAuction({ projectId: p.id, ...config });
          setLaunch(false);
          void navigate({
            to: "/builder/auctions/$auctionId",
            params: { auctionId: result.auctionId },
          });
        }}
      />
    </div>
  );
}
