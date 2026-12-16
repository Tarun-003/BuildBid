import { Construction } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function ComingSoon({ title }: { title: string }) {
  const { dict } = useI18n();
  return (
    <div className="bb-fade-up flex min-h-[50vh] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl border border-champagne/40 bg-charcoal text-champagne">
        <Construction className="size-6" />
      </span>
      <h1 className="text-xl font-semibold text-foreground">{title}</h1>
      <p className="text-sm text-muted-foreground">{dict.common.comingSoonDesc}</p>
    </div>
  );
}
