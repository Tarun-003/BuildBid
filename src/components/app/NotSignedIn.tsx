import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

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
