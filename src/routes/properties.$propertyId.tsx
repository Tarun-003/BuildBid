import { useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  CalendarPlus,
  Car,
  CheckCircle2,
  Compass,
  Gavel,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  MessageSquare,
  Send,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Countdown } from "@/components/auction/Countdown";
import { useNow } from "@/components/auction/useNow";
import { SiteLocationCard } from "@/components/maps/SiteLocationCard";
import { PropertyMediaGallery } from "@/components/marketplace/PropertyMediaGallery";
import { UserPortalShell } from "@/components/marketplace/UserPortalShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SiteVisitDialog } from "@/components/visits/SiteVisitDialog";
import { highestBid } from "@/lib/auction";
import { formatINR } from "@/lib/construction";
import { displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/properties/$propertyId")({
  head: () => ({
    meta: [
      { title: "Property Details — BuildBid" },
      {
        name: "description",
        content:
          "Inspect photos, walkthrough videos, specifications, pricing, and location on BuildBid.",
      },
    ],
  }),
  component: PropertyDetailPage,
});

const INQUIRY_SUBJECT_KEYS = [
  "Property Details & Pricing",
  "Schedule Private Viewing",
  "Floor Plan & Legal Documents",
  "Auction Eligibility & Inspection",
] as const;

function PropertyDetailPage() {
  const { propertyId } = Route.useParams();
  const {
    publicProperties,
    publicAuctions,
    auctions,
    session,
    userProfile,
    toggleFavoriteProperty,
    sendPropertyInquiry,
  } = useStore();
  const { dict, tf, translateEnum, translateError } = useI18n();
  const navigate = useNavigate();
  const now = useNow();

  const [visitOpen, setVisitOpen] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [subject, setSubject] = useState<string>(INQUIRY_SUBJECT_KEYS[0]);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [inquiryBusy, setInquiryBusy] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);

  const subjectLabels: Record<string, string> = {
    "Property Details & Pricing": dict.propertyDetail.inquirySubjects.detailsPricing,
    "Schedule Private Viewing": dict.propertyDetail.inquirySubjects.scheduleViewing,
    "Floor Plan & Legal Documents": dict.propertyDetail.inquirySubjects.floorPlanLegal,
    "Auction Eligibility & Inspection": dict.propertyDetail.inquirySubjects.auctionEligibility,
  };

  const property = publicProperties.find((p) => p.id === propertyId);
  const isUser = session?.role === "user" && Boolean(userProfile);
  const isFavorited = Boolean(userProfile?.favorites.includes(propertyId));

  const linkedAuction = property?.auctionId
    ? (auctions.find((a) => a.id === property.auctionId) ??
      publicAuctions.find((a) => a.id === property.auctionId))
    : undefined;

  if (!property) {
    return (
      <UserPortalShell>
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <Building2 className="mx-auto size-10 text-muted-foreground/50" />
          <h1 className="mt-3 text-xl font-semibold text-foreground">
            {dict.propertyDetail.notFoundTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{dict.propertyDetail.notFoundDesc}</p>
          <Button className="mt-4" asChild>
            <Link to="/properties">{dict.propertyDetail.backToProperties}</Link>
          </Button>
        </div>
      </UserPortalShell>
    );
  }

  const locationInfo = {
    location: property.location,
    formattedAddress: property.formattedAddress ?? null,
    lat: property.lat ?? null,
    lng: property.lng ?? null,
    placeId: property.placeId ?? null,
  };

  const handleToggleFavorite = async () => {
    if (!isUser) {
      toast.info(dict.marketplace.signInToFavoriteToast, {
        action: {
          label: dict.nav.userSignIn,
          onClick: () => void navigate({ to: "/user/login" }),
        },
      });
      return;
    }
    if (favBusy) return;
    setFavBusy(true);
    try {
      const res = await toggleFavoriteProperty(property.id);
      toast.success(
        res.saved ? dict.marketplace.savedFavoriteToast : dict.marketplace.removedFavoriteToast,
      );
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setFavBusy(false);
    }
  };

  const handleInquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!isUser) {
      void navigate({ to: "/user/login" });
      return;
    }
    setInquiryBusy(true);
    try {
      await sendPropertyInquiry({
        propertyId: property.id,
        subject,
        message,
        phone: phone.trim() || userProfile?.phone || "",
      });
      setMessage("");
      setInquirySent(true);
      toast.success(dict.propertyDetail.inquirySentToast, {
        description: tf(dict.propertyDetail.inquirySentToastDesc, {
          builder: property.builderName,
        }),
      });
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setInquiryBusy(false);
    }
  };

  const handleVisitClick = () => {
    if (!isUser) {
      toast.info(dict.propertyDetail.signInToVisitToast, {
        action: {
          label: dict.nav.userSignIn,
          onClick: () => void navigate({ to: "/user/login" }),
        },
      });
      return;
    }
    setVisitOpen(true);
  };

  const leadBid = linkedAuction ? highestBid(linkedAuction) : null;

  return (
    <UserPortalShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/properties"
            className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
            {dict.propertyDetail.allProperties}
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={isFavorited ? "default" : "outline"}
              size="sm"
              disabled={favBusy}
              onClick={() => void handleToggleFavorite()}
            >
              <Heart className={`size-4 ${isFavorited ? "fill-current" : ""}`} />
              {isFavorited
                ? dict.propertyDetail.savedInFavourites
                : dict.propertyDetail.saveFavourite}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleVisitClick}>
              <CalendarPlus className="size-4" />
              {dict.propertyDetail.scheduleVisit}
            </Button>
          </div>
        </div>

        {/* Title & Key Price Banner */}
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                tone={
                  property.availability === "Available" || property.availability === "Auction Live"
                    ? "success"
                    : property.availability === "Upcoming Auction"
                      ? "warning"
                      : "muted"
                }
              >
                {translateEnum("propertyAvailabilities", property.availability)}
              </StatusBadge>
              {property.isCompletedBuild && (
                <span className="inline-flex items-center gap-1 rounded-full border border-champagne/40 bg-champagne/15 px-2.5 py-0.5 text-xs font-medium text-champagne-ink">
                  <BadgeCheck className="size-3.5" />
                  {dict.propertyDetail.completedByRegisteredBuilder}
                </span>
              )}
              <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-xs text-muted-foreground">
                {translateEnum("propertyTypes", property.propertyType)}
              </span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {property.title}
            </h1>
            <p className="text-sm text-muted-foreground">{property.tagline}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 text-champagne-ink" />
              {displayAddress(locationInfo)} · {dict.propertyDetail.builtBy}{" "}
              <b className="text-foreground">{property.builderName}</b>
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {linkedAuction
                ? dict.propertyDetail.auctionGuidePrice
                : dict.propertyDetail.sellingPrice}
            </p>
            <p className="text-3xl font-bold tracking-tight text-foreground">
              {formatINR(property.price)}
            </p>
            <p className="text-xs text-muted-foreground">{property.possessionStatus}</p>
          </div>
        </div>

        {/* Main 2-column grid */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
          {/* Left: Gallery, Description, Specs, Location */}
          <div className="min-w-0 space-y-6">
            <PropertyMediaGallery
              title={property.title}
              coverImage={property.coverImage}
              gallery={property.gallery}
              videos={property.videos}
            />

            {/* Quick Facts Grid */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  icon: BedDouble,
                  label: dict.propertyDetail.bedrooms,
                  value: tf(dict.marketplace.bhkUnit, { n: property.bhk }),
                },
                {
                  icon: Bath,
                  label: dict.propertyDetail.bathrooms,
                  value: tf(dict.propertyDetail.bathsUnit, { count: property.bathrooms }),
                },
                {
                  icon: Maximize2,
                  label: dict.propertyDetail.builtUpArea,
                  value: `${property.areaSqFt.toLocaleString("en-IN")} ${dict.marketplace.sqFt}`,
                },
                {
                  icon: Compass,
                  label: dict.propertyDetail.facingAndYear,
                  value: `${property.facing} · ${property.yearBuilt}`,
                },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-border bg-card p-4">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <stat.icon className="size-3.5 text-champagne-ink" />
                    {stat.label}
                  </p>
                  <p className="mt-1 font-semibold text-foreground">{stat.value}</p>
                </div>
              ))}
            </section>

            {/* Overview & Highlights */}
            <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {dict.propertyDetail.residenceOverview}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {property.description}
                </p>
              </div>

              <div className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-3">
                <div>
                  <span className="text-xs text-muted-foreground">
                    {dict.propertyDetail.furnishing}
                  </span>
                  <p className="font-medium text-foreground">
                    {translateEnum("propertyFurnishings", property.furnishing)}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">
                    {dict.propertyDetail.plotArea}
                  </span>
                  <p className="font-medium text-foreground">
                    {property.plotAreaSqFt
                      ? `${property.plotAreaSqFt.toLocaleString("en-IN")} ${dict.marketplace.sqFt}`
                      : dict.propertyDetail.duplexSkyUnit}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">
                    {dict.propertyDetail.coveredParking}
                  </span>
                  <p className="flex items-center gap-1 font-medium text-foreground">
                    <Car className="size-3.5 text-champagne-ink" />
                    {tf(dict.propertyDetail.baysUnit, { count: property.parkingSpots })}
                  </p>
                </div>
              </div>

              {property.highlights.length > 0 && (
                <div className="border-t border-border pt-4">
                  <h3 className="text-sm font-semibold text-foreground">
                    {dict.propertyDetail.keyHighlights}
                  </h3>
                  <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {property.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Architectural Specifications */}
            {property.specifications.length > 0 && (
              <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                  <Layers className="size-4 text-champagne-ink" />
                  {dict.propertyDetail.specsStandards}
                </h2>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  {property.specifications.map((spec) => (
                    <div
                      key={spec.label}
                      className="rounded-xl border border-border bg-secondary/35 p-3.5"
                    >
                      <dt className="text-xs text-muted-foreground">
                        {translateEnum("specLabels", spec.label)}
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-foreground">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Google Maps Location */}
            <SiteLocationCard
              title={property.title}
              location={locationInfo}
              showLandmarks
              onRequestVisit={handleVisitClick}
            />
          </div>

          {/* Right Sidebar: Auction Link & Contact Builder */}
          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            {linkedAuction && (
              <div className="space-y-3 rounded-2xl border border-champagne/45 bg-card p-5 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-champagne-ink">
                    <Gavel className="size-3.5" />
                    {dict.propertyDetail.propertyAuction}
                  </span>
                  <Countdown a={linkedAuction} now={now} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {linkedAuction.mode === "sealed"
                      ? dict.propertyDetail.startingTenderPrice
                      : leadBid
                        ? dict.propertyDetail.currentHighestBid
                        : dict.propertyDetail.startingBasePrice}
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {linkedAuction.mode === "sealed"
                      ? formatINR(linkedAuction.basePrice)
                      : formatINR(leadBid?.amount ?? linkedAuction.basePrice)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tf(dict.propertyDetail.minIncrement, {
                      amount: formatINR(linkedAuction.increment),
                    })}{" "}
                    · {translateEnum("auctionModes", linkedAuction.mode)}
                  </p>
                </div>
                <Button className="w-full" asChild>
                  <Link to="/user/auctions/$auctionId" params={{ auctionId: linkedAuction.id }}>
                    <Gavel className="size-4" />
                    {dict.propertyDetail.enterAuctionRoom}
                  </Link>
                </Button>
              </div>
            )}

            {/* Contact Builder Card */}
            <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-champagne/40 bg-charcoal text-champagne">
                  <MessageSquare className="size-4" />
                </span>
                <div>
                  <h2 className="font-semibold text-foreground">
                    {dict.propertyDetail.contactBuilder}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {dict.propertyDetail.directInquiryTo}{" "}
                    <b className="text-foreground">{property.builderName}</b>
                  </p>
                </div>
              </div>

              {isUser ? (
                inquirySent ? (
                  <div className="space-y-3 rounded-xl border border-success/35 bg-success/10 p-4 text-sm">
                    <p className="font-semibold text-success">
                      {dict.propertyDetail.inquirySentTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {tf(dict.propertyDetail.inquirySentDesc, {
                        builder: property.builderName,
                      })}
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" asChild>
                        <Link to="/user/dashboard">{dict.propertyDetail.openDashboard}</Link>
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setInquirySent(false)}>
                        {dict.propertyDetail.sendAnother}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleInquiry(e)} className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>{dict.propertyDetail.topic}</Label>
                      <Select value={subject} onValueChange={setSubject}>
                        <SelectTrigger aria-label={dict.propertyDetail.topic}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {INQUIRY_SUBJECT_KEYS.map((s) => (
                            <SelectItem key={s} value={s}>
                              {subjectLabels[s] ?? s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="inq-phone">{dict.propertyDetail.contactPhone}</Label>
                      <Input
                        id="inq-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={userProfile?.phone || "+91 98112 44908"}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="inq-msg">{dict.propertyDetail.message}</Label>
                      <Textarea
                        id="inq-msg"
                        rows={3}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={tf(dict.propertyDetail.messagePlaceholder, {
                          builder: property.builderName,
                          title: property.title,
                        })}
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={inquiryBusy}>
                      <Send className="size-4" />
                      {inquiryBusy
                        ? dict.propertyDetail.sending
                        : dict.propertyDetail.sendInquiryBtn}
                    </Button>
                  </form>
                )
              ) : (
                <div className="space-y-3 rounded-xl border border-border bg-secondary/40 p-4 text-sm">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {tf(dict.propertyDetail.guestContactPrompt, {
                      builder: property.builderName,
                    })}
                  </p>
                  <div className="grid gap-2">
                    <Button size="sm" asChild>
                      <Link to="/user/login">
                        <UserRound className="size-3.5" />
                        {dict.nav.userSignIn}
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/user/register">{dict.nav.createUserAccount}</Link>
                    </Button>
                  </div>
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>

      {isUser && (
        <SiteVisitDialog
          open={visitOpen}
          onOpenChange={setVisitOpen}
          projectId={property.id}
          projectName={property.title}
          auctionId={property.auctionId}
          location={locationInfo}
          defaultPurpose="Property purchase walkthrough"
        />
      )}
    </UserPortalShell>
  );
}
