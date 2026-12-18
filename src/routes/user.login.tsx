import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { AUTH_SUBMIT_CLASS, AuthError, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { SampleDemoBox } from "@/components/auth/SampleDemoBox";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/user/login")({
  head: () => ({
    meta: [
      { title: "User Sign In — BuildBid" },
      {
        name: "description",
        content:
          "Sign in to your BuildBid User Portal to save favourites, contact builders, and bid in verified auctions.",
      },
    ],
  }),
  component: UserLoginPage,
});

function UserLoginPage() {
  const navigate = useNavigate();
  const { signIn } = useStore();
  const { dict, translateError } = useI18n();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "")
      .trim()
      .toLowerCase();
    const password = String(f.get("password") ?? "");
    setErr("");
    setBusy(true);
    try {
      await signIn(email, password, { expectedRole: "user" });
      void navigate({ to: "/user/dashboard" });
    } catch (error) {
      setErr(translateError(error, dict.errors["Could not sign in."]));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={dict.auth.userLoginTitle}
      subtitle={dict.auth.userLoginSubtitle}
      footer={
        <div className="space-y-1.5">
          <p>
            {dict.auth.newToBuildBid}{" "}
            <Link
              to="/user/register"
              className="font-medium text-champagne-ink transition-colors duration-200 hover:underline"
            >
              {dict.auth.createAUserAccount}
            </Link>
          </p>
          <p>
            {dict.auth.justBrowsing}{" "}
            <Link
              to="/properties"
              className="font-medium text-foreground/85 transition-colors duration-200 hover:text-champagne-ink hover:underline"
            >
              {dict.auth.exploreWithoutSignIn}
            </Link>
          </p>
        </div>
      }
    >
      <div className="mb-4 flex items-center justify-center gap-2 rounded-xl border border-champagne/30 bg-champagne/10 px-3 py-2 text-xs text-champagne-ink">
        <UserRound className="size-3.5" />
        {dict.auth.userPortalBadge}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="user-email"
          name="email"
          label={dict.auth.email}
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
        <AuthField
          id="user-password"
          name="password"
          label={dict.auth.password}
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
        />
        <AuthError msg={err} />
        <Button type="submit" className={AUTH_SUBMIT_CLASS} disabled={busy}>
          {busy ? dict.auth.signingIn : dict.auth.signInToUserPortal}
        </Button>
      </form>

      <SampleDemoBox mode="user" />
    </AuthShell>
  );
}
