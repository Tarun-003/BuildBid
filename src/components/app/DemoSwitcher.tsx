import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useStore } from "@/lib/store";
import { DEMO_BUILDER, clientAuthEmail } from "@/lib/clients";

const CLIENT_DEMO = "CLT-2026-5621";
const BIDDER_DEMO = "CLT-2026-3107";

export function DemoSwitcher() {
  const { session } = useStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const signIn = async (email: string, password: string, to: "/builder/clients" | "/client" | "/client/auctions") => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return toast.error(error.message);
    await queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
    void navigate({ to });
  };
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/", replace: true });
  };
  const btn = (on: boolean) =>
    `rounded-md px-2 sm:px-3 py-1 text-xs font-medium transition-colors ${on ? "bg-background text-foreground shadow-xs" : "text-primary-foreground/70 hover:text-primary-foreground"}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sidebar-border bg-primary px-4 py-1.5 text-primary-foreground">
      <span className="flex min-w-0 items-center gap-1.5 text-xs">
        <FlaskConical className="size-3.5 shrink-0 text-warning" />
        <span className="truncate">Quick Demo Switcher</span>
      </span>
      <div className="flex items-center gap-1 rounded-lg bg-sidebar-accent p-0.5">
        <button className={btn(session?.role === "builder")} onClick={() => void signIn(DEMO_BUILDER.email, DEMO_BUILDER.password, "/builder/clients")}>Builder View</button>
        <button className={btn(session?.role === "client" && session.clientId === CLIENT_DEMO)} onClick={() => void signIn(clientAuthEmail(CLIENT_DEMO), "demo1234", "/client")}>Client View</button>
        <button className={btn(session?.role === "client" && session.clientId === BIDDER_DEMO)} onClick={() => void signIn(clientAuthEmail(BIDDER_DEMO), "demo1234", "/client/auctions")}>Bidder View</button>
        <Link to="/" onClick={() => void signOut()} className={btn(session === null)}>Sign-in</Link>
      </div>
    </div>
  );
}
