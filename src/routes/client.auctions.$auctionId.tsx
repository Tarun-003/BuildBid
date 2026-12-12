import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, MapPin } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BidPanel } from "@/components/auction/BidPanel";
import { InvoiceCard } from "@/components/auction/InvoiceCard";
import { PassportView } from "@/components/auction/PassportView";
import { useNow } from "@/components/auction/useNow";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/construction";

export const Route = createFileRoute("/client/auctions/$auctionId")({
  head: () => ({ meta: [{ title: "Auction & Quality Inspection Room — BuildBid" }, { name: "description", content: "Inspect the Construction Passport and bid live." }, { property: "og:title", content: "Auction & Quality Inspection Room — BuildBid" }, { property: "og:description", content: "Inspect the Construction Passport and bid live." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AuctionRoom,
});

function AuctionRoom() {
  const { auctionId } = Route.useParams();
  const { auctions, updateAuction, session, clients, projects, bidderNames } = useStore();
  const now = useNow();
  const a = auctions.find((x) => x.id === auctionId);
  const me = session?.role === "client" ? clients.find((c) => c.clientId === session.clientId) : undefined;
  if (!a || !me) return <p>Auction not found. <Link to="/client/auctions" className="underline">Back</Link></p>;
  const project = projects.find((p) => p.id === a.projectId);
  const visibleBids = a.mode === "sealed" ? a.bids.filter((b) => b.clientId === me.clientId) : a.bids;
  return (
    <div className="space-y-6">
      <Link to="/client/auctions" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />All homes</Link>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Auction & Quality Inspection Room</p>
        <h1 className="text-2xl font-semibold tracking-tight">{a.title}</h1>
        <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5" />{a.location}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="order-2 min-w-0 space-y-4 lg:order-1">
          <img src={a.image} alt={a.title} width={1536} height={1024} fetchPriority="high" className="aspect-[16/9] w-full rounded-xl border object-cover" />
          <Tabs defaultValue="passport">
            <TabsList><TabsTrigger value="passport">Construction Passport</TabsTrigger><TabsTrigger value="history">Bid History</TabsTrigger></TabsList>
            <TabsContent value="passport" className="mt-4"><PassportView specs={a.specs} project={project} /></TabsContent>
            <TabsContent value="history" className="mt-4">
              <ul className="divide-y rounded-xl border bg-card">
                {[...visibleBids].sort((x, y) => y.amount - x.amount).map((b) => (
                  <li key={`${b.clientId}-${b.amount}`} className="flex justify-between p-3 text-sm">
                    <span>{b.clientId === me.clientId ? "You" : `${b.name.split(" ")[0]} · ${b.clientId.slice(0, 8)}••••`}{b.auto && <span className="ml-2 text-xs text-muted-foreground">auto</span>}</span>
                    <span className="font-medium">{formatINR(b.amount)}</span>
                  </li>
                ))}
                {visibleBids.length === 0 && <li className="p-3 text-sm text-muted-foreground">{a.mode === "sealed" ? "Sealed tender — other bids are hidden." : "No bids yet."}</li>}
              </ul>
            </TabsContent>
          </Tabs>
        </div>
        <div className="order-1 space-y-4 lg:order-2 lg:sticky lg:top-4 lg:self-start">
          <BidPanel a={a} me={me} now={now} names={bidderNames} update={(next) => updateAuction(a.id, () => next)} />
          {a.winner?.clientId === me.clientId && <InvoiceCard a={a} now={now} />}
        </div>
      </div>
    </div>
  );
}
