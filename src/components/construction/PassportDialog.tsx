import { BadgeCheck, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FINISH_CATALOG, formatDate, formatINR, totalBudget, type Project } from "@/lib/construction";

export function PassportDialog({ p, open, onOpenChange }: { p: Project; open: boolean; onOpenChange: (o: boolean) => void }) {
  const last = p.phases[p.phases.length - 1];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BadgeCheck className="size-5 text-success" />Construction Passport</DialogTitle>
          <DialogDescription>{p.passportId} · {p.name}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-muted-foreground">Location</dt><dd className="font-medium">{p.location}</dd></div>
          <div><dt className="text-muted-foreground">Completed</dt><dd className="font-medium">{last?.actualEnd ? formatDate(last.actualEnd) : "—"}</dd></div>
          <div><dt className="text-muted-foreground">Build value</dt><dd className="font-medium">{formatINR(totalBudget(p))}</dd></div>
          <div><dt className="text-muted-foreground">Snags resolved</dt><dd className="font-medium">{p.snags.filter((s) => s.resolved).length}/{p.snags.length}</dd></div>
        </dl>
        <div className="space-y-1 text-sm">
          <p className="font-medium">Phases</p>
          {p.phases.map((ph) => <p key={ph.name} className="flex justify-between text-muted-foreground"><span>{ph.name}</span><span>{ph.actualEnd ? formatDate(ph.actualEnd) : "—"}</span></p>)}
        </div>
        <div className="space-y-1 text-sm">
          <p className="font-medium">Finishes</p>
          {FINISH_CATALOG.map((c) => <p key={c.id} className="flex justify-between text-muted-foreground"><span>{c.name}</span><span>{c.options.find((o) => o.id === p.selections[c.id])?.name ?? "—"}</span></p>)}
        </div>
        <p className="flex items-center gap-2 rounded-md bg-success/10 p-3 text-sm text-success"><Gavel className="size-4" />Released for bid. Auction setup arrives with the Auctions module.</p>
        <Button onClick={() => onOpenChange(false)}>Close</Button>
      </DialogContent>
    </Dialog>
  );
}
