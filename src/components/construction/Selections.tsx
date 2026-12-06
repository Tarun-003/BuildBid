import { Check } from "lucide-react";
import { FINISH_CATALOG, formatINR, selectionsCost, totalBudget, approvedCOCost, type Project } from "@/lib/construction";

export function Selections({ p, mode, update }: { p: Project; mode: "builder" | "client"; update: (fn: (p: Project) => Project) => void }) {
  const editable = mode === "client";
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-6">
        {FINISH_CATALOG.map((cat) => (
          <section key={cat.id}>
            <h3 className="mb-3 font-semibold">{cat.name}</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {cat.options.map((o) => {
                const on = p.selections[cat.id] === o.id;
                return (
                  <button key={o.id} type="button" disabled={!editable} aria-pressed={on}
                    onClick={() => update((x) => ({ ...x, selections: { ...x.selections, [cat.id]: o.id } }))}
                    className={`relative rounded-xl border bg-card p-3 text-left transition-all enabled:hover:border-primary/50 disabled:cursor-default ${on ? "border-primary ring-2 ring-primary/20" : ""}`}>
                    <div className="mb-3 h-14 rounded-md border" style={{ background: o.swatch }} />
                    <p className="text-sm font-medium">{o.name}</p>
                    <p className="text-xs text-muted-foreground">{o.detail}</p>
                    <p className="mt-2 text-sm font-semibold">{o.price ? `+${formatINR(o.price)}` : "Included"}</p>
                    {on && <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-foreground"><Check className="size-3" /></span>}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <aside className="h-fit space-y-3 rounded-xl border bg-card p-5 lg:sticky lg:top-4">
        <h3 className="font-semibold">Live budget</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Base contract</dt><dd>{formatINR(p.baseBudget)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Finish upgrades</dt><dd>+{formatINR(selectionsCost(p))}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Approved changes</dt><dd>+{formatINR(approvedCOCost(p))}</dd></div>
          <div className="flex justify-between border-t pt-2 text-base font-semibold"><dt>Total</dt><dd data-testid="budget-total">{formatINR(totalBudget(p))}</dd></div>
        </dl>
        {!editable && <p className="text-xs text-muted-foreground">Selections are made by the client.</p>}
      </aside>
    </div>
  );
}
