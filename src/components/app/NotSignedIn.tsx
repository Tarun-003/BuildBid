import { Link } from "@tanstack/react-router";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function PortalLoading({ role }: { role: "Builder" | "Client" | "User" | string }) {
  const { dict } = useI18n();
  const roleLabel =
    role === "Builder"
      ? dict.common.roleBuilder
      : role === "Client"
        ? dict.common.roleClient
        : role === "User"
          ? dict.common.roleUser
          : role;

  return (
    <div
      className="flex min-h-[60vh] items-center justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="glass-panel flex max-w-sm items-center gap-3 rounded-2xl px-6 py-4 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-champagne-ink" aria-hidden="true" />
        <span>Loading {roleLabel} workspace…</span>
      </div>
    </div>
  );
}

export function NotSignedIn({ role }: { role: "Builder" | "Client" | "User" | string }) {
  const { dict, tf } = useI18n();
  const roleLabel =
    role === "Builder"
      ? dict.common.roleBuilder
      : role === "Client"
        ? dict.common.roleClient
        : role === "User"
          ? dict.common.roleUser
          : role;

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="glass-panel bb-fade-up max-w-md rounded-3xl p-8 text-center">
        <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary/70 text-champagne-ink">
          <Lock className="size-5" />
        </span>
        <h1 className="text-xl font-semibold text-foreground">
          {tf(dict.common.accessOnlyTitle, { role: roleLabel })}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{dict.common.accessOnlyDesc}</p>
        <Button asChild className="mt-5">
          <Link to="/login">{dict.common.goToSignIn}</Link>
        </Button>
      </div>
    </div>
  );
}
