import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { Logo } from "@/components/app/Logo";
import { NotSignedIn } from "@/components/app/NotSignedIn";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/client")({
  head: () => ({ meta: [{ title: "Client Portal — BuildBid" }, { name: "description", content: "Your builds and auctions." }, { property: "og:title", content: "Client Portal — BuildBid" }, { property: "og:description", content: "Your builds and auctions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ClientPortal,
});

function ClientPortal() {
  const { session, clients } = useStore();
  const me = session?.role === "client" ? clients.find((c) => c.clientId === session.clientId) : undefined;
  if (!me) return <NotSignedIn role="Client" />;
  return (
    <div className="min-h-[calc(100vh-2.5rem)] bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Logo />
          <span className="min-w-0 truncate text-right text-sm"><b>{me.name}</b> <span className="font-mono text-muted-foreground">{me.clientId}</span></span>
        </div>
      </header>
      <nav className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 whitespace-nowrap">
          {[{ to: "/client", label: "Dashboard", exact: true }, { to: "/client/project", label: "My Construction Project", exact: false }, { to: "/client/auctions", label: "Homes Open for Bidding", exact: false }].map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.exact }} className="border-b-2 border-transparent px-3 py-2.5 text-sm text-muted-foreground data-[status=active]:border-primary data-[status=active]:font-medium data-[status=active]:text-foreground">{n.label}</Link>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-5xl p-4 md:p-8"><Outlet /></main>
    </div>
  );
}
