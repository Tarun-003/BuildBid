import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Building2,
  ExternalLink,
  Film,
  ImagePlus,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/app/StatusBadge";
import { LocationPickerField, type LocationDraft } from "@/components/maps/LocationPicker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/construction";
import { displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import {
  PROPERTY_AVAILABILITIES,
  PROPERTY_FURNISHINGS,
  PROPERTY_TYPES,
  type MarketplaceProperty,
  type PropertyAvailability,
  type PropertyFurnishing,
  type PropertyGalleryItem,
  type PropertySpecItem,
  type PropertyType,
  type PropertyVideoItem,
} from "@/lib/marketplace";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder/properties")({
  head: () => ({
    meta: [
      { title: "Marketplace Listings — BuildBid Builder" },
      {
        name: "description",
        content:
          "Upload, edit, and publish properties to the BuildBid User Portal and respond to buyer inquiries.",
      },
    ],
  }),
  component: BuilderPropertiesPage,
});

const PRESET_IMAGES = [
  { label: "Twilight Villa", url: "/site/hero-villa.jpg" },
  { label: "Horizon Limestone", url: "/site/property-horizon.jpg" },
  { label: "Skyline Courtyard", url: "/site/property-skyline.jpg" },
  { label: "Structural Frame", url: "/site/structure.jpg" },
];

