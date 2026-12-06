import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/builder/")({
  head: () => ({ meta: [{ title: "Builder Overview — BuildBid" }, { name: "description", content: "Builder overview." }, { property: "og:title", content: "Builder Overview — BuildBid" }, { property: "og:description", content: "Builder overview." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Overview,
});

function Overview() {
  const { clients } = useStore();
  const stats = [
    { label: "Total clients", value: clients.length, cls: "" },
    { label: "Pending activation", value: clients.filter((c) => c.status !== "Active").length, cls: "text-warning-foreground" },
    { label: "EMD verified bidders", value: clients.filter((c) => c.emdVerified).length, cls: "text-success" },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={`mt-2 text-3xl font-semibold ${s.cls}`}>{s.value}</p>
          </div>
        ))}
      </div>
      <Button asChild><Link to="/builder/clients">Manage Clients & Access</Link></Button>
    </div>
  );
}
