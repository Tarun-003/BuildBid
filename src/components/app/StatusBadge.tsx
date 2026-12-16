import type { ReactNode } from "react";

const tones = {
  success: "bg-success/12 text-success border-success/35",
  warning: "bg-gold/15 text-warning-foreground border-gold/40 dark:text-gold",
  muted: "bg-secondary/80 text-muted-foreground border-border",
};

export function StatusBadge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-md transition-colors duration-200 ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
