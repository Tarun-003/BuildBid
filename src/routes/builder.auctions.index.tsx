import { createFileRoute } from "@tanstack/react-router";
import { AuctionCard } from "@/components/auction/AuctionCard";
import { useNow } from "@/components/auction/useNow";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder/auctions/")({
  head: () => ({ meta: [{ title: "Auctions — BuildBid" }, { name: "description", content: "Live property auctions dashboard." }, { property: "og:title", content: "Auctions — BuildBid" }, { property: "og:description", content: "Live property auctions dashboard." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AuctionsPage,
});

function AuctionsPage() {
  const { auctions } = useStore();
  const now = useNow();
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold tracking-tight">Auction Dashboard</h1><p className="text-sm text-muted-foreground">Release completed homes from Projects; monitor live bidding here.</p></div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{auctions.map((a) => <AuctionCard key={a.id} a={a} now={now} to="builder" />)}</div>
    </div>
  );
}
