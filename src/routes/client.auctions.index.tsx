import { createFileRoute } from "@tanstack/react-router";
import { AuctionCard } from "@/components/auction/AuctionCard";
import { useNow } from "@/components/auction/useNow";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/client/auctions/")({
  head: () => ({ meta: [{ title: "Homes Open for Bidding — BuildBid" }, { name: "description", content: "Verified completed homes open for live bidding." }, { property: "og:title", content: "Homes Open for Bidding — BuildBid" }, { property: "og:description", content: "Verified completed homes open for live bidding." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: OpenHomes,
});

function OpenHomes() {
  const { auctions } = useStore();
  const now = useNow();
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold tracking-tight">Homes Open for Bidding</h1><p className="text-sm text-muted-foreground">Every home comes with a verified Construction Passport.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{auctions.map((a) => <AuctionCard key={a.id} a={a} now={now} to="client" />)}</div>
      {auctions.length === 0 && <p className="text-sm text-muted-foreground">No homes are open for bidding right now.</p>}
    </div>
  );
}
