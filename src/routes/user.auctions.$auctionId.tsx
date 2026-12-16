import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarPlus,
  Lock,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { BidPanel } from "@/components/auction/BidPanel";
import { Countdown } from "@/components/auction/Countdown";
import { InvoiceCard } from "@/components/auction/InvoiceCard";
import { PassportView } from "@/components/auction/PassportView";
import { useNow } from "@/components/auction/useNow";
import { SiteLocationCard } from "@/components/maps/SiteLocationCard";
import { UserPortalShell } from "@/components/marketplace/UserPortalShell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SiteVisitDialog } from "@/components/visits/SiteVisitDialog";
import { SiteVisitsPanel } from "@/components/visits/SiteVisitsPanel";
import { formatINR } from "@/lib/construction";
import { displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { isUserAuctionEligible } from "@/lib/marketplace";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/user/auctions/$auctionId")({
  head: () => ({
    meta: [
      { title: "Auction Room — BuildBid User Portal" },
      {
        name: "description",
        content:
          "Inspect Construction Passport specifications and participate in verified property auctions.",
      },
    ],
  }),
  component: UserAuctionRoomPage,
});

function UserAuctionRoomPage() {
  const { auctionId } = Route.useParams();
  const {
    auctions,
    publicAuctions,
    publicProperties,
    placeBid,
    setAutoBid,
    session,
    userProfile,
    bidderNames,
  } = useStore();
  const { dict, tf, translateEnum } = useI18n();
  const navigate = useNavigate();
  const now = useNow();
  const [imgFailed, setImgFailed] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);

  const isUser = session?.role === "user" && Boolean(userProfile);
  const a =
    (isUser ? auctions.find((x) => x.id === auctionId) : undefined) ??
    publicAuctions.find((x) => x.id === auctionId);

  if (!a) {
    return (
      <UserPortalShell>
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-lg font-semibold text-foreground">{dict.userAuctions.notFound}</p>
          <Button className="mt-4" asChild>
            <Link to="/user/auctions">{dict.userAuctions.backToAuctions}</Link>
          </Button>
        </div>
      </UserPortalShell>
    );
  }

  const linkedProperty = publicProperties.find((p) => p.auctionId === a.id || p.id === a.projectId);
  const eligible = isUserAuctionEligible(userProfile);
  const myRef = userProfile?.bidderRef ?? "";
  const visibleBids =
    a.mode === "sealed" ? (myRef ? a.bids.filter((b) => b.clientId === myRef) : []) : a.bids;

  const locationInfo = {
    location: a.location,
    formattedAddress: a.formattedAddress ?? linkedProperty?.formattedAddress ?? null,
    lat: a.lat ?? linkedProperty?.lat ?? null,
    lng: a.lng ?? linkedProperty?.lng ?? null,
    placeId: a.placeId ?? linkedProperty?.placeId ?? null,
  };

  const handleVisitClick = () => {
    if (!isUser) {
      toast.info(dict.userAuctions.signInToInspectToast, {
        action: {
          label: dict.nav.userSignIn,
          onClick: () => void navigate({ to: "/user/login" }),
        },
      });
      return;
    }
    setVisitOpen(true);
  };

  return (
    <UserPortalShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/user/auctions"
            className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
            {dict.userAuctions.allPropertyAuctions}
          </Link>

          <div className="flex flex-wrap gap-2">
            {linkedProperty && (
              <Button variant="outline" size="sm" asChild>
                <Link to="/properties/$propertyId" params={{ propertyId: linkedProperty.id }}>
                  {dict.userAuctions.viewPropertyListing}
                </Link>
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={handleVisitClick}>
              <CalendarPlus className="size-4" />
              {dict.userAuctions.scheduleInspection}
            </Button>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-champagne-ink">
            {dict.userAuctions.roomEyebrow}
          </p>
          <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {a.title}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 text-champagne-ink" />
            {displayAddress(locationInfo)} · {translateEnum("auctionModes", a.mode)}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          {/* Left: Media, Map, Passport & Bid History */}
          <div className="order-2 min-w-0 space-y-5 lg:order-1">
            {imgFailed ? (
              <div className="flex aspect-[16/9] w-full items-center justify-center rounded-2xl border border-border bg-gradient-to-br from-charcoal/15 via-champagne/10 to-secondary">
                <Building2 className="size-16 text-muted-foreground/40" />
              </div>
            ) : (
              <img
                src={a.image}
                alt={a.title}
                onError={() => setImgFailed(true)}
                className="aspect-[16/9] w-full rounded-2xl border border-border object-cover"
              />
            )}

            <SiteLocationCard
              title={a.title}
              location={locationInfo}
              compact
              showLandmarks
              onRequestVisit={handleVisitClick}
            />

            <Tabs defaultValue="passport">
              <TabsList>
                <TabsTrigger value="passport">{dict.userAuctions.constructionPassport}</TabsTrigger>
                <TabsTrigger value="history">{dict.userAuctions.bidHistory}</TabsTrigger>
                {isUser && <TabsTrigger value="visits">{dict.userAuctions.myVisits}</TabsTrigger>}
              </TabsList>

              {/* Pass project={undefined} so private builder/client logs are never exposed */}
              <TabsContent value="passport" className="mt-4">
                <PassportView specs={a.specs} project={undefined} />
              </TabsContent>

              <TabsContent value="history" className="mt-4">
                <ul className="divide-y rounded-xl border bg-card">
                  {[...visibleBids]
                    .sort((x, y) => y.amount - x.amount)
                    .map((b) => (
                      <li
                        key={`${b.clientId}-${b.amount}-${b.at}`}
                        className="flex justify-between p-3 text-sm"
                      >
                        <span>
                          {b.clientId === myRef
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
                    <li className="p-4 text-sm text-muted-foreground">
                      {a.mode === "sealed"
                        ? dict.userAuctions.sealedConfidential
                        : dict.userAuctions.noBidsPlaced}
                    </li>
                  )}
                </ul>
              </TabsContent>

              {isUser && (
                <TabsContent value="visits" className="mt-4">
                  <SiteVisitsPanel mode="client" projectId={a.projectId} />
                </TabsContent>
              )}
            </Tabs>
          </div>

          {/* Right: Auction Status & Bidding Gate */}
          <div className="order-1 space-y-4 lg:order-2 lg:sticky lg:top-20 lg:self-start">
            {isUser && userProfile ? (
              <>
                <BidPanel
                  a={a}
                  me={{
                    clientId: userProfile.bidderRef,
                    name: userProfile.name,
                    emdVerified: eligible,
                  }}
                  now={now}
                  names={bidderNames}
                  onPlaceBid={(amount) => placeBid(a.id, amount)}
                  onSetAutoBid={(max) => setAutoBid(a.id, max)}
                  verificationMessage={
                    userProfile.kycStatus === "Pending Review"
                      ? dict.userAuctions.pendingApprovalMsg
                      : dict.userAuctions.completeVerificationMsg
                  }
                  verificationActionTo="/user/dashboard"
                  verificationActionLabel={
                    userProfile.kycStatus === "Pending Review"
                      ? dict.userAuctions.checkVerificationStatus
                      : dict.userAuctions.completeAuctionVerification
                  }
                />
                {a.winner?.clientId === userProfile.bidderRef && <InvoiceCard a={a} now={now} />}
              </>
            ) : (
              <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/40 bg-champagne/15 px-2.5 py-0.5 text-xs font-medium text-champagne-ink">
                    <Lock className="size-3.5" />
                    {dict.userAuctions.signInToBid}
                  </span>
                  <Countdown a={a} now={now} />
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {a.mode === "sealed"
                      ? dict.propertyDetail.startingTenderPrice
                      : dict.userAuctions.startingCurrentPrice}
                  </p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">
                    {formatINR(a.basePrice)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tf(dict.propertyDetail.minIncrement, { amount: formatINR(a.increment) })}
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border border-border bg-secondary/45 p-3.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5 font-semibold text-foreground">
                    <ShieldCheck className="size-4 text-champagne-ink" />
                    {dict.userAuctions.verifiedUserParticipation}
                  </p>
                  <p>{dict.userAuctions.verifiedUserParticipationDesc}</p>
                </div>

                <div className="grid gap-2">
                  <Button asChild>
                    <Link to="/user/login">
                      <UserRound className="size-4" />
                      {dict.nav.userSignIn}
                    </Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to="/user/register">{dict.nav.createUserAccount}</Link>
                  </Button>
                </div>
              </div>
            )}

            {eligible && (
              <div className="flex items-center gap-2 rounded-xl border border-success/35 bg-success/10 px-3.5 py-2.5 text-xs text-success">
                <BadgeCheck className="size-4 shrink-0" />
                <span>
                  {tf(dict.userAuctions.verifiedForAuctionsBanner, {
                    ref: userProfile?.bidderRef ?? "",
                  })}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {isUser && (
        <SiteVisitDialog
          open={visitOpen}
          onOpenChange={setVisitOpen}
          projectId={a.projectId}
          projectName={a.title}
          auctionId={a.id}
          location={locationInfo}
          defaultPurpose="Pre-bid property inspection"
        />
      )}
    </UserPortalShell>
  );
}
