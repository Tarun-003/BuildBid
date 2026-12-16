import type { ComponentProps, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { Logo } from "@/components/app/Logo";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function AuthShell({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { dict } = useI18n();
  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSelector />
        <ThemeToggle />
      </div>
      <div className="w-full max-w-[420px]">
        {/* Brand section fades in */}
        <div className="bb-login-brand mb-6 flex flex-col items-center text-center">
          <Link
            to="/"
            aria-label="BuildBid home"
            className="rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Logo className="text-xl" />
          </Link>
          <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-champagne/12 px-3 py-0.5 text-[11px] font-medium tracking-wide text-champagne-ink uppercase">
            {dict.common.brandTagline}
          </p>
        </div>

        {/* Form card fades in with slight upward movement */}
        <div className="bb-login-form glass-panel relative rounded-2xl p-6 sm:p-7">
          <div className="text-center">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <div className="mt-6">{children}</div>
        </div>

        {footer && (
          <div className="bb-stagger-4 mt-5 text-center text-xs text-muted-foreground">
            {footer}
          </div>
        )}
      </div>
    </main>
  );
}

export function AuthField({
  id,
  label,
  labelRight,
  className,
  type,
  ...props
}: {
  id: string;
  label: string;
  labelRight?: ReactNode;
} & ComponentProps<typeof Input>) {
  return (
    <div className="group space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label
          htmlFor={id}
          className="text-xs font-medium text-foreground/80 transition-colors duration-200 group-focus-within:text-champagne-ink"
        >
          {label}
        </Label>
        {labelRight}
      </div>
      {type === "password" ? (
        <PasswordInput id={id} className={cn("h-10 rounded-lg text-sm", className)} {...props} />
      ) : (
        <Input
          id={id}
          type={type}
          className={cn("h-10 rounded-lg text-sm", className)}
          {...props}
        />
      )}
    </div>
  );
}

export function AuthError({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <p
      role="alert"
      className="bb-error-enter rounded-lg border border-destructive/40 bg-destructive/12 px-3 py-2 text-xs font-medium text-destructive"
    >
      {msg}
    </p>
  );
}

export const AUTH_SUBMIT_CLASS = "h-10 w-full rounded-lg";
