import { useState } from "react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Project } from "@/lib/construction";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { SiteLocationCard } from "@/components/maps/SiteLocationCard";
import { LocationPickerDialog } from "@/components/maps/LocationPicker";
import { SiteVisitDialog } from "@/components/visits/SiteVisitDialog";
import { SiteVisitsPanel } from "@/components/visits/SiteVisitsPanel";
import { Summary } from "./Summary";
import { Timeline } from "./Timeline";
import { DailyLogs } from "./DailyLogs";
import { ChangeOrders, PendingBanner } from "./ChangeOrders";
import { Selections } from "./Selections";
import { Snags } from "./Snags";

export function ProjectWorkspace({
  p,
  mode,
  update,
  clientId,
}: {
  p: Project;
  mode: "builder" | "client";
  update: (fn: (p: Project) => Project) => void;
  clientId?: string;
}) {
  const { updateProjectLocation } = useStore();
  const { dict } = useI18n();
  const [tab, setTab] = useState("timeline");
  const [editLocationOpen, setEditLocationOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const props = { p, mode, update };
  return (
    <div className="space-y-6">
      {mode === "client" && <PendingBanner p={p} onReview={() => setTab("changes")} />}
      <Summary p={p} />
      <SiteLocationCard
        title={p.name}
        location={{
          location: p.location,
          formattedAddress: p.formattedAddress,
          lat: p.lat,
          lng: p.lng,
          placeId: p.placeId,
        }}
        compact
        canEdit={mode === "builder"}
        onEditLocation={() => setEditLocationOpen(true)}
        showLandmarks={mode === "client"}
        onRequestVisit={mode === "client" ? () => setVisitOpen(true) : undefined}
      />
      <Tabs value={tab} onValueChange={setTab}>
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="timeline">{dict.construction.tabs.timeline}</TabsTrigger>
            <TabsTrigger value="logs">
              {mode === "client"
                ? dict.construction.tabs.sitePhotos
                : dict.construction.tabs.dailyLogs}
            </TabsTrigger>
            <TabsTrigger value="changes">{dict.construction.tabs.changeOrders}</TabsTrigger>
            <TabsTrigger value="finishes">{dict.construction.tabs.finishSelections}</TabsTrigger>
            <TabsTrigger value="snags">{dict.construction.tabs.snagList}</TabsTrigger>
            <TabsTrigger value="visits">{dict.construction.tabs.siteVisits}</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="timeline" className="mt-4">
          <Timeline {...props} />
        </TabsContent>
        <TabsContent value="logs" className="mt-4">
          <DailyLogs {...props} />
        </TabsContent>
        <TabsContent value="changes" className="mt-4">
          <ChangeOrders {...props} {...(clientId ? { clientId } : {})} />
        </TabsContent>
        <TabsContent value="finishes" className="mt-4">
          <Selections {...props} />
        </TabsContent>
        <TabsContent value="snags" className="mt-4">
          <Snags {...props} />
        </TabsContent>
        <TabsContent value="visits" className="mt-4">
          <SiteVisitsPanel mode={mode} projectId={p.id} />
        </TabsContent>
      </Tabs>

      {mode === "builder" && (
        <LocationPickerDialog
          open={editLocationOpen}
          onOpenChange={setEditLocationOpen}
          title={p.name}
          initialValue={{
            location: p.location,
            formattedAddress: p.formattedAddress ?? null,
            lat: p.lat ?? null,
            lng: p.lng ?? null,
            placeId: p.placeId ?? null,
          }}
          onSave={async (next) => {
            await updateProjectLocation({
              projectId: p.id,
              location: next.location,
              formattedAddress: next.formattedAddress,
              lat: next.lat,
              lng: next.lng,
              placeId: next.placeId,
            });
            toast.success(dict.construction.projectLocationUpdatedToast);
          }}
        />
      )}

      {mode === "client" && (
        <SiteVisitDialog
          open={visitOpen}
          onOpenChange={setVisitOpen}
          projectId={p.id}
          projectName={p.name}
          location={{
            location: p.location,
            formattedAddress: p.formattedAddress,
            lat: p.lat,
            lng: p.lng,
            placeId: p.placeId,
          }}
          defaultPurpose="Progress walkthrough"
        />
      )}
    </div>
  );
}
