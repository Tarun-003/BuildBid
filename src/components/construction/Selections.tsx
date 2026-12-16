import { Check } from "lucide-react";
import {
  FINISH_CATALOG,
  formatINR,
  selectionsCost,
  totalBudget,
  approvedCOCost,
  type Project,
} from "@/lib/construction";
import { useI18n } from "@/lib/i18n";

export function Selections({
  p,
  mode,
  update,
}: {
  p: Project;
  mode: "builder" | "client";
  update: (fn: (p: Project) => Project) => void;
}) {
  const { dict, translateEnum, translateFinishOption } = useI18n();
  const editable = mode === "client";
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-6">
        {FINISH_CATALOG.map((cat) => (
          <section key={cat.id}>
            <h3 className="mb-3 font-semibold">{translateEnum("finishCategories", cat.id)}</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {cat.options.map((o) => {
                const on = p.selections[cat.id] === o.id;
                const tr = translateFinishOption(o.id, o.name, o.detail);
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={!editable}
                    aria-pressed={on}
                    onClick={() =>
                      update((x) => ({
                        ...x,
                        selections: { ...x.selections, [cat.id]: o.id },
                      }))
                    }
                    className={`relative rounded-xl border bg-card p-3 text-left transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:border-primary/50 enabled:hover:shadow-md enabled:active:translate-y-0 disabled:cursor-default ${on ? "border-primary shadow-sm ring-2 ring-primary/25" : "border-border"}`}
                  >
                    <div className="mb-3 h-14 rounded-md border" style={{ background: o.swatch }} />
                    <p className="text-sm font-medium">{tr.name}</p>
                    <p className="text-xs text-muted-foreground">{tr.detail}</p>
                    <p className="mt-2 text-sm font-semibold">
                      {o.price ? `+${formatINR(o.price)}` : dict.construction.included}
                    </p>
                    {on && (
                      <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-foreground">
                        <Check className="size-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <aside className="h-fit space-y-3 rounded-xl border bg-card p-5 lg:sticky lg:top-4">
        <h3 className="font-semibold">{dict.construction.liveBudget}</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{dict.construction.baseContract}</dt>
            <dd>{formatINR(p.baseBudget)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{dict.construction.finishUpgrades}</dt>
            <dd>+{formatINR(selectionsCost(p))}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{dict.construction.approvedChanges}</dt>
            <dd>+{formatINR(approvedCOCost(p))}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>{dict.construction.total}</dt>
            <dd data-testid="budget-total">{formatINR(totalBudget(p))}</dd>
          </div>
        </dl>
        {!editable && (
          <p className="text-xs text-muted-foreground">
            {dict.construction.selectionsByClientNote}
          </p>
        )}
      </aside>
    </div>
  );
}
