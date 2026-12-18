import { Link, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AUTH_SUBMIT_CLASS, AuthError, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { activateClientFn } from "@/lib/cloud.functions";
import { useI18n } from "@/lib/i18n";

function parseActivateParams(searchStr: string): { clientId: string; code: string } {
  const raw = searchStr.startsWith("?") ? searchStr.slice(1) : searchStr;
  const params = new URLSearchParams(raw);
  const clientId = (params.get("clientId") ?? "")
    .replace(/^"+|"+$/g, "")
    .trim()
    .toUpperCase();
  const code = (params.get("code") ?? "").replace(/^"+|"+$/g, "").trim();
  return { clientId, code };
}

export const Route = createFileRoute("/activate")({
  head: () => ({
    meta: [
      { title: "Activate client account — BuildBid" },
      { name: "description", content: "Activate your builder-issued Client ID on BuildBid." },
    ],
  }),
  component: ActivatePage,
});

function ActivatePage() {
  const navigate = useNavigate();
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const { dict, translateError } = useI18n();
  const activateClient = useServerFn(activateClientFn);
  const initialParams = parseActivateParams(
    searchStr || (typeof window !== "undefined" ? window.location.search : ""),
  );
  const [clientIdValue, setClientIdValue] = useState(initialParams.clientId);
  const [codeValue, setCodeValue] = useState(initialParams.code);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const next = parseActivateParams(
      searchStr || (typeof window !== "undefined" ? window.location.search : ""),
    );
    if (next.clientId) setClientIdValue(next.clientId);
    if (next.code) setCodeValue(next.code);
  }, [searchStr]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const cid = String(f.get("cid") ?? "")
      .trim()
      .toUpperCase();
    const code = String(f.get("code") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const confirm = String(f.get("confirm") ?? "");
    if (!cid) {
      setErr(translateError("No client found with that Client ID."));
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setErr(translateError("Activation code is incorrect."));
      return;
    }
    if (password.length < 8) {
      setErr(translateError("Password must be at least 8 characters."));
      return;
    }
    if (password !== confirm) {
      setErr(translateError("Passwords don't match."));
      return;
    }
    setErr("");
    setBusy(true);
    try {
      await activateClient({ data: { clientId: cid, code, password } });
      form.reset();
      toast.success(dict.auth.activatedToast, {
        description: dict.auth.activatedToastDesc,
      });
      void navigate({ to: "/login" });
    } catch (error) {
      setErr(translateError(error, dict.errors["Could not activate account."]));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={dict.auth.activateTitle}
      subtitle={dict.auth.activateSubtitle}
      footer={
        <p>
          {dict.auth.alreadyActivated}{" "}
          <Link
            to="/login"
            className="font-medium text-champagne-ink transition-colors duration-200 hover:underline"
          >
            {dict.common.signIn}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthField
          id="cid"
          name="cid"
          label={dict.auth.clientIdLabel}
          required
          value={clientIdValue}
          onChange={(e) => setClientIdValue(e.target.value.toUpperCase())}
          placeholder="CLT-2026-8492"
          className="font-mono uppercase"
        />
        <AuthField
          id="code"
          name="code"
          label={dict.auth.activationCodeLabel}
          required
          inputMode="numeric"
          maxLength={6}
          pattern="\d{6}"
          value={codeValue}
          onChange={(e) => setCodeValue(e.target.value)}
          placeholder={dict.auth.sixDigitCodePlaceholder}
          className="font-mono tracking-widest"
        />
        <AuthField
          id="password"
          name="password"
          label={dict.auth.newPassword}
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
          {busy ? dict.auth.activating : dict.auth.activateAccountBtn}
        </Button>
      </form>
    </AuthShell>
  );
}
