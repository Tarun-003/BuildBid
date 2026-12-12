import { BadgeCheck, Droplets, FileCheck2, Layers } from "lucide-react";
import { formatDate, type Project } from "@/lib/construction";
import type { BuildSpecs } from "@/lib/auction";

export function PassportView({ specs, project }: { specs: BuildSpecs; project: Project | undefined }) {
  const photos = project?.logs.flatMap((l) => l.photos.map((src) => ({ src, date: l.date, notes: l.notes }))) ?? [];
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
        <BadgeCheck className="size-5 shrink-0 text-success" />
        <span>Verified Construction Passport {project?.passportId && <span className="font-mono">· {project.passportId}</span>} — read-only build record from the builder's site logs.</span>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        {[["Concrete grade", specs.concrete], ["Reinforcement steel", specs.steel], ["Cement", specs.cement]].map(([k, v]) => (
          <div key={k} className="rounded-xl border bg-card p-4"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Layers className="size-3.5" />{k}</p><p className="mt-1 font-medium">{v}</p></div>
        ))}
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 font-semibold">Brand specifications</h3>
          <dl className="space-y-2 text-sm">{specs.brands.map((b) => <div key={b.item} className="flex justify-between gap-3"><dt className="text-muted-foreground">{b.item}</dt><dd className="text-right font-medium">{b.brand}</dd></div>)}</dl>
        </section>
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-1.5 font-semibold"><Droplets className="size-4" />Waterproofing checks</h3>
          <ul className="space-y-2 text-sm">{specs.waterproofing.map((w) => <li key={w.check} className="flex justify-between gap-3"><span>{w.check}<span className="block text-xs text-muted-foreground">{formatDate(w.date)}</span></span><span className="text-right font-medium text-success">{w.result}</span></li>)}</ul>
        </section>
      </div>
      {project && (
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 font-semibold">Stage-wise build history</h3>
          <ol className="grid gap-2 text-sm sm:grid-cols-2">{project.phases.map((ph) => <li key={ph.name} className="flex justify-between gap-2"><span className="flex items-center gap-1.5"><BadgeCheck className="size-3.5 text-success" />{ph.name}</span><span className="text-muted-foreground">{ph.actualEnd ? formatDate(ph.actualEnd) : "—"}</span></li>)}</ol>
        </section>
      )}
      {photos.length > 0 && (
        <section>
          <h3 className="mb-3 font-semibold">Stage photos</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {photos.map((ph) => (
              <figure key={ph.src + ph.date} className="overflow-hidden rounded-lg border bg-card">
                <img src={ph.src} alt={`Build stage ${formatDate(ph.date)}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                <figcaption className="p-2 text-xs text-muted-foreground">{formatDate(ph.date)} · {ph.notes}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <section className="rounded-xl border bg-card p-4">
        <h3 className="mb-3 flex items-center gap-1.5 font-semibold"><FileCheck2 className="size-4" />RERA & Occupancy documents</h3>
        <p className="mb-3 text-xs text-muted-foreground">Demo document references only. Real documents and certification must be supplied before a live sale.</p>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">{specs.documents.map((d) => <li key={d.name} className="rounded-md border p-3"><p className="font-medium">{d.name}</p><p className="font-mono text-xs text-muted-foreground">{d.ref}</p></li>)}</ul>
      </section>
    </div>
  );
}
