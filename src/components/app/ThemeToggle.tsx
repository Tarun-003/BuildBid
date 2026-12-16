import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, mounted, toggleTheme } = useTheme();
  const { dict } = useI18n();
  const isDark = mounted && theme === "dark";
  const label = mounted
    ? isDark
      ? dict.common.switchToLight
      : dict.common.switchToDark
    : dict.common.toggleTheme;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={label}
          className={`bb-btn relative inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-foreground/80 shadow-xs hover:border-primary/40 hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${className}`}
        >
          <Sun className="size-4 text-champagne-ink transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] rotate-0 scale-100 opacity-100 dark:rotate-90 dark:scale-0 dark:opacity-0" />
          <Moon className="absolute size-4 text-champagne-ink transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] -rotate-90 scale-0 opacity-0 dark:rotate-0 dark:scale-100 dark:opacity-100" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
