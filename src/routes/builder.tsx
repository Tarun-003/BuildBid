import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Gavel, HardHat, LayoutDashboard, Menu, Users, Wallet, X } from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { NotSignedIn } from "@/components/app/NotSignedIn";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder")({ component: BuilderLayout });

const NAV = [
  { to: "/builder", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/builder/clients", label: "Clients & Access", icon: Users },
  { to: "/builder/projects", label: "Projects", icon: HardHat, soon: true },
  { to: "/builder/auctions", label: "Auctions", icon: Gavel, soon: true },
  { to: "/builder/payments", label: "Payments", icon: Wallet, soon: true },
] as const;

function BuilderLayout() {
  const { session } = useStore();
  const [open, setOpen] = useState(false);
  if (session?.role !== "builder") return <NotSignedIn role="Builder" />;
  const nav = (
    <nav className="space-y-1">
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} activeOptions={{ exact: "exact" in n }} onClick={() => setOpen(false)}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground">
          <n.icon className="size-4 shrink-0" />
          <span className="flex-1">{n.label}</span>
          {"soon" in n && <span className="rounded bg-sidebar-accent px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-sidebar-foreground/70">Soon</span>}
        </Link>
      ))}
    </nav>
  );
  return (
    <div className="flex min-h-[calc(100vh-2.5rem)]">
      <aside className="hidden w-64 shrink-0 flex-col gap-8 bg-sidebar p-5 md:flex">
        <Logo className="text-sidebar-primary" />
        {nav}
        <div className="mt-auto rounded-md bg-sidebar-accent p-3 text-xs text-sidebar-foreground">Signed in as <b className="text-sidebar-primary">{session.name}</b><br />Builder</div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 bg-foreground/40 md:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-64 space-y-8 bg-sidebar p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><Logo className="text-sidebar-primary" /><button aria-label="Close menu" onClick={() => setOpen(false)} className="text-sidebar-foreground"><X className="size-5" /></button></div>
            {nav}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b px-4 py-3 md:hidden">
          <button aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="size-5" /></button>
          <Logo />
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
