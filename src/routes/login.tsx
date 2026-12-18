import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Building2, UserRound } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AUTH_SUBMIT_CLASS, AuthError, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { SampleDemoBox } from "@/components/auth/SampleDemoBox";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — BuildBid" },
      { name: "description", content: "Sign in to your BuildBid Builder or Client workspace." },
      { property: "og:title", content: "Sign in — BuildBid" },
      { property: "og:description", content: "Sign in to continue to your workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignInPage,
});

function SignInPage() {
  const navigate = useNavigate();
  const { signIn } = useStore();
  const { dict, translateError } = useI18n();
  const [role, setRole] = useState<"builder" | "client">("builder");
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
      const res = await signIn(email, password, { disallowRole: "user" });
      void navigate({
        to: res.role === "builder" ? "/builder/dashboard" : "/client/dashboard",
      });
    } catch (error) {
      setErr(translateError(error, dict.errors["Could not sign in."]));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={dict.auth.welcomeBack}
      subtitle={dict.auth.signInSubtitle}
      footer={
        <div className="space-y-1.5">
          <p>
            {dict.auth.lookingForUserPortal}{" "}
            <Link
              to="/user/login"
              className="font-medium text-champagne-ink transition-colors duration-200 hover:underline"
            >
              {dict.nav.userSignIn}
            </Link>
          </p>
          <p>
            {dict.auth.newToBuildBid}{" "}
            <Link
              to="/register"
              className="font-medium text-champagne-ink transition-colors duration-200 hover:underline"
            >
              {dict.auth.createBuilderAccount}
            </Link>
          </p>
          <div
            aria-hidden={role !== "client"}
            className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              role === "client"
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <p className="overflow-hidden">
              {dict.auth.firstTimeClient}{" "}
              <Link
                to="/activate"
                tabIndex={role === "client" ? 0 : -1}
                className="font-medium text-foreground/85 transition-colors duration-200 hover:text-champagne-ink hover:underline"
              >
                {dict.nav.activateClientId}
              </Link>
            </p>
          </div>
        </div>
      }
    >
      <div className="bb-stagger-1">
        <Tabs
          value={role}
          onValueChange={(v) => {
            setRole(v as "builder" | "client");
            setErr("");
          }}
        >
          <TabsList className="grid w-full grid-cols-2 rounded-xl p-1">
            <TabsTrigger value="builder" className="rounded-lg text-xs">
              <Building2 className="size-3.5" />
              {dict.auth.builderTab}
            </TabsTrigger>
            <TabsTrigger value="client" className="rounded-lg text-xs">
              <UserRound className="size-3.5" />
              {dict.auth.clientTab}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <p className="mt-2.5 text-center text-xs text-muted-foreground transition-opacity duration-200">
          {role === "builder" ? dict.auth.builderHint : dict.auth.clientHint}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="bb-stagger-2">
          <AuthField
            id="email"
            name="email"
            label={dict.auth.email}
            type="email"
            autoComplete="email"
            required
            placeholder={role === "builder" ? "you@company.com" : "you@example.com"}
          />
        </div>
        <div className="bb-stagger-3">
          <AuthField
            id="password"
            name="password"
            label={dict.auth.password}
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            labelRight={
              <Link
                to="/forgot-password"
                className="text-xs text-muted-foreground transition-colors duration-200 hover:text-champagne-ink"
              >
                {dict.auth.forgotPassword}
              </Link>
            }
          />
        </div>
        <AuthError msg={err} />
        <div className="bb-stagger-4">
          <Button type="submit" className={AUTH_SUBMIT_CLASS} disabled={busy}>
            {busy ? dict.auth.signingIn : dict.auth.signInBtn}
          </Button>
        </div>
      </form>

      <SampleDemoBox mode={role} />
    </AuthShell>
  );
}
