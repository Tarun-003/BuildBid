import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AUTH_SUBMIT_CLASS, AuthError, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { registerUserFn } from "@/lib/cloud.functions";
import { useI18n } from "@/lib/i18n";
import { validateUserSignup } from "@/lib/marketplace";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/user/register")({
  head: () => ({
    meta: [
      { title: "Create User Account — BuildBid" },
      {
        name: "description",
        content:
          "Register for a BuildBid User account to save properties, contact builders, and apply for auction eligibility.",
      },
    ],
  }),
  component: UserRegisterPage,
});

function UserRegisterPage() {
  const navigate = useNavigate();
  const { signIn } = useStore();
  const { dict, tf, translateError } = useI18n();
  const registerUser = useServerFn(registerUserFn);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const valid = validateUserSignup(
      String(f.get("name") ?? ""),
      String(f.get("email") ?? ""),
      String(f.get("phone") ?? ""),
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
      const created = await registerUser({
        data: {
          name: valid.name,
          email: valid.email,
          phone: valid.phone,
          password: valid.password,
        },
      });
      form.reset();
      await signIn(created.email, valid.password, { expectedRole: "user" });
      toast.success(dict.auth.userCreatedToast, {
        description: tf(dict.auth.userCreatedDesc, { name: created.name }),
      });
      void navigate({ to: "/user/dashboard" });
    } catch (error) {
      setErr(translateError(error, dict.errors["Could not create user account."]));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={dict.auth.userRegTitle}
      subtitle={dict.auth.userRegSubtitle}
      footer={
        <div className="space-y-1.5">
          <p>
            {dict.auth.alreadyUserAccount}{" "}
            <Link
              to="/user/login"
              className="font-medium text-champagne-ink transition-colors duration-200 hover:underline"
            >
              {dict.auth.signInHere}
            </Link>
          </p>
          <p>
            {dict.auth.wantToBrowseFirst}{" "}
            <Link
              to="/properties"
              className="font-medium text-foreground/85 transition-colors duration-200 hover:text-champagne-ink hover:underline"
            >
              {dict.auth.browseWithoutAccount}
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthField
          id="user-reg-name"
          name="name"
          label={dict.auth.fullName}
          required
          placeholder="Aarav Sharma"
        />
        <AuthField
          id="user-reg-email"
          name="email"
          label={dict.auth.emailAddress}
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
        <AuthField
          id="user-reg-phone"
          name="phone"
          label={dict.auth.phoneNumber}
          type="tel"
          autoComplete="tel"
          required
          placeholder="+91 98112 44908"
        />
        <AuthField
          id="user-reg-password"
          name="password"
          label={dict.auth.password}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder={dict.auth.min8Chars}
        />
        <AuthField
          id="user-reg-confirm"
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
          {busy ? dict.auth.creatingAccount : dict.auth.userRegTitle}
        </Button>
      </form>
    </AuthShell>
  );
}
