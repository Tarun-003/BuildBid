import { Link, useNavigate } from "@tanstack/react-router";
import { FlaskConical, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SAMPLE_DEMO_PERSONAS, type DemoPersona, type DemoPersonaId } from "@/lib/demo";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

type DemoBoxMode = "builder" | "client" | "user";

/**
 * Compact one-click sample demo launcher rendered inside sign-in forms.
 */
export function SampleDemoBox({ mode }: { mode: DemoBoxMode }) {
  const { signIn } = useStore();
  const { dict, translateError } = useI18n();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<DemoPersonaId | null>(null);

  const personas: Array<{ persona: DemoPersona; label: string }> =
    mode === "builder"
      ? [{ persona: SAMPLE_DEMO_PERSONAS.builder, label: dict.demo.signInAsBuilder }]
      : mode === "user"
        ? [{ persona: SAMPLE_DEMO_PERSONAS.user, label: dict.demo.signInAsUser }]
        : [
            { persona: SAMPLE_DEMO_PERSONAS["client-build"], label: dict.demo.signInAsBuildClient },
            {
              persona: SAMPLE_DEMO_PERSONAS["client-bidder"],
              label: dict.demo.signInAsBidderClient,
            },
          ];

  const handleLaunch = async (persona: DemoPersona) => {
    setBusyId(persona.id);
    try {
      const options =
        persona.role === "user"
          ? { expectedRole: "user" as const }
          : { disallowRole: "user" as const };
      await signIn(persona.email, persona.password, options);
      void navigate({ to: persona.redirectTo });
    } catch (error) {
      toast.error(translateError(error, dict.errors["Could not sign in."]));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-champagne/30 bg-champagne/8 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-champagne-ink">
          <FlaskConical className="size-3.5 shrink-0" />
          {mode === "client" ? dict.demo.sampleDemoClientTitle : dict.demo.sampleDemoTitle}
        </span>
        <Link
          to="/demo"
          className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-champagne-ink hover:underline"
        >
          {dict.demo.exploreAllDemos}
        </Link>
      </div>

      <div className={`mt-2.5 grid gap-2 ${personas.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {personas.map(({ persona, label }) => {
          const isBusy = busyId === persona.id;
          return (
            <Button
              key={persona.id}
              type="button"
              variant="outline"
              size="sm"
              disabled={busyId !== null}
              onClick={() => void handleLaunch(persona)}
              className="h-auto flex-col items-start gap-0.5 rounded-lg border-border/80 bg-card/80 px-3 py-2 text-left hover:border-champagne/60 hover:bg-card"
            >
              <span className="flex w-full items-center justify-between gap-1.5 text-xs font-semibold text-foreground">
                <span className="truncate">{label}</span>
                {isBusy && <Loader2 className="size-3 shrink-0 animate-spin text-champagne-ink" />}
              </span>
              <span className="w-full truncate font-mono text-[10px] font-normal text-muted-foreground">
                {persona.email} · {persona.password}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
