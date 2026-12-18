import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Gavel, HardHat, ShieldCheck, Wallet } from "lucide-react";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProgressBar } from "@/components/construction/ProgressBar";
import { SiteLocationCard } from "@/components/maps/SiteLocationCard";
import { SiteVisitDialog } from "@/components/visits/SiteVisitDialog";
import { SiteVisitsPanel } from "@/components/visits/SiteVisitsPanel";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { overallProgress, projectedHandover } from "@/lib/construction";
import { computeClientPaymentSummary, formatCurrencyINR } from "@/lib/payments";

export const Route = createFileRoute("/client/")({
  head: () => ({
    meta: [
      { title: "Client Dashboard — BuildBid" },
      { name: "description", content: "Your builds and auctions." },
      { property: "og:title", content: "Client Dashboard — BuildBid" },
      { property: "og:description", content: "Your builds and auctions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientDashboardView,
});

export function ClientDashboardView() {
  const { session, clients, projects, invoices, payments } = useStore();
  const { dict, tf, translateEnum, formatDate } = useI18n();
  const [visitOpen, setVisitOpen] = useState(false);
  const me =
    session?.role === "client" ? clients.find((c) => c.clientId === session.clientId) : undefined;
  if (!me) return null;
  const project = projects.find((p) => p.clientId === me.clientId);
  const paymentSummary = computeClientPaymentSummary(
    project?.baseBudget ?? 0,
    invoices.filter((i) => i.clientId === me.clientId),
    payments.filter((p) => p.clientId === me.clientId),
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {tf(dict.client.helloUser, { name: me.name.split(" ")[0] ?? me.name })}
        </h1>
        <p className="text-sm text-muted-foreground">{translateEnum("clientTypes", me.type)}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl border border-success/30 bg-success/15 text-success">
            <ShieldCheck className="size-5" />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">{dict.client.emdBidVerification}</p>
          <div className="mt-2">
            {me.emdVerified ? (
              <StatusBadge tone="success">{dict.client.verifiedCanBid}</StatusBadge>
            ) : (
              <StatusBadge tone="warning">{dict.client.awaitingVerification}</StatusBadge>
            )}
          </div>
        </div>
        <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/15 text-champagne-ink">
            <HardHat className="size-5" />
          </span>
          <p className="mt-3 font-semibold">{dict.client.myBuild}</p>
          {project ? (
            <Link to="/client/project" className="group mt-1 block">
              <p className="text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                {project.name} · {overallProgress(project)}%
              </p>
              <ProgressBar value={overallProgress(project)} className="mt-2" />
              <p className="mt-2 text-xs text-muted-foreground">
                {tf(dict.builder.handoverLabel, {
                  date: formatDate(projectedHandover(project)),
                })}
              </p>
            </Link>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">{dict.client.noProjectLinked}</p>
          )}
        </div>
        <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/15 text-champagne-ink">
            <Gavel className="size-5" />
          </span>
          <p className="mt-3 font-semibold">{dict.client.liveAuctions}</p>
          <Link
            to="/client/auctions"
            className="mt-1 inline-block text-sm font-medium text-champagne-ink transition-colors duration-200 hover:underline"
          >
            {dict.client.exploreHomesForBidding}
          </Link>
        </div>
        <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/15 text-champagne-ink">
            <Wallet className="size-5" />
          </span>
          <p className="mt-3 font-semibold">{dict.client.paymentsInvoices}</p>
          <Link
            to="/client/payments"
            className="mt-1 block text-sm font-medium text-champagne-ink transition-colors duration-200 hover:underline"
          >
            {paymentSummary.outstandingCount > 0
              ? tf(dict.client.openRequestsLeft, {
                  count: paymentSummary.outstandingCount,
                  amount: formatCurrencyINR(paymentSummary.remainingBalance),
                })
              : dict.client.viewInvoicesReceipts}
          </Link>
        </div>
      </div>

      {project && (
        <SiteLocationCard
          title={project.name}
          location={{
            location: project.location,
            formattedAddress: project.formattedAddress,
            lat: project.lat,
            lng: project.lng,
            placeId: project.placeId,
          }}
          compact
          showLandmarks
          onRequestVisit={() => setVisitOpen(true)}
        />
      )}

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{dict.client.mySiteVisits}</h2>
          <p className="text-xs text-muted-foreground">{dict.client.trackWalkthroughs}</p>
        </div>
        <SiteVisitsPanel mode="client" />
      </section>

      {project && (
        <SiteVisitDialog
          open={visitOpen}
          onOpenChange={setVisitOpen}
          projectId={project.id}
          projectName={project.name}
          location={{
            location: project.location,
            formattedAddress: project.formattedAddress,
            lat: project.lat,
            lng: project.lng,
            placeId: project.placeId,
          }}
          defaultPurpose="Progress walkthrough"
        />
      )}
    </div>
  );
}
