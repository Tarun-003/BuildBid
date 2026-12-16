import { useState } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Expand,
  Film,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import {
  parseVideoSource,
  type PropertyGalleryItem,
  type PropertyVideoItem,
} from "@/lib/marketplace";

export function PropertyMediaGallery({
  title,
  coverImage,
  gallery,
  videos,
}: {
  title: string;
  coverImage: string;
  gallery: PropertyGalleryItem[];
  videos: PropertyVideoItem[];
}) {
  const { dict, tf } = useI18n();
  const images = gallery.length > 0 ? gallery : [{ id: "cover", url: coverImage, caption: title }];
  const [activeIdx, setActiveIdx] = useState(0);
  const [mediaTab, setMediaTab] = useState<"photos" | "videos">("photos");
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeIdx = Math.min(activeIdx, images.length - 1);
  const current = images[safeIdx];

  const prev = () => setActiveIdx((i) => (i - 1 + images.length) % images.length);
  const next = () => setActiveIdx((i) => (i + 1) % images.length);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setMediaTab("photos")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              mediaTab === "photos"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ImageIcon className="size-3.5" />
            {tf(dict.marketplace.photosTab, { count: images.length })}
          </button>
          <button
            type="button"
            onClick={() => setMediaTab("videos")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              mediaTab === "videos"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Film className="size-3.5" />
            {tf(dict.marketplace.videosTab, { count: videos.length })}
          </button>
        </div>

        {mediaTab === "photos" && (
          <Button type="button" size="sm" variant="outline" onClick={() => setLightboxOpen(true)}>
            <Expand className="size-3.5" />
            {dict.marketplace.fullGallery}
          </Button>
        )}
      </div>

      {mediaTab === "photos" ? (
        <div className="space-y-3">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-border bg-secondary/40">
            {current?.url ? (
              <img
                src={current.url}
                alt={current.caption || title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Building2 className="size-14 text-muted-foreground/40" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            {current?.caption && (
              <p className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-xs text-white backdrop-blur-md">
                {current.caption}
              </p>
            )}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={dict.marketplace.previous}
                  onClick={prev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-white/25 bg-black/55 p-2 text-white backdrop-blur-md hover:bg-black/80"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={dict.marketplace.next}
                  onClick={next}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-white/25 bg-black/55 p-2 text-white backdrop-blur-md hover:bg-black/80"
                >
                  <ChevronRight className="size-4" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {images.map((img, i) => (
                <button
                  key={img.id + i}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className={`relative aspect-[4/3] cursor-pointer overflow-hidden rounded-xl border transition-all ${
                    i === safeIdx
                      ? "border-primary ring-2 ring-primary/35"
                      : "border-border opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.caption || `${title} ${i + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : videos.length === 0 ? (
        <div className="flex aspect-[16/9] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/70 p-6 text-center">
          <Film className="size-9 text-muted-foreground/50" />
          <p className="mt-2 text-sm font-medium text-foreground">
            {dict.marketplace.noVideoTitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{dict.marketplace.noVideoDesc}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {videos.map((v) => {
            const parsed = parseVideoSource(v.url);
            return (
              <div key={v.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="aspect-[16/9] w-full bg-black">
                  {parsed.kind === "direct" ? (
                    <video
                      src={parsed.src}
                      controls
                      preload="metadata"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <iframe
                      src={parsed.embedUrl}
                      title={v.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  )}
                </div>
                <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                  <span className="font-medium text-foreground">{v.title}</span>
                  <span className="text-muted-foreground">
                    {dict.marketplace.propertyWalkthrough}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {tf(dict.marketplace.photoCounter, {
                title,
                current: safeIdx + 1,
                total: images.length,
              })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border bg-black">
              {current?.url && (
                <img
                  src={current.url}
                  alt={current.caption || title}
                  className="h-full w-full object-contain"
                />
              )}
            </div>
            {current?.caption && (
              <p className="text-center text-sm text-muted-foreground">{current.caption}</p>
            )}
            {images.length > 1 && (
              <div className="flex items-center justify-between">
                <Button type="button" variant="outline" size="sm" onClick={prev}>
                  <ChevronLeft className="size-4" />
                  {dict.marketplace.previous}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={next}>
                  {dict.marketplace.next}
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