const EMPTY_LOC: LocationDraft = {
  location: "",
  formattedAddress: null,
  lat: null,
  lng: null,
  placeId: null,
};

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxW = 1280;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function BuilderPropertiesPage() {
  const {
    builderProperties,
    projects,
    inquiries,
    upsertMarketplaceProperty,
    togglePropertyPublished,
    replyPropertyInquiry,
  } = useStore();
  const { dict, tf, translateEnum, translateError, formatDate } = useI18n();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [linkedProjectId, setLinkedProjectId] = useState<string>("__none__");
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [propertyType, setPropertyType] = useState<PropertyType>("Villa");
  const [availability, setAvailability] = useState<PropertyAvailability>("Available");
  const [isCompletedBuild, setIsCompletedBuild] = useState(true);
  const [published, setPublished] = useState(true);
  const [price, setPrice] = useState("14500000");
  const [bhk, setBhk] = useState("4");
  const [bathrooms, setBathrooms] = useState("4");
  const [areaSqFt, setAreaSqFt] = useState("3200");
  const [plotAreaSqFt, setPlotAreaSqFt] = useState("3600");
  const [furnishing, setFurnishing] = useState<PropertyFurnishing>("Semi-Furnished");
  const [possessionStatus, setPossessionStatus] = useState("Ready to Move");
  const [yearBuilt, setYearBuilt] = useState("2026");
  const [facing, setFacing] = useState("East");
  const [parkingSpots, setParkingSpots] = useState("2");
  const [highlightsText, setHighlightsText] = useState(
    "100% Completed Build\nItalian Marble & Engineered Wood\nRERA & OC Certified",
  );
  const [specs, setSpecs] = useState<PropertySpecItem[]>([
    { label: "Concrete Grade", value: "M25 slabs · M30 columns" },
    { label: "Reinforcement Steel", value: "Fe 550D TMT" },
  ]);
  const [locDraft, setLocDraft] = useState<LocationDraft>(EMPTY_LOC);
  const [coverImage, setCoverImage] = useState("/site/hero-villa.jpg");
  const [gallery, setGallery] = useState<PropertyGalleryItem[]>([
    { id: "g1", url: "/site/hero-villa.jpg", caption: "Primary exterior elevation" },
  ]);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [newPhotoCaption, setNewPhotoCaption] = useState("");
  const [videos, setVideos] = useState<PropertyVideoItem[]>([]);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoTitle, setNewVideoTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  const specProjects = projects.filter((p) => p.kind === "spec");

  const openCreate = () => {
    setEditingId(null);
    setLinkedProjectId("__none__");
    setTitle("");
    setTagline("");
    setDescription("");
    setPropertyType("Villa");
    setAvailability("Available");
    setIsCompletedBuild(true);
    setPublished(true);
    setPrice("14500000");
    setBhk("4");
    setBathrooms("4");
    setAreaSqFt("3200");
    setPlotAreaSqFt("3600");
    setFurnishing("Semi-Furnished");
    setPossessionStatus("Ready to Move");
    setYearBuilt(String(new Date().getFullYear()));
    setFacing("East");
    setParkingSpots("2");
    setHighlightsText("100% Completed Build\nItalian Marble Flooring\nRERA & OC Certified");
    setSpecs([
      { label: "Concrete Grade", value: "M25 slabs · M30 columns" },
      { label: "Reinforcement Steel", value: "Fe 550D TMT" },
    ]);
    setLocDraft(EMPTY_LOC);
    setCoverImage("/site/hero-villa.jpg");
    setGallery([{ id: "g1", url: "/site/hero-villa.jpg", caption: "Primary exterior elevation" }]);
    setVideos([]);
    setDialogOpen(true);
  };

  const openEdit = (p: MarketplaceProperty) => {
    setEditingId(p.id);
    setLinkedProjectId(p.projectId ?? "__none__");
    setTitle(p.title);
    setTagline(p.tagline);
    setDescription(p.description);
    setPropertyType(p.propertyType);
    setAvailability(p.availability);
    setIsCompletedBuild(p.isCompletedBuild);
    setPublished(p.published);
    setPrice(String(p.price));
    setBhk(String(p.bhk));
    setBathrooms(String(p.bathrooms));
    setAreaSqFt(String(p.areaSqFt));
    setPlotAreaSqFt(p.plotAreaSqFt ? String(p.plotAreaSqFt) : "");
    setFurnishing(p.furnishing);
    setPossessionStatus(p.possessionStatus);
    setYearBuilt(String(p.yearBuilt));
    setFacing(p.facing);
    setParkingSpots(String(p.parkingSpots));
    setHighlightsText(p.highlights.join("\n"));
    setSpecs(p.specifications.length > 0 ? p.specifications : [{ label: "", value: "" }]);
    setLocDraft({
      location: p.location,
      formattedAddress: p.formattedAddress ?? null,
      lat: p.lat ?? null,
      lng: p.lng ?? null,
      placeId: p.placeId ?? null,
    });
    setCoverImage(p.coverImage);
    setGallery(p.gallery);
    setVideos(p.videos);
    setDialogOpen(true);
  };

  const prefillFromSpecProject = (slug: string) => {
    setLinkedProjectId(slug);
    if (slug === "__none__") return;
    const proj = specProjects.find((x) => x.id === slug);
    if (!proj) return;
    setTitle(proj.name);
    setPrice(String(Math.round(proj.baseBudget * 1.2)));
    setLocDraft({
      location: proj.location,
      formattedAddress: proj.formattedAddress ?? null,
      lat: proj.lat ?? null,
      lng: proj.lng ?? null,
      placeId: proj.placeId ?? null,
    });
    if (proj.image) {
      setCoverImage(proj.image);
      setGallery([{ id: "proj-cover", url: proj.image, caption: proj.name }]);
    }
    setIsCompletedBuild(proj.status !== "Under Construction");
    setAvailability(proj.status === "Released for Bid" ? "Auction Live" : "Available");
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    try {
      const added: PropertyGalleryItem[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await compressImageFile(file);
        added.push({
          id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: dataUrl,
          caption: file.name.replace(/\.[^.]+$/, ""),
        });
      }
      setGallery((prev) => [...prev, ...added]);
      if (!coverImage && added[0]) setCoverImage(added[0].url);
      toast.success(tf(dict.builder.photosCount, { count: added.length }));
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      e.target.value = "";
    }
  };

  const addPhotoByUrl = () => {
    const url = newPhotoUrl.trim();
    if (!url) return;
    const item: PropertyGalleryItem = {
      id: `url-${Date.now()}`,
      url,
      caption: newPhotoCaption.trim() || title || "Property photo",
    };
    setGallery((prev) => [...prev, item]);
    if (!coverImage) setCoverImage(url);
    setNewPhotoUrl("");
    setNewPhotoCaption("");
  };

  const addVideo = () => {
    const url = newVideoUrl.trim();
    if (!url) return;
    setVideos((prev) => [
      ...prev,
      {
        id: `vid-${Date.now()}`,
        url,
        title: newVideoTitle.trim() || `${title || "Property"} Walkthrough`,
      },
    ]);
    setNewVideoUrl("");
    setNewVideoTitle("");
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertMarketplaceProperty({
        ...(editingId ? { id: editingId } : {}),
        projectId: linkedProjectId === "__none__" ? null : linkedProjectId,
        title,
        tagline,
        description,
        propertyType,
        availability,
        isCompletedBuild,
        published,
        price: Number(price),
        bhk: Number(bhk),
        bathrooms: Number(bathrooms),
        areaSqFt: Number(areaSqFt),
        plotAreaSqFt: plotAreaSqFt ? Number(plotAreaSqFt) : null,
        furnishing,
        possessionStatus,
        yearBuilt: Number(yearBuilt),
        facing,
        parkingSpots: Number(parkingSpots),
        highlights: highlightsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        specifications: specs.filter((s) => s.label.trim() && s.value.trim()),
        location: locDraft.location,
        formattedAddress: locDraft.formattedAddress,
        lat: locDraft.lat,
        lng: locDraft.lng,
        placeId: locDraft.placeId,
        coverImage,
        gallery,
        videos,
      });
      toast.success(
        published ? dict.builder.propertySavedPublishedToast : dict.builder.propertySavedDraftToast,
      );
      setDialogOpen(false);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setSaving(false);
    }
  };

  const handleReply = async (inquiryId: string) => {
    const reply = (replyDrafts[inquiryId] ?? "").trim();
    if (!reply) return;
    setReplyingId(inquiryId);
    try {
      await replyPropertyInquiry({ inquiryId, reply });
      setReplyDrafts((prev) => ({ ...prev, [inquiryId]: "" }));
      toast.success(dict.builder.replySentToast);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setReplyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{dict.builder.listingsTitle}</h1>
          <p className="text-sm text-muted-foreground">{dict.builder.listingsSubtitle}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          {dict.builder.uploadNewProperty}
        </Button>
      </div>

      <Tabs defaultValue="listings">
        <TabsList>
          <TabsTrigger value="listings">
            {tf(dict.builder.propertyListingsTab, { count: builderProperties.length })}
          </TabsTrigger>
          <TabsTrigger value="inquiries">
            {tf(dict.builder.userInquiriesTab, { count: inquiries.length })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="listings" className="mt-4">
          {builderProperties.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
              <Building2 className="mx-auto size-10 text-champagne-ink/80" />
              <h2 className="mt-3 text-lg font-semibold">{dict.builder.noListingsTitle}</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                {dict.builder.noListingsDesc}
              </p>
              <Button className="mt-5" onClick={openCreate}>
                <Plus className="size-4" />
                {dict.builder.uploadFirstProperty}
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {builderProperties.map((p) => (
                <article
                  key={p.id}
                  className="bb-card-interactive overflow-hidden rounded-2xl border border-border bg-card"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-secondary/40">
                    <img src={p.coverImage} alt={p.title} className="h-full w-full object-cover" />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <StatusBadge tone={p.published ? "success" : "muted"}>
                        {p.published ? dict.builder.publishedBadge : dict.builder.draftBadge}
                      </StatusBadge>
                      <StatusBadge tone="warning">
                        {translateEnum("propertyAvailabilities", p.availability)}
                      </StatusBadge>
                    </div>
                    <p className="absolute bottom-3 left-3 text-sm font-semibold text-white">
                      {formatINR(p.price)}
                    </p>
                  </div>

                  <div className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-foreground">{p.title}</h3>
                        <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <MapPin className="size-3 shrink-0 text-champagne-ink" />
                          <span className="truncate">{displayAddress(p)}</span>
                        </p>
                      </div>
                      <label className="flex shrink-0 items-center gap-2 text-xs">
                        <Switch
                          checked={p.published}
                          onCheckedChange={(val) =>
                            void togglePropertyPublished(p.id, val)
                              .then(() =>
                                toast.success(
                                  val ? dict.builder.publishedToast : dict.builder.unpublishedToast,
                                ),
                              )
                              .catch((err: unknown) => toast.error(translateError(err)))
                          }
                          aria-label={`${dict.builder.publishedBadge} ${p.title}`}
                        />
                      </label>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {tf(dict.marketplace.bhkUnit, { n: p.bhk })} ·{" "}
                      {p.areaSqFt.toLocaleString("en-IN")} {dict.marketplace.sqFt} ·{" "}
                      {translateEnum("propertyTypes", p.propertyType)} ·{" "}
                      {tf(dict.builder.photosCount, { count: p.gallery.length })} ·{" "}
                      {tf(dict.builder.videosCount, { count: p.videos.length })}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <Button type="button" size="sm" variant="outline" onClick={() => openEdit(p)}>
                        <Pencil className="size-3.5" />
                        {dict.builder.editDetailsMedia}
                      </Button>
                      {p.published && (
                        <Button type="button" size="sm" variant="ghost" asChild>
                          <Link to="/properties/$propertyId" params={{ propertyId: p.id }}>
                            {dict.builder.viewInUserPortal}
                            <ExternalLink className="size-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="inquiries" className="mt-4">
          {inquiries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
              <MessageSquare className="mx-auto size-9 text-champagne-ink/80" />
              <p className="mt-2 font-medium text-foreground">{dict.builder.noInquiriesTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{dict.builder.noInquiriesDesc}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <article
                  key={inq.id}
                  className="space-y-3 rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-foreground">{inq.propertyTitle}</h3>
                      <p className="text-xs text-muted-foreground">
                        {dict.builder.fromUser} <b className="text-foreground">{inq.userName}</b> (
                        {inq.userEmail} · {inq.userPhone}) ·{" "}
                        {formatDate(inq.createdAt.slice(0, 10))}
                      </p>
                      <p className="mt-1 text-xs font-medium text-champagne-ink">{inq.subject}</p>
                    </div>
                    <StatusBadge tone={inq.status === "Replied" ? "success" : "warning"}>
                      {translateEnum("inquiryStatuses", inq.status)}
                    </StatusBadge>
                  </div>
                  <p className="text-sm text-muted-foreground">{inq.message}</p>
                  {inq.builderReply ? (
                    <div className="rounded-xl border border-success/30 bg-success/10 p-3 text-sm">
                      <p className="text-xs font-semibold text-success">{dict.builder.yourReply}</p>
                      <p className="mt-1 text-foreground">{inq.builderReply}</p>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        value={replyDrafts[inq.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                        }
                        placeholder={dict.builder.replyPlaceholder}
                      />
                      <Button
                        type="button"
                        disabled={replyingId === inq.id || !(replyDrafts[inq.id] ?? "").trim()}
                        onClick={() => void handleReply(inq.id)}
                      >
                        <Send className="size-3.5" />
                        {dict.builder.replyBtn}
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Upload / Edit Property Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? dict.builder.editPropertyTitle : dict.builder.uploadPropertyTitle}
            </DialogTitle>
            <DialogDescription>{dict.builder.propertyDialogDesc}</DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-5">
            {!editingId && specProjects.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-border bg-secondary/35 p-3">
                <Label>{dict.builder.importSpecProject}</Label>
                <Select value={linkedProjectId} onValueChange={prefillFromSpecProject}>
                  <SelectTrigger>
                    <SelectValue placeholder={dict.builder.standaloneListing} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{dict.builder.standaloneListing}</SelectItem>
                    {specProjects.map((sp) => (
                      <SelectItem key={sp.id} value={sp.id}>
                        {sp.name} ({translateEnum("projectStatuses", sp.status)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prop-title">{dict.builder.propertyTitleLabel}</Label>
                <Input
                  id="prop-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Crestview Villa - Residence 09"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prop-tagline">{dict.builder.shortTaglineLabel}</Label>
                <Input
                  id="prop-tagline"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Completed architectural courtyard villa with private garden"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prop-desc">{dict.builder.fullDescLabel}</Label>
                <Textarea
                  id="prop-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe layout, architectural finishes, structural quality, and surroundings…"
                />
              </div>

              <div className="space-y-1.5">
                <Label>{dict.builder.propertyTypeLabel}</Label>
                <Select
                  value={propertyType}
                  onValueChange={(v) => setPropertyType(v as PropertyType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {translateEnum("propertyTypes", t)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>{dict.builder.availabilityLabel}</Label>
                <Select
                  value={availability}
                  onValueChange={(v) => setAvailability(v as PropertyAvailability)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_AVAILABILITIES.map((a) => (
                      <SelectItem key={a} value={a}>
                        {translateEnum("propertyAvailabilities", a)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-price">{dict.builder.guidePriceLabel}</Label>
                <Input
                  id="prop-price"
                  type="number"
                  min={100000}
                  step={50000}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>{dict.builder.furnishingLabel}</Label>
                <Select
                  value={furnishing}
                  onValueChange={(v) => setFurnishing(v as PropertyFurnishing)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_FURNISHINGS.map((f) => (
                      <SelectItem key={f} value={f}>
                        {translateEnum("propertyFurnishings", f)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prop-bhk">{dict.builder.bhkLabel}</Label>
                  <Input
                    id="prop-bhk"
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={bhk}
                    onChange={(e) => setBhk(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-baths">{dict.builder.bathsLabel}</Label>
                  <Input
                    id="prop-baths"
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-parking">{dict.builder.parkingLabel}</Label>
                  <Input
                    id="prop-parking"
                    type="number"
                    min={0}
                    max={10}
                    value={parkingSpots}
                    onChange={(e) => setParkingSpots(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prop-area">{dict.builder.builtUpAreaLabel}</Label>
                  <Input
                    id="prop-area"
                    type="number"
                    min={200}
                    required
                    value={areaSqFt}
                    onChange={(e) => setAreaSqFt(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-plot">{dict.builder.plotAreaLabel}</Label>
                  <Input
                    id="prop-plot"
                    type="number"
                    min={0}
                    value={plotAreaSqFt}
                    onChange={(e) => setPlotAreaSqFt(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-possession">{dict.builder.possessionStatusLabel}</Label>
                <Input
                  id="prop-possession"
                  value={possessionStatus}
                  onChange={(e) => setPossessionStatus(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prop-facing">{dict.builder.facingLabel}</Label>
                  <Input
                    id="prop-facing"
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-year">{dict.builder.yearBuiltLabel}</Label>
                  <Input
                    id="prop-year"
                    type="number"
                    value={yearBuilt}
                    onChange={(e) => setYearBuilt(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <span>{dict.builder.completedBuildSwitch}</span>
                <Switch checked={isCompletedBuild} onCheckedChange={setIsCompletedBuild} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <span>{dict.builder.publishToPortalSwitch}</span>
                <Switch checked={published} onCheckedChange={setPublished} />
              </label>
            </div>

            <LocationPickerField value={locDraft} onChange={setLocDraft} id="prop-loc" />

            {/* Photo Gallery Manager */}
            <div className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="flex items-center gap-1.5">
                  <ImagePlus className="size-4 text-champagne-ink" />
                  {tf(dict.builder.photosGalleryLabel, { count: gallery.length })}
                </Label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent">
                  <Upload className="size-3.5" />
                  {dict.builder.uploadPhotos}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => void handleFileUpload(e)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setGallery((prev) =>
                        prev.some((g) => g.url === preset.url)
                          ? prev
                          : [
                              ...prev,
                              { id: `pre-${Date.now()}`, url: preset.url, caption: preset.label },
                            ],
                      );
                      if (!coverImage) setCoverImage(preset.url);
                    }}
                    className="cursor-pointer rounded-full border border-border bg-card px-2.5 py-1 text-[11px] hover:border-champagne"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                <Input
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  placeholder={dict.builder.pasteImageUrl}
                />
                <Input
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  placeholder={dict.builder.captionPlaceholder}
                />
                <Button type="button" variant="outline" onClick={addPhotoByUrl}>
                  {dict.builder.addPhoto}
                </Button>
              </div>

              {gallery.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {gallery.map((g) => (
                    <div
                      key={g.id}
                      className={`overflow-hidden rounded-lg border p-1.5 ${
                        coverImage === g.url
                          ? "border-champagne ring-1 ring-champagne"
                          : "border-border"
                      }`}
                    >
                      <img
                        src={g.url}
                        alt={g.caption}
                        className="aspect-[4/3] w-full rounded object-cover"
                      />
                      <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setCoverImage(g.url)}
                          className="cursor-pointer truncate font-medium text-champagne-ink hover:underline"
                        >
                          {coverImage === g.url
                            ? dict.builder.coverLabel
                            : dict.builder.setCoverLabel}
                        </button>
                        <button
                          type="button"
                          aria-label={g.caption}
                          onClick={() =>
                            setGallery((prev) => prev.filter((item) => item.id !== g.id))
                          }
                          className="cursor-pointer text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Video Walkthroughs Manager */}
            <div className="space-y-3 rounded-xl border border-border p-4">
              <Label className="flex items-center gap-1.5">
                <Film className="size-4 text-champagne-ink" />
                {tf(dict.builder.walkthroughVideosLabel, { count: videos.length })}
              </Label>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_auto]">
                <Input
                  value={newVideoUrl}
                  onChange={(e) => setNewVideoUrl(e.target.value)}
                  placeholder={dict.builder.videoUrlPlaceholder}
                />
                <Input
                  value={newVideoTitle}
                  onChange={(e) => setNewVideoTitle(e.target.value)}
                  placeholder={dict.builder.videoTitlePlaceholder}
                />
                <Button type="button" variant="outline" onClick={addVideo}>
                  {dict.builder.addVideo}
                </Button>
              </div>
              {videos.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-secondary/35 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{v.title}</p>
                    <p className="truncate text-muted-foreground">{v.url}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVideos((prev) => prev.filter((item) => item.id !== v.id))}
                    className="ml-2 cursor-pointer text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Highlights & Specifications */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prop-highlights">{dict.builder.highlightsLabel}</Label>
                <Textarea
                  id="prop-highlights"
                  rows={4}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{dict.builder.specificationsLabel}</Label>
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => [...prev, { label: "", value: "" }])}
                    className="cursor-pointer text-xs font-medium text-champagne-ink hover:underline"
                  >
                    {dict.builder.addSpec}
                  </button>
                </div>
                <div className="space-y-2">
                  {specs.map((s, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                      <Input
                        value={s.label}
                        placeholder={dict.builder.specLabelPlaceholder}
                        onChange={(e) =>
                          setSpecs((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, label: e.target.value } : row,
                            ),
                          )
                        }
                      />
                      <Input
                        value={s.value}
                        placeholder={dict.builder.specValuePlaceholder}
                        onChange={(e) =>
                          setSpecs((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, value: e.target.value } : row,
                            ),
                          )
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={saving}>
              {saving
                ? dict.builder.savingProperty
                : editingId
                  ? dict.builder.savePropertyChanges
                  : published
                    ? dict.builder.publishPropertyBtn
                    : dict.builder.saveDraftPropertyBtn}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
