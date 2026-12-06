import { createFileRoute } from "@tanstack/react-router";
import { Gavel, HardHat, ShieldCheck, Timer } from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { NotSignedIn } from "@/components/app/NotSignedIn";
import { StatusBadge } from "@/components/app/StatusBadge";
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
      <main className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hello, {me.name.split(" ")[0]}</h1>
          <p className="text-sm text-muted-foreground">{me.type}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border bg-card p-5">
            <ShieldCheck className="size-5 text-success" />
            <p className="mt-3 text-sm text-muted-foreground">EMD Bid Verification</p>
            <div className="mt-2">{me.emdVerified ? <StatusBadge tone="success">Verified — you can bid</StatusBadge> : <StatusBadge tone="warning">Awaiting verification</StatusBadge>}</div>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <HardHat className="size-5 text-primary" />
            <p className="mt-3 font-medium">My Build</p>
            <p className="text-sm text-muted-foreground">Project tracking coming soon.</p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <Gavel className="size-5 text-primary" />
            <p className="mt-3 font-medium">Live Auctions</p>
            <p className="flex items-center gap-1 text-sm text-warning-foreground"><Timer className="size-3.5 text-warning" /> Coming soon</p>
          </div>
        </div>
      </main>
    </div>
  );
}
