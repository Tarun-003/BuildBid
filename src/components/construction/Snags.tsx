import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ROOMS, type Project } from "@/lib/construction";

export function Snags({ p, mode, update }: { p: Project; mode: "builder" | "client"; update: (fn: (p: Project) => Project) => void }) {
  const [room, setRoom] = useState(ROOMS[0] ?? "");
  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget; const d = String(new FormData(form).get("desc"));
    update((x) => ({ ...x, snags: [...x.snags, { id: crypto.randomUUID(), room, description: d, resolved: false, loggedAt: new Date().toISOString().slice(0, 10) }] }));
    form.reset(); toast.success("Defect logged");
  };
  const open = p.snags.filter((s) => !s.resolved).length;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <StatusBadge tone={open ? "warning" : "success"}>{open} open</StatusBadge>
        <StatusBadge tone="muted">{p.snags.length - open} resolved</StatusBadge>
      </div>
      {mode === "client" && (
        <form onSubmit={add} className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
          <Select value={room} onValueChange={setRoom}>
            <SelectTrigger aria-label="Room"><SelectValue /></SelectTrigger>
            <SelectContent>{ROOMS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
          </Select>
          <Input name="desc" required placeholder="Describe the defect, e.g. paint chip near switchboard" aria-label="Defect description" />
          <Button type="submit">Log defect</Button>
        </form>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {ROOMS.map((r) => {
          const items = p.snags.filter((s) => s.room === r);
          return (
            <section key={r} className="rounded-xl border bg-card p-4">
              <h3 className="mb-2 flex items-center justify-between text-sm font-semibold">{r}<span className="text-xs font-normal text-muted-foreground">{items.length} item{items.length === 1 ? "" : "s"}</span></h3>
              {items.length === 0 ? <p className="text-xs text-muted-foreground">No defects logged.</p> : (
                <ul className="space-y-2">
                  {items.map((s) => (
                    <li key={s.id} className="flex items-start gap-2 text-sm">
                      <Checkbox checked={s.resolved} disabled={mode !== "builder"} aria-label={`Resolved: ${s.description}`} className="mt-0.5"
                        onCheckedChange={(v) => update((x) => ({ ...x, snags: x.snags.map((y) => (y.id === s.id ? { ...y, resolved: v === true } : y)) }))} />
                      <span className={s.resolved ? "text-muted-foreground line-through" : ""}>{s.description}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
