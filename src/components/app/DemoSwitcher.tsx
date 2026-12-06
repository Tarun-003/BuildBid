import { Link, useNavigate } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";
import { useStore } from "@/lib/store";
import { DEMO_BUILDER } from "@/lib/clients";

export function DemoSwitcher() {
  const { session, setSession, clients, projects } = useStore();
  const navigate = useNavigate();
  const active = clients.find((c) => c.status === "Active" && projects.some((p) => p.clientId === c.clientId)) ?? clients.find((c) => c.status === "Active");
  const btn = (on: boolean) =>
    `rounded-md px-3 py-1 text-xs font-medium transition-colors ${on ? "bg-background text-foreground shadow-xs" : "text-primary-foreground/70 hover:text-primary-foreground"}`;
  return (
    <div className="flex items-center justify-between gap-3 border-b border-sidebar-border bg-primary px-4 py-1.5 text-primary-foreground">
      <span className="flex min-w-0 items-center gap-1.5 text-xs">
        <FlaskConical className="size-3.5 shrink-0 text-warning" />
        <span className="truncate">Quick Demo Switcher</span>
      </span>
      <div className="flex items-center gap-1 rounded-lg bg-sidebar-accent p-0.5">
        <button className={btn(session?.role === "builder")} onClick={() => { setSession({ role: "builder", name: DEMO_BUILDER.name }); void navigate({ to: "/builder/clients" }); }}>Builder View</button>
        <button className={btn(session?.role === "client")} onClick={() => { if (active) { setSession({ role: "client", clientId: active.clientId }); void navigate({ to: "/client" }); } }}>Client View</button>
        <Link to="/" onClick={() => setSession(null)} className={btn(session === null)}>Sign-in</Link>
      </div>
    </div>
  );
}
