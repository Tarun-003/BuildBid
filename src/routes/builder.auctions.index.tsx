import { Link, createFileRoute } from "@tanstack/react-router";
import { Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuctionCard } from "@/components/auction/AuctionCard";
import { useNow } from "@/components/auction/useNow";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder/auctions/")({
  head: () => ({
    meta: [
      { title: "Auctions — BuildBid" },
      { name: "description", content: "Live property auctions dashboard." },
      { property: "og:title", content: "Auctions — BuildBid" },
      { property: "og:description", content: "Live property auctions dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuctionsPage,
});

function AuctionsPage() {
  const { auctions } = useStore();
  const { dict } = useI18n();
  const now = useNow();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {dict.builder.auctionDashboardTitle}
        </h1>
        <p className="text-sm text-muted-foreground">{dict.builder.auctionDashboardSubtitle}</p>
      </div>
      {auctions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
          <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-2xl border border-border bg-secondary/70 text-champagne-ink">
            <Gavel className="size-5" />
          </span>
          <h2 className="text-lg font-semibold">{dict.builder.noAuctionsTitle}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {dict.builder.noAuctionsDesc}
          </p>
          <Button asChild className="mt-5">
            <Link to="/builder/projects">{dict.builder.goToProjects}</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {auctions.map((a) => (
            <AuctionCard key={a.id} a={a} now={now} to="builder" />
          ))}
        </div>
      )}
    </div>
  );
}
