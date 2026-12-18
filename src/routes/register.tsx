import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AUTH_SUBMIT_CLASS, AuthError, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { registerBuilderFn } from "@/lib/cloud.functions";
import { validateBuilderSignup } from "@/lib/clients";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create account — BuildBid" },
      { name: "description", content: "Create a Builder workspace account on BuildBid." },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const { signIn } = useStore();
  const { dict, tf, translateError } = useI18n();
  const registerBuilder = useServerFn(registerBuilderFn);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const valid = validateBuilderSignup(
      String(f.get("name") ?? ""),
      String(f.get("email") ?? ""),
      String(f.get("password") ?? ""),
      String(f.get("confirm") ?? ""),
    );
    if (!valid.ok) {
      setErr(translateError(valid.error));
      return;
    }
    setErr("");
    setBusy(true);
    try {
      const created = await registerBuilder({
        data: { name: valid.name, email: valid.email, password: valid.password },
      });
      form.reset();
      await signIn(created.email, valid.password);
      toast.success(dict.auth.builderCreatedToast, {
        description: tf(dict.auth.builderCreatedDesc, { name: created.name }),
      });
      void navigate({ to: "/builder/dashboard" });
    } catch (error) {
      setErr(translateError(error, dict.errors["Could not create builder account."]));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={dict.auth.createAccountTitle}
      subtitle={dict.auth.createAccountSubtitle}
      footer={
        <div className="space-y-1.5">
          <p>
            {dict.auth.alreadyHaveAccount}{" "}
            <Link
              to="/login"
              className="font-medium text-champagne-ink transition-colors duration-200 hover:underline"
            >
              {dict.common.signIn}
            </Link>
          </p>
          <p>
            {dict.auth.invitedAsClient}{" "}
            <Link
              to="/activate"
              className="font-medium text-foreground/85 transition-colors duration-200 hover:text-champagne-ink hover:underline"
            >
              {dict.nav.activateClientId}
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthField
          id="name"
          name="name"
          label={dict.auth.builderCompanyName}
          required
          placeholder="Apex Custom Homes"
        />
        <AuthField
          id="email"
          name="email"
          label={dict.auth.workEmail}
          type="email"
          autoComplete="email"
          required
          placeholder="founder@apexhomes.com"
        />
        <AuthField
          id="password"
          name="password"
          label={dict.auth.password}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder={dict.auth.min8Chars}
        />
        <AuthField
          id="confirm"
          name="confirm"
          label={dict.auth.confirmPassword}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="••••••••"
        />
        <AuthError msg={err} />
        <Button type="submit" className={AUTH_SUBMIT_CLASS} disabled={busy}>
          {busy ? dict.auth.creatingAccount : dict.auth.createAccountBtn}
        </Button>
      </form>
    </AuthShell>
  );
}
