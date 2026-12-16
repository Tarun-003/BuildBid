import { BadgeCheck, Droplets, FileCheck2, Layers } from "lucide-react";
import type { Project } from "@/lib/construction";
import type { BuildSpecs } from "@/lib/auction";
import { useI18n } from "@/lib/i18n";

export function PassportView({
  specs,
  project,
}: {
  specs: BuildSpecs;
  project: Project | undefined;
}) {
  const { dict, tf, translateEnum, formatDate } = useI18n();
  const photos =
    project?.logs.flatMap((l) =>
      l.photoItems && l.photoItems.length > 0
        ? l.photoItems.map((item) => ({
            src: item.src,
            date: item.uploadedAt || l.date,
            notes: item.description || l.notes,
            area: item.area,
            stage: item.stage,
          }))
        : l.photos.map((src) => ({
            src,
            date: l.date,
            notes: l.notes,
            area: null as string | null,
            stage: null as string | null,
          })),
    ) ?? [];
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
        <BadgeCheck className="size-5 shrink-0 text-success" />
        <span>
          {tf(dict.auction.specs.verifiedRecordBanner, {
            id: project?.passportId ? `· ${project.passportId}` : "",
          })}
        </span>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        {[
          [dict.auction.specs.concreteGrade, specs.concrete],
          [dict.auction.specs.reinforcementSteel, specs.steel],
          [dict.auction.specs.cement, specs.cement],
        ].map(([k, v]) => (
          <div key={k} className="bb-card-interactive rounded-xl border border-border bg-card p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Layers className="size-3.5 text-champagne-ink" />
              {k}
            </p>
            <p className="mt-1 font-medium">{v}</p>
          </div>
        ))}
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="bb-card-interactive rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 font-semibold">{dict.auction.specs.brandSpecs}</h3>
          <dl className="space-y-2 text-sm">
            {specs.brands.map((b) => (
              <div key={b.item} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{translateEnum("specBrandItems", b.item)}</dt>
                <dd className="text-right font-medium">{b.brand}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="bb-card-interactive rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-1.5 font-semibold">
            <Droplets className="size-4 text-champagne-ink" />
            {dict.auction.specs.waterproofingChecks}
          </h3>
          <ul className="space-y-2 text-sm">
            {specs.waterproofing.map((w) => (
              <li key={w.check} className="flex justify-between gap-3">
                <span>
                  {translateEnum("waterproofingChecks", w.check)}
                  <span className="block text-xs text-muted-foreground">{formatDate(w.date)}</span>
                </span>
                <span className="text-right font-medium text-success">
                  {translateEnum("waterproofingResults", w.result)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {project && (
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 font-semibold">{dict.auction.specs.stageHistory}</h3>
          <ol className="grid gap-2 text-sm sm:grid-cols-2">
            {project.phases.map((ph) => (
              <li key={ph.name} className="flex justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="size-3.5 text-success" />
                  {translateEnum("phaseNames", ph.name)}
                </span>
                <span className="text-muted-foreground">
                  {ph.actualEnd ? formatDate(ph.actualEnd) : "—"}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {photos.length > 0 && (
        <section>
          <h3 className="mb-3 font-semibold">{dict.auction.specs.stagePhotos}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {photos.map((ph) => (
              <figure key={ph.src + ph.date} className="overflow-hidden rounded-lg border bg-card">
                <img
                  src={ph.src}
                  alt={ph.notes || formatDate(ph.date)}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className="space-y-1 p-2 text-xs text-muted-foreground">
                  {(ph.area || ph.stage) && (
                    <p className="font-medium text-foreground">
                      {[
                        ph.area ? translateEnum("rooms", ph.area) : null,
                        ph.stage ? translateEnum("phaseNames", ph.stage) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <p>
                    {formatDate(ph.date)} · {ph.notes}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <section className="rounded-xl border bg-card p-4">
        <h3 className="mb-3 flex items-center gap-1.5 font-semibold">
          <FileCheck2 className="size-4" />
          {dict.auction.specs.reraOccupancyDocs}
        </h3>
        <p className="mb-3 text-xs text-muted-foreground">{dict.auction.specs.demoDocsNote}</p>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {specs.documents.map((d) => (
            <li key={d.name} className="rounded-md border p-3">
              <p className="font-medium">{translateEnum("documentNames", d.name)}</p>
              <p className="font-mono text-xs text-muted-foreground">{d.ref}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
