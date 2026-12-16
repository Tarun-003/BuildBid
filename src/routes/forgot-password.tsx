import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AUTH_SUBMIT_CLASS, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password — BuildBid" },
      { name: "description", content: "Password recovery guidance for BuildBid workspaces." },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { dict, tf } = useI18n();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSubmittedEmail(
      String(f.get("email") ?? "")
        .trim()
        .toLowerCase(),
    );
  };

  return (
    <AuthShell
      title={dict.auth.resetPasswordTitle}
      subtitle={dict.auth.resetPasswordSubtitle}
      footer={
        <p>
          {dict.auth.rememberPassword}{" "}
          <Link
            to="/login"
            className="font-medium text-champagne-ink transition-colors duration-200 hover:underline"
          >
            {dict.auth.backToSignIn}
          </Link>
        </p>
      }
    >
      {submittedEmail ? (
        <div className="bb-fade-up space-y-4 rounded-xl border border-border bg-secondary/60 p-4 text-sm text-foreground/85">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-champagne-ink" />
            <div className="space-y-1">
              <p className="font-medium text-foreground">
                {tf(dict.auth.recoveryGuidanceTitle, { email: submittedEmail })}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {dict.auth.recoveryGuidanceBody}
              </p>
            </div>
          </div>
          <Button asChild className={AUTH_SUBMIT_CLASS}>
            <Link to="/login">{dict.auth.returnToSignIn}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthField
            id="reset-email"
            name="email"
            label={dict.auth.email}
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.com"
          />
          <Button type="submit" className={AUTH_SUBMIT_CLASS}>
            {dict.auth.continueBtn}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
