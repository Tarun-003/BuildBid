import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder/")({
  head: () => ({
    meta: [
      { title: "Builder Overview — BuildBid" },
      { name: "description", content: "Builder overview." },
      { property: "og:title", content: "Builder Overview — BuildBid" },
      { property: "og:description", content: "Builder overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BuilderOverview,
});

export function BuilderOverview() {
  const { clients, siteVisits, builderProperties, inquiries, marketplaceUsers } = useStore();
  const { dict } = useI18n();
  const pendingVisits = siteVisits.filter((v) => v.status === "Pending").length;
  const publishedCount = builderProperties.filter((p) => p.published).length;
  const openInquiries = inquiries.filter((i) => i.status === "New").length;
  const verifiedAuctionAccounts =
    clients.filter((c) => c.emdVerified).length +
    marketplaceUsers.filter((u) => u.auctionEligible).length;
  const stats = [
    { label: dict.builder.publishedListings, value: publishedCount, cls: "text-foreground" },
    {
      label: dict.builder.newUserInquiries,
      value: openInquiries,
      cls: "text-warning-foreground dark:text-gold",
    },
    {
      label: dict.builder.auctionVerifiedAccounts,
      value: verifiedAuctionAccounts,
      cls: "text-success",
    },
    { label: dict.builder.pendingSiteVisits, value: pendingVisits, cls: "text-champagne-ink" },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{dict.builder.overviewTitle}</h1>
        <p className="text-sm text-muted-foreground">{dict.builder.overviewSubtitle}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bb-card-interactive rounded-2xl border border-border bg-card p-5"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {s.label}
            </p>
            <p className={`mt-2 text-3xl font-bold tracking-tight ${s.cls}`}>{s.value}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/builder/properties">{dict.builder.manageListings}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/builder/clients">{dict.builder.clientsEligibility}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/builder/visits">{dict.builder.reviewSiteVisits}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/builder/payments">{dict.builder.managePayments}</Link>
        </Button>
      </div>
    </div>
  );
}
