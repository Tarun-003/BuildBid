import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Project } from "@/lib/construction";
import { Summary } from "./Summary";
import { Timeline } from "./Timeline";
import { DailyLogs } from "./DailyLogs";
import { ChangeOrders, PendingBanner } from "./ChangeOrders";
import { Selections } from "./Selections";
import { Snags } from "./Snags";

export function ProjectWorkspace({ p, mode, update, clientId }: { p: Project; mode: "builder" | "client"; update: (fn: (p: Project) => Project) => void; clientId?: string }) {
  const [tab, setTab] = useState("timeline");
  const props = { p, mode, update };
  return (
    <div className="space-y-6">
      {mode === "client" && <PendingBanner p={p} onReview={() => setTab("changes")} />}
      <Summary p={p} />
      <Tabs value={tab} onValueChange={setTab}>
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="logs">{mode === "client" ? "Site Photos" : "Daily Logs"}</TabsTrigger>
            <TabsTrigger value="changes">Change Orders</TabsTrigger>
            <TabsTrigger value="finishes">Finish Selections</TabsTrigger>
            <TabsTrigger value="snags">Snag-List</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="timeline" className="mt-4"><Timeline {...props} /></TabsContent>
        <TabsContent value="logs" className="mt-4"><DailyLogs {...props} /></TabsContent>
        <TabsContent value="changes" className="mt-4"><ChangeOrders {...props} {...(clientId ? { clientId } : {})} /></TabsContent>
        <TabsContent value="finishes" className="mt-4"><Selections {...props} /></TabsContent>
        <TabsContent value="snags" className="mt-4"><Snags {...props} /></TabsContent>
      </Tabs>
    </div>
  );
}
