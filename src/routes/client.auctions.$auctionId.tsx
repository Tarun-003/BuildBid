import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Building2, CalendarPlus, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BidPanel } from "@/components/auction/BidPanel";
import { InvoiceCard } from "@/components/auction/InvoiceCard";
import { PassportView } from "@/components/auction/PassportView";
import { useNow } from "@/components/auction/useNow";
import { SiteLocationCard } from "@/components/maps/SiteLocationCard";
import { SiteVisitDialog } from "@/components/visits/SiteVisitDialog";
import { SiteVisitsPanel } from "@/components/visits/SiteVisitsPanel";
import { displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/construction";

export const Route = createFileRoute("/client/auctions/$auctionId")({
  head: () => ({
    meta: [
      { title: "Auction & Quality Inspection Room — BuildBid" },
      { name: "description", content: "Inspect the Construction Passport and bid live." },
      { property: "og:title", content: "Auction & Quality Inspection Room — BuildBid" },
      { property: "og:description", content: "Inspect the Construction Passport and bid live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuctionRoom,
});

function AuctionRoom() {
  const { auctionId } = Route.useParams();
  const { auctions, placeBid, setAutoBid, session, clients, projects, bidderNames } = useStore();
  const { dict } = useI18n();
  const now = useNow();
  const [imgFailed, setImgFailed] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const a = auctions.find((x) => x.id === auctionId);
  const me =
    session?.role === "client" ? clients.find((c) => c.clientId === session.clientId) : undefined;
  if (!a || !me)
    return (
      <p>
        {dict.builder.auctionNotFound}{" "}
        <Link to="/client/auctions" className="underline">
          {dict.common.back}
        </Link>
      </p>
    );
  const project = projects.find((p) => p.id === a.projectId);
  const visibleBids =
    a.mode === "sealed" ? a.bids.filter((b) => b.clientId === me.clientId) : a.bids;
  const locationInfo = {
    location: a.location,
    formattedAddress: a.formattedAddress ?? project?.formattedAddress ?? null,
    lat: a.lat ?? project?.lat ?? null,
    lng: a.lng ?? project?.lng ?? null,
    placeId: a.placeId ?? project?.placeId ?? null,
  };
  return (
    <div className="space-y-6">
      <Link
        to="/client/auctions"
        className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
        {dict.client.allHomes}
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {dict.client.inspectionRoomEyebrow}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{a.title}</h1>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5" />
            {displayAddress(locationInfo)}
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => setVisitOpen(true)}>
          <CalendarPlus className="size-4" />
          {dict.client.schedulePropertyVisit}
        </Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="order-2 min-w-0 space-y-4 lg:order-1">
          {imgFailed ? (
            <div className="flex aspect-[16/9] w-full items-center justify-center rounded-2xl border border-border bg-gradient-to-br from-charcoal/15 via-champagne/10 to-secondary">
              <Building2 className="size-16 text-muted-foreground/40" />
            </div>
          ) : (
            <img
              src={a.image}
              alt={a.title}
              width={1536}
              height={1024}
              fetchPriority="high"
              onError={() => setImgFailed(true)}
              className="aspect-[16/9] w-full rounded-2xl border object-cover"
            />
          )}
          <SiteLocationCard
            title={a.title}
            location={locationInfo}
            compact
            showLandmarks
            onRequestVisit={() => setVisitOpen(true)}
          />
          <Tabs defaultValue="passport">
            <TabsList>
              <TabsTrigger value="passport">{dict.userAuctions.constructionPassport}</TabsTrigger>
              <TabsTrigger value="history">{dict.userAuctions.bidHistory}</TabsTrigger>
              <TabsTrigger value="visits">{dict.construction.tabs.siteVisits}</TabsTrigger>
            </TabsList>
            <TabsContent value="passport" className="mt-4">
              <PassportView specs={a.specs} project={project} />
            </TabsContent>
            <TabsContent value="history" className="mt-4">
              <ul className="divide-y rounded-xl border bg-card">
                {[...visibleBids]
                  .sort((x, y) => y.amount - x.amount)
                  .map((b) => (
                    <li
                      key={`${b.clientId}-${b.amount}`}
                      className="flex justify-between p-3 text-sm"
                    >
                      <span>
                        {b.clientId === me.clientId
                          ? dict.common.you
                          : `${b.name.split(" ")[0]} · ${b.clientId.slice(0, 8)}••••`}
                        {b.auto && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            {dict.common.auto}
                          </span>
                        )}
                      </span>
                      <span className="font-medium">{formatINR(b.amount)}</span>
                    </li>
                  ))}
                {visibleBids.length === 0 && (
                  <li className="p-3 text-sm text-muted-foreground">
                    {a.mode === "sealed"
                      ? dict.client.sealedOtherBidsHidden
                      : dict.auction.noBidsYet}
                  </li>
                )}
              </ul>
            </TabsContent>
            <TabsContent value="visits" className="mt-4">
              <SiteVisitsPanel mode="client" projectId={a.projectId} />
            </TabsContent>
          </Tabs>
        </div>
        <div className="order-1 space-y-4 lg:order-2 lg:sticky lg:top-4 lg:self-start">
          <BidPanel
            a={a}
            me={me}
            now={now}
            names={bidderNames}
            onPlaceBid={(amount) => placeBid(a.id, amount)}
            onSetAutoBid={(max) => setAutoBid(a.id, max)}
          />
          {a.winner?.clientId === me.clientId && <InvoiceCard a={a} now={now} />}
        </div>
      </div>
      <SiteVisitDialog
        open={visitOpen}
        onOpenChange={setVisitOpen}
        projectId={a.projectId}
        projectName={a.title}
        auctionId={a.id}
        location={locationInfo}
        defaultPurpose="Pre-bid property inspection"
      />
    </div>
  );
}
