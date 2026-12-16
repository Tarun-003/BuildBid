import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { HardHat, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProgressBar } from "@/components/construction/ProgressBar";
import { LocationPickerField, type LocationDraft } from "@/components/maps/LocationPicker";
import { displayAddress } from "@/lib/google-maps";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { addDays, overallProgress, projectedHandover } from "@/lib/construction";

export const Route = createFileRoute("/builder/projects/")({
  head: () => ({
    meta: [
      { title: "Projects — BuildBid" },
      { name: "description", content: "Construction projects and milestones." },
      { property: "og:title", content: "Projects — BuildBid" },
      { property: "og:description", content: "Construction projects and milestones." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsPage,
});

const UNASSIGNED = "__none__";
const EMPTY_LOCATION: LocationDraft = {
  location: "",
  formattedAddress: null,
  lat: null,
  lng: null,
  placeId: null,
};

function ProjectsPage() {
  const { projects, clients, createProject } = useStore();
  const { dict, tf, translateEnum, translateError, formatDate } = useI18n();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"custom" | "spec">("custom");
  const [clientId, setClientId] = useState<string>(UNASSIGNED);
  const [locDraft, setLocDraft] = useState<LocationDraft>(EMPTY_LOCATION);
  const [busy, setBusy] = useState(false);

  const defaultHandover = addDays(new Date().toISOString().slice(0, 10), 180);
  const customClients = clients.filter((c) => c.type === "Custom Build Client");

  const openModal = () => {
    setKind("custom");
    setClientId(customClients[0]?.clientId ?? UNASSIGNED);
    setLocDraft(EMPTY_LOCATION);
    setOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = String(f.get("name") ?? "").trim();
    const location = locDraft.location.trim();
    const baseBudget = Number(f.get("baseBudget") ?? 0);
    const plannedHandover = String(f.get("plannedHandover") ?? "");
    setBusy(true);
    try {
      await createProject({
        name,
        kind,
        clientId: kind === "custom" && clientId !== UNASSIGNED ? clientId : null,
        location,
        formattedAddress: locDraft.formattedAddress,
        lat: locDraft.lat,
        lng: locDraft.lng,
        placeId: locDraft.placeId,
        baseBudget,
        plannedHandover,
      });
      form.reset();
      setLocDraft(EMPTY_LOCATION);
      setOpen(false);
      toast.success(dict.builder.projectCreatedToast, {
        description: tf(dict.builder.projectCreatedDesc, { name }),
      });
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{dict.builder.projectsTitle}</h1>
          <p className="text-sm text-muted-foreground">{dict.builder.projectsSubtitle}</p>
        </div>
        <Button onClick={openModal}>
          <Plus className="size-4" />
          {dict.builder.newProject}
        </Button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
          <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-2xl border border-border bg-secondary/70 text-champagne-ink">
            <HardHat className="size-5" />
          </span>
          <h2 className="text-lg font-semibold">{dict.builder.noProjectsTitle}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {dict.builder.noProjectsDesc}
          </p>
          <Button className="mt-5" onClick={openModal}>
            <Plus className="size-4" />
            {dict.builder.createFirstProject}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const pct = overallProgress(p);
            const owner = clients.find((c) => c.clientId === p.clientId);
            return (
              <Link
                key={p.id}
                to="/builder/projects/$projectId"
                params={{ projectId: p.id }}
                className="bb-card-interactive group block rounded-2xl border border-border bg-card p-5"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3 shrink-0 text-champagne-ink" />
                      <span className="truncate">{displayAddress(p)}</span>
                    </p>
                  </div>
                  <StatusBadge tone={p.status === "Under Construction" ? "warning" : "success"}>
                    {translateEnum("projectStatuses", p.status)}
                  </StatusBadge>
                </div>
                <div className="mt-4 flex justify-between text-sm">
                  <span className="font-medium">{tf(dict.builder.completePct, { pct })}</span>
                  <span className="text-muted-foreground">
                    {tf(dict.builder.handoverLabel, { date: formatDate(projectedHandover(p)) })}
                  </span>
                </div>
                <ProgressBar value={pct} className="mt-2" />
                <p className="mt-3 text-xs text-muted-foreground">
                  {p.kind === "spec"
                    ? dict.builder.specHouseForAuction
                    : tf(dict.builder.customBuildFor, {
                        owner: owner?.name ?? p.clientId ?? dict.builder.unassignedClient,
                      })}
                </p>
              </Link>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dict.builder.newProjectDialogTitle}</DialogTitle>
            <DialogDescription>{dict.builder.newProjectDialogDesc}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="proj-name">{dict.builder.projectNameLabel}</Label>
              <Input id="proj-name" name="name" required placeholder="Oakridge Villa - Plot 7" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{dict.builder.buildTypeLabel}</Label>
                <Select value={kind} onValueChange={(v) => setKind(v as "custom" | "spec")}>
                  <SelectTrigger aria-label={dict.builder.buildTypeLabel}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">{dict.builder.customBuildOption}</SelectItem>
                    <SelectItem value="spec">{dict.builder.specHouseOption}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {kind === "custom" && (
                <div className="space-y-1.5">
                  <Label>{dict.builder.assignedClientLabel}</Label>
                  <Select value={clientId} onValueChange={setClientId}>
                    <SelectTrigger aria-label={dict.builder.assignedClientLabel}>
                      <SelectValue placeholder={dict.builder.unassignedOption} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNASSIGNED}>{dict.builder.unassignedOption}</SelectItem>
                      {clients.map((c) => (
                        <SelectItem key={c.clientId} value={c.clientId}>
                          {c.name} ({c.clientId})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <LocationPickerField value={locDraft} onChange={setLocDraft} id="proj-location" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="proj-budget">{dict.builder.baseBudgetLabel}</Label>
                <Input
                  id="proj-budget"
                  name="baseBudget"
                  type="number"
                  min={100000}
                  step={50000}
                  required
                  defaultValue={8500000}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="proj-handover">{dict.builder.plannedHandoverLabel}</Label>
                <Input
                  id="proj-handover"
                  name="plannedHandover"
                  type="date"
                  required
                  defaultValue={defaultHandover}
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? dict.builder.creating : dict.builder.createProjectBtn}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
