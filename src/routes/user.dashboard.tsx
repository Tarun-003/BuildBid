import { useEffect, useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  BadgeCheck,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Gavel,
  Heart,
  Lock,
  MessageSquare,
  ShieldCheck,
  Trophy,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/app/StatusBadge";
import { useNow } from "@/components/auction/useNow";
import { PropertyCard } from "@/components/marketplace/PropertyCard";
import { UserPortalShell } from "@/components/marketplace/UserPortalShell";
import { PortalLoading } from "@/components/app/NotSignedIn";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SiteVisitsPanel } from "@/components/visits/SiteVisitsPanel";
import { effectiveStatus, highestBid } from "@/lib/auction";
import { formatINR } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { isUserAuctionEligible, type UserKycDocType } from "@/lib/marketplace";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/user/dashboard")({
  head: () => ({
    meta: [
      { title: "User Dashboard — BuildBid" },
      {
        name: "description",
        content:
          "Manage your BuildBid profile, saved favourite properties, builder inquiries, verification, and bidding history.",
      },
    ],
  }),
  component: UserDashboardPage,
});

function UserDashboardPage() {
  const {
    session,
    userProfile,
    isLoading,
    publicProperties,
    auctions,
    inquiries,
    siteVisits,
    updateUserProfile,
    submitUserVerification,
  } = useStore();
  const { dict, tf, translateEnum, translateError, formatDate } = useI18n();
  const now = useNow();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);

  const [kycDocType, setKycDocType] = useState<UserKycDocType>("PAN");
  const [kycDocLast4, setKycDocLast4] = useState("");
  const [emdAmount, setEmdAmount] = useState("200000");
  const [emdReference, setEmdReference] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);

  useEffect(() => {
    if (!userProfile) return;
    setName(userProfile.name);
    setPhone(userProfile.phone);
    setCity(userProfile.city);
    setBio(userProfile.bio);
    if (userProfile.kycDocType) setKycDocType(userProfile.kycDocType);
    if (userProfile.kycDocLast4) setKycDocLast4(userProfile.kycDocLast4);
    if (userProfile.emdAmount > 0) setEmdAmount(String(userProfile.emdAmount));
    if (userProfile.emdReference) setEmdReference(userProfile.emdReference);
  }, [userProfile]);

  if (isLoading && (session?.role !== "user" || !userProfile)) {
    return (
      <UserPortalShell>
        <PortalLoading role="User" />
      </UserPortalShell>
    );
  }

  if (session?.role !== "user" || !userProfile) {
    return (
      <UserPortalShell>
        <div className="flex min-h-[55vh] items-center justify-center px-4">
          <div className="glass-panel max-w-md rounded-3xl p-8 text-center">
            <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary/70 text-champagne-ink">
              <Lock className="size-5" />
            </span>
            <h1 className="text-xl font-semibold text-foreground">
              {dict.userDashboard.signInRequiredTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {dict.userDashboard.signInRequiredDesc}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button asChild>
                <Link to="/user/login">{dict.nav.userSignIn}</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/user/register">{dict.nav.createUserAccount}</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {dict.userDashboard.orContinueBrowsing}{" "}
              <Link to="/properties" className="font-medium text-champagne-ink hover:underline">
                {dict.nav.browseProperties}
              </Link>{" "}
              {dict.userDashboard.withoutSigningIn}
            </p>
          </div>
        </div>
      </UserPortalShell>
    );
  }

  const eligible = isUserAuctionEligible(userProfile);
  const favoriteProperties = publicProperties.filter((p) => userProfile.favorites.includes(p.id));

  const bidEntries = auctions
    .map((a) => {
      const myBids = a.bids.filter((b) => b.clientId === userProfile.bidderRef);
      const myMaxAuto = a.autoBids[userProfile.bidderRef];
      const won = a.winner?.clientId === userProfile.bidderRef;
      if (myBids.length === 0 && !myMaxAuto && !won) return null;
      const myBest = myBids.reduce((m, b) => Math.max(m, b.amount), 0);
      const latestAt = myBids.reduce((m, b) => Math.max(m, b.at), 0);
      const lead = highestBid(a);
      const st = now === null ? a.status : effectiveStatus(a, now);
      return {
        auction: a,
        myBest,
        bidCount: myBids.length,
        myMaxAuto,
        won,
        isLeading: lead?.clientId === userProfile.bidderRef,
        leadAmount: lead?.amount ?? a.basePrice,
        latestAt,
        effectiveStatus: st,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileBusy(true);
    try {
      await updateUserProfile({ name, phone, city, bio });
      toast.success(dict.userDashboard.profileUpdatedToast);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setProfileBusy(false);
    }
  };

  const handleVerificationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setVerifyBusy(true);
    try {
      await submitUserVerification({
        kycDocType,
        kycDocLast4,
        city,
        emdAmount: Number(emdAmount),
        emdReference,
      });
      toast.success(dict.userDashboard.verificationSubmittedToast, {
        description: dict.userDashboard.verificationSubmittedDesc,
      });
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setVerifyBusy(false);
    }
  };

  return (
    <UserPortalShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-ink">
              {dict.userDashboard.eyebrow}
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-foreground">
              {tf(dict.userDashboard.welcomeUser, {
                name: userProfile.name.split(" ")[0] ?? userProfile.name,
              })}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {userProfile.email} · {dict.userDashboard.bidderRef}{" "}
              <span className="font-mono font-medium text-foreground">{userProfile.bidderRef}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/properties">
                <Building2 className="size-4" />
                {dict.userDashboard.browseProperties}
              </Link>
            </Button>
            <Button asChild>
              <Link to="/user/auctions">
                <Gavel className="size-4" />
                {dict.userDashboard.exploreAuctions}
              </Link>
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/15 text-champagne-ink">
              <ShieldCheck className="size-5" />
            </span>
            <p className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">
              {dict.userDashboard.auctionEligibility}
            </p>
            <div className="mt-2">
              {eligible ? (
                <StatusBadge tone="success">{dict.userDashboard.verifiedReadyToBid}</StatusBadge>
              ) : userProfile.kycStatus === "Pending Review" ? (
                <StatusBadge tone="warning">{dict.userDashboard.pendingVerification}</StatusBadge>
              ) : (
                <StatusBadge tone="muted">{dict.userDashboard.verificationRequired}</StatusBadge>
              )}
            </div>
          </div>

          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/15 text-champagne-ink">
              <Heart className="size-5" />
            </span>
            <p className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">
              {dict.userDashboard.savedFavourites}
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground">{favoriteProperties.length}</p>
          </div>

          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/15 text-champagne-ink">
              <Gavel className="size-5" />
            </span>
            <p className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">
              {dict.userDashboard.auctionsParticipated}
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground">{bidEntries.length}</p>
          </div>

          <div className="bb-card-interactive rounded-2xl border border-border bg-card p-5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/15 text-champagne-ink">
              <MessageSquare className="size-5" />
            </span>
            <p className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">
              {dict.userDashboard.inquiriesAndVisits}
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              {inquiries.length} ·{" "}
              {tf(dict.userDashboard.visitsSuffix, { count: siteVisits.length })}
            </p>
          </div>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="verification">
          <TabsList className="flex h-auto flex-wrap justify-start gap-1 p-1">
            <TabsTrigger value="verification">{dict.userDashboard.tabs.verification}</TabsTrigger>
            <TabsTrigger value="bids">
              {tf(dict.userDashboard.tabs.bids, { count: bidEntries.length })}
            </TabsTrigger>
            <TabsTrigger value="favourites">
              {tf(dict.userDashboard.tabs.favourites, { count: favoriteProperties.length })}
            </TabsTrigger>
            <TabsTrigger value="inquiries">
              {tf(dict.userDashboard.tabs.inquiries, { count: inquiries.length })}
            </TabsTrigger>
            <TabsTrigger value="visits">
              {tf(dict.userDashboard.tabs.visits, { count: siteVisits.length })}
            </TabsTrigger>
            <TabsTrigger value="profile">{dict.userDashboard.tabs.profile}</TabsTrigger>
          </TabsList>

          {/* 1. Verification & Eligibility */}
          <TabsContent value="verification" className="mt-4">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {dict.userDashboard.verificationHeading}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {dict.userDashboard.verificationDesc}
                  </p>
                </div>

                {eligible ? (
                  <div className="flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4">
                    <BadgeCheck className="mt-0.5 size-5 shrink-0 text-success" />
                    <div className="space-y-1 text-sm">
                      <p className="font-semibold text-success">
                        {dict.userDashboard.verifiedBannerTitle}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        KYC: {translateEnum("kycDocTypes", userProfile.kycDocType ?? "")} ••••
                        {userProfile.kycDocLast4} · EMD: {formatINR(userProfile.emdAmount)} (
                        {userProfile.emdReference})
                      </p>
                      <Button size="sm" className="mt-2" asChild>
                        <Link to="/user/auctions">{dict.userDashboard.enterPropertyAuctions}</Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleVerificationSubmit(e)} className="space-y-4">
                    {userProfile.kycStatus === "Pending Review" && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs">
                        <Clock className="mt-0.5 size-4 shrink-0 text-warning" />
                        <span>{dict.userDashboard.pendingReviewNotice}</span>
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>{dict.userDashboard.govIdType}</Label>
                        <Select
                          value={kycDocType}
                          onValueChange={(v) => setKycDocType(v as UserKycDocType)}
                        >
                          <SelectTrigger aria-label={dict.userDashboard.govIdType}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PAN">{dict.userDashboard.panCard}</SelectItem>
                            <SelectItem value="Aadhaar">
                              {dict.userDashboard.aadhaarCard}
                            </SelectItem>
                            <SelectItem value="Passport">
                              {dict.userDashboard.passportDoc}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="kyc-last4">{dict.userDashboard.idLast4}</Label>
                        <Input
                          id="kyc-last4"
                          maxLength={4}
                          required
                          value={kycDocLast4}
                          onChange={(e) => setKycDocLast4(e.target.value.toUpperCase())}
                          placeholder="e.g. 4821"
                          className="font-mono uppercase"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="emd-amount">{dict.userDashboard.refundableEmdAmount}</Label>
                        <Input
                          id="emd-amount"
                          type="number"
                          min={100000}
                          step={50000}
                          required
                          value={emdAmount}
                          onChange={(e) => setEmdAmount(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="emd-ref">{dict.userDashboard.emdRefLabel}</Label>
                        <Input
                          id="emd-ref"
                          required
                          value={emdReference}
                          onChange={(e) => setEmdReference(e.target.value)}
                          placeholder="e.g. UTR-HDFC-992014"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="verify-city">{dict.userDashboard.cityOfResidence}</Label>
                      <Input
                        id="verify-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Bengaluru"
                      />
                    </div>

                    <Button type="submit" disabled={verifyBusy}>
                      <ShieldCheck className="size-4" />
                      {verifyBusy
                        ? dict.common.submitting
                        : dict.userDashboard.submitVerificationBtn}
                    </Button>
                  </form>
                )}
              </section>

              <aside className="space-y-3 rounded-2xl border border-border bg-card p-5">
                <h3 className="font-semibold text-foreground">
                  {dict.userDashboard.eligibilityChecklist}
                </h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                    <div>
                      <p className="font-medium text-foreground">
                        {dict.userDashboard.userAccountActive}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {dict.userDashboard.userAccountActiveDesc}
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className={`mt-0.5 size-4 shrink-0 ${
                        userProfile.kycStatus === "Verified"
                          ? "text-success"
                          : "text-muted-foreground/40"
                      }`}
                    />
                    <div>
                      <p className="font-medium text-foreground">
                        {tf(dict.userDashboard.identityKyc, {
                          status: translateEnum("kycStatuses", userProfile.kycStatus),
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {dict.userDashboard.identityKycDesc}
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className={`mt-0.5 size-4 shrink-0 ${
                        userProfile.emdStatus === "Verified"
                          ? "text-success"
                          : "text-muted-foreground/40"
                      }`}
                    />
                    <div>
                      <p className="font-medium text-foreground">
                        {tf(dict.userDashboard.refundableEmd, {
                          status: translateEnum("emdStatuses", userProfile.emdStatus),
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {dict.userDashboard.refundableEmdDesc}
                      </p>
                    </div>
                  </li>
                </ul>
              </aside>
            </div>
          </TabsContent>

          {/* 2. Bidding History */}
          <TabsContent value="bids" className="mt-4">
            {bidEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
                <Gavel className="mx-auto size-9 text-champagne-ink/80" />
                <p className="mt-2 font-medium text-foreground">{dict.userDashboard.noBidsTitle}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {dict.userDashboard.noBidsDesc}
                </p>
                <Button className="mt-4" asChild>
                  <Link to="/user/auctions">{dict.userDashboard.viewPropertyAuctions}</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {bidEntries.map((entry) => (
                  <article
                    key={entry.auction.id}
                    className="bb-card-interactive flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-foreground">{entry.auction.title}</h3>
                        {entry.won ? (
                          <StatusBadge tone="success">
                            <Trophy className="mr-1 inline size-3" />
                            {dict.userDashboard.wonAuction}
                          </StatusBadge>
                        ) : entry.auction.mode === "sealed" ? (
                          <StatusBadge tone="warning">
                            {dict.userDashboard.sealedTenderSubmitted}
                          </StatusBadge>
                        ) : entry.isLeading ? (
                          <StatusBadge tone="success">
                            {dict.userDashboard.highestBidder}
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="muted">{dict.userDashboard.outbid}</StatusBadge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {entry.auction.location} ·{" "}
                        {tf(dict.userDashboard.bidsPlaced, { count: entry.bidCount })}
                        {entry.latestAt > 0 &&
                          ` · ${tf(dict.userDashboard.lastBid, {
                            date: formatDate(new Date(entry.latestAt).toISOString().slice(0, 10)),
                          })}`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="text-right text-sm">
                        <p className="text-xs text-muted-foreground">
                          {dict.userDashboard.yourBestBid}
                        </p>
                        <p className="font-bold text-foreground">
                          {entry.myBest > 0
                            ? formatINR(entry.myBest)
                            : dict.userDashboard.autoBidConfigured}
                        </p>
                        {entry.myMaxAuto && (
                          <p className="text-xs text-champagne-ink">
                            {tf(dict.userDashboard.proxyMax, {
                              amount: formatINR(entry.myMaxAuto),
                            })}
                          </p>
                        )}
                      </div>
                      <Button size="sm" asChild>
                        <Link
                          to="/user/auctions/$auctionId"
                          params={{ auctionId: entry.auction.id }}
                        >
                          {dict.userDashboard.openRoom}
                        </Link>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </TabsContent>

          {/* 3. Saved Favourites */}
          <TabsContent value="favourites" className="mt-4">
            {favoriteProperties.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
                <Heart className="mx-auto size-9 text-champagne-ink/80" />
                <p className="mt-2 font-medium text-foreground">
                  {dict.userDashboard.noSavedTitle}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {dict.userDashboard.noSavedDesc}
                </p>
                <Button className="mt-4" asChild>
                  <Link to="/properties">{dict.userDashboard.browseProperties}</Link>
                </Button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteProperties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* 4. Builder Inquiries */}
          <TabsContent value="inquiries" className="mt-4">
            {inquiries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
                <MessageSquare className="mx-auto size-9 text-champagne-ink/80" />
                <p className="mt-2 font-medium text-foreground">
                  {dict.userDashboard.noInquiriesTitle}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {dict.userDashboard.noInquiriesDesc}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <article
                    key={inq.id}
                    className="space-y-2.5 rounded-2xl border border-border bg-card p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          to="/properties/$propertyId"
                          params={{ propertyId: inq.propertyId }}
                          className="font-semibold text-foreground hover:text-champagne-ink hover:underline"
                        >
                          {inq.propertyTitle}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {tf(dict.userDashboard.toBuilder, { builder: inq.builderName })} ·{" "}
                          {inq.subject} · {formatDate(inq.createdAt.slice(0, 10))}
                        </p>
                      </div>
                      <StatusBadge tone={inq.status === "Replied" ? "success" : "warning"}>
                        {translateEnum("inquiryStatuses", inq.status)}
                      </StatusBadge>
                    </div>
                    <p className="text-sm text-muted-foreground">{inq.message}</p>
                    {inq.builderReply && (
                      <div className="rounded-xl border border-success/30 bg-success/10 p-3 text-sm">
                        <p className="text-xs font-semibold text-success">
                          {tf(dict.userDashboard.builderReply, { builder: inq.builderName })}
                        </p>
                        <p className="mt-1 text-foreground">{inq.builderReply}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </TabsContent>

          {/* 5. Site Visits */}
          <TabsContent value="visits" className="mt-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CalendarCheck className="size-4 text-champagne-ink" />
                <h2 className="font-semibold text-foreground">
                  {dict.userDashboard.myScheduledVisits}
                </h2>
              </div>
              <SiteVisitsPanel mode="client" />
            </div>
          </TabsContent>

          {/* 6. Profile Settings */}
          <TabsContent value="profile" className="mt-4">
            <section className="max-w-xl rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="inline-flex size-10 items-center justify-center rounded-xl border border-champagne/40 bg-charcoal text-champagne">
                  <UserRound className="size-5" />
                </span>
                <div>
                  <h2 className="font-semibold text-foreground">
                    {dict.userDashboard.personalProfile}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {tf(dict.userDashboard.memberSince, {
                      date: formatDate(userProfile.createdAt.slice(0, 10)),
                    })}
                  </p>
                </div>
              </div>

              <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name">{dict.auth.fullName}</Label>
                  <Input
                    id="prof-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-phone">{dict.auth.phoneNumber}</Label>
                    <Input
                      id="prof-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-city">{dict.userDashboard.preferredCity}</Label>
                    <Input
                      id="prof-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-bio">{dict.userDashboard.buyerBio}</Label>
                  <Textarea
                    id="prof-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={dict.userDashboard.buyerBioPlaceholder}
                  />
                </div>
                <Button type="submit" disabled={profileBusy}>
                  {profileBusy ? dict.common.saving : dict.userDashboard.saveProfile}
                </Button>
              </form>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </UserPortalShell>
  );
}
