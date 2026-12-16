import { Check, ChevronDown, Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANGUAGES, useI18n } from "@/lib/i18n";

export function LanguageSelector({
  className = "",
  compact = false,
  align = "end",
  side = "bottom",
}: {
  className?: string;
  compact?: boolean;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
}) {
  const { language, setLanguage, dict } = useI18n();
  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0]!;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${dict.common.selectLanguage}: ${current.nativeName}`}
          title={dict.common.selectLanguage}
          data-testid="language-selector"
          className={`bb-btn inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground/85 shadow-xs hover:border-primary/40 hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
            compact ? "w-8 px-0" : "px-2.5"
          } ${className}`}
        >
          <Globe className="size-3.5 shrink-0 text-champagne-ink" />
          {!compact && (
            <>
              <span className="leading-none">{current.nativeName}</span>
              <ChevronDown className="size-3 shrink-0 opacity-70" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-40">
        {LANGUAGES.map((lang) => {
          const active = lang.code === language;
          return (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              data-testid={`language-option-${lang.code}`}
              aria-current={active ? "true" : undefined}
              className={`flex cursor-pointer items-center justify-between gap-2 ${
                active ? "bg-champagne/15 font-semibold text-foreground" : ""
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="inline-flex w-5 justify-center font-mono text-[10px] font-semibold text-champagne-ink">
                  {lang.shortLabel}
                </span>
                <span>{lang.nativeName}</span>
              </span>
              {active && <Check className="size-3.5 text-champagne-ink" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
