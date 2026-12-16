import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck } from "lucide-react";
import { SiteVisitsPanel } from "@/components/visits/SiteVisitsPanel";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder/visits")({
  head: () => ({
    meta: [
      { title: "Site Visits — BuildBid" },
      { name: "description", content: "Manage client and bidder site visit requests." },
      { property: "og:title", content: "Site Visits — BuildBid" },
      { property: "og:description", content: "Manage client and bidder site visit requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BuilderVisitsPage,
});

function BuilderVisitsPage() {
  const { siteVisits } = useStore();
  const { dict } = useI18n();
  const pending = siteVisits.filter((v) => v.status === "Pending").length;
  const accepted = siteVisits.filter((v) => v.status === "Accepted").length;
  const rescheduled = siteVisits.filter((v) => v.status === "Rescheduled").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <CalendarCheck className="size-6 text-champagne-ink" />
            {dict.builder.visitsTitle}
          </h1>
          <p className="text-sm text-muted-foreground">{dict.builder.visitsSubtitle}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {dict.builder.pendingReviewCard}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-warning-foreground dark:text-gold">
            {pending}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {dict.builder.confirmedVisitsCard}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-success">{accepted}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {dict.builder.rescheduledCard}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-foreground">{rescheduled}</p>
        </div>
      </div>

      <SiteVisitsPanel mode="builder" />
    </div>
  );
}
