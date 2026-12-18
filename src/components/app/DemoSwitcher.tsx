import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { FlaskConical, X } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { DEMO_BUILDER, clientAuthEmail } from "@/lib/clients";
import { DEMO_USER } from "@/lib/marketplace";
import { useI18n } from "@/lib/i18n";

const CLIENT_DEMO = "CLT-2026-5621";
const DEV_DEMO_KEY = "buildbid-dev-demo";

/**
 * Development-only quick switcher. Never renders in production builds (`!import.meta.env.DEV`).
 * In development, remains hidden unless explicitly enabled via `?demo=1` or localStorage.
 */
export function DemoSwitcher() {
  if (!import.meta.env.DEV) return null;

  return <DevDemoSwitcherInner />;
}

function DevDemoSwitcherInner() {
  const { session, signIn: storeSignIn, signOut: storeSignOut } = useStore();
  const { dict, translateError } = useI18n();
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("demo");
      if (q === "1") {
        localStorage.setItem(DEV_DEMO_KEY, "true");
        setEnabled(true);
        return;
      }
      if (q === "0") {
        localStorage.removeItem(DEV_DEMO_KEY);
        setEnabled(false);
        return;
      }
      setEnabled(localStorage.getItem(DEV_DEMO_KEY) === "true");
    } catch {
      setEnabled(false);
    }
  }, []);

  if (!enabled) return null;

  const handleSignIn = async (
    email: string,
    password: string,
    to: "/builder/dashboard" | "/client/dashboard" | "/user/dashboard",
  ) => {
    try {
      await storeSignIn(email, password);
      void navigate({ to });
    } catch (error) {
      toast.error(translateError(error instanceof Error ? error.message : "Could not sign in."));
    }
  };

  const handleSignOut = async () => {
    await storeSignOut();
    void navigate({ to: "/login", replace: true });
  };

  const disableBar = () => {
    try {
      localStorage.removeItem(DEV_DEMO_KEY);
    } catch {
      // Ignore storage errors
    }
    setEnabled(false);
  };

  const btn = (on: boolean) =>
    `bb-btn cursor-pointer rounded-lg px-2.5 sm:px-3 py-1 text-xs font-medium ${
      on
        ? "bg-primary text-primary-foreground shadow-xs"
        : "text-muted-foreground hover:bg-accent hover:text-foreground"
    }`;

  return (
    <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/85 px-4 py-1.5 backdrop-blur-xl shadow-xs">
      <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-md border border-gold/40 bg-gold/15 text-warning-foreground dark:text-gold">
          <FlaskConical className="size-3" />
        </span>
        <span className="truncate font-medium text-foreground/85">Dev Demo Switcher</span>
      </span>
      <div className="flex items-center gap-2">
        <div className="glass-pill flex items-center gap-1 rounded-xl p-0.5">
          <button
            type="button"
            className={btn(session?.role === "builder")}
            onClick={() =>
              void handleSignIn(DEMO_BUILDER.email, DEMO_BUILDER.password, "/builder/dashboard")
            }
          >
            {dict.common.roleBuilder}
          </button>
          <button
            type="button"
            className={btn(session?.role === "client" && session.clientId === CLIENT_DEMO)}
            onClick={() =>
              void handleSignIn(clientAuthEmail(CLIENT_DEMO), "demo1234", "/client/dashboard")
            }
          >
            {dict.common.roleClient}
          </button>
          <button
            type="button"
            className={btn(session?.role === "user")}
            onClick={() =>
              void handleSignIn(DEMO_USER.email, DEMO_USER.password, "/user/dashboard")
            }
          >
            {dict.common.roleUser}
          </button>
          <Link to="/login" onClick={() => void handleSignOut()} className={btn(session === null)}>
            {dict.common.signIn}
          </Link>
        </div>
        <button
          type="button"
          onClick={disableBar}
          aria-label="Hide dev demo switcher"
          className="bb-btn rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
