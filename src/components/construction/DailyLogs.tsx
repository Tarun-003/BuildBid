import { useState, type FormEvent } from "react";
import { CloudRain, CloudSun, ImagePlus, Sun, Wind, CloudDrizzle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WEATHER, formatDate, type Project, type Weather } from "@/lib/construction";

const ICON: Record<Weather, typeof Sun> = { Sunny: Sun, Cloudy: CloudSun, Rain: CloudDrizzle, "Heavy Rain": CloudRain, Windy: Wind };

export function DailyLogs({ p, mode, update }: { p: Project; mode: "builder" | "client"; update: (fn: (p: Project) => Project) => void }) {
  const [weather, setWeather] = useState<Weather>("Sunny");
  const [photos, setPhotos] = useState<string[]>([]);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const log = { id: crypto.randomUUID(), date: String(f.get("date")), weather, notes: String(f.get("notes")), photos, author: "Builder" };
    update((x) => ({ ...x, logs: [log, ...x.logs].sort((a, b) => b.date.localeCompare(a.date)) }));
    form.reset(); setPhotos([]);
    toast.success("Site log posted");
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      {mode === "builder" && (
        <form onSubmit={submit} className="h-fit space-y-4 rounded-xl border bg-card p-5">
          <h3 className="font-semibold">Post today's site log</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="ld">Date</Label><Input id="ld" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></div>
            <div className="space-y-1.5"><Label>Weather</Label>
              <Select value={weather} onValueChange={(v) => setWeather(v as Weather)}>
                <SelectTrigger aria-label="Weather"><SelectValue /></SelectTrigger>
                <SelectContent>{WEATHER.map((w) => <SelectItem key={w} value={w}>{w}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="ln">Work notes</Label><Textarea id="ln" name="notes" required rows={4} placeholder="What was done on site today?" /></div>
          <div className="space-y-1.5">
            <Label htmlFor="lp" className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground"><ImagePlus className="size-4" />Add site photos</Label>
            <input id="lp" type="file" accept="image/*" multiple className="sr-only"
              onChange={(e) => setPhotos(Array.from(e.target.files ?? []).map((file) => URL.createObjectURL(file)))} />
            {photos.length > 0 && <div className="flex gap-2">{photos.map((src) => <img key={src} src={src} alt="" className="size-14 rounded object-cover" />)}</div>}
          </div>
          <Button type="submit" className="w-full">Post log</Button>
        </form>
      )}
      <div className={mode === "client" ? "grid gap-4 sm:grid-cols-2 lg:col-span-2" : "space-y-4"}>
        {p.logs.map((l) => {
          const W = ICON[l.weather];
          return (
            <article key={l.id} className="overflow-hidden rounded-xl border bg-card">
              {l.photos.length > 0 && (
                <div className={`grid gap-1 ${l.photos.length > 1 ? "grid-cols-2" : ""}`}>
                  {l.photos.map((src) => <img key={src} src={src} alt={`Site photo ${formatDate(l.date)}`} loading="lazy" className="aspect-video w-full object-cover" />)}
                </div>
              )}
              <div className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{formatDate(l.date)}</span>
                  <span className="flex items-center gap-1 text-muted-foreground"><W className="size-4" />{l.weather}</span>
                </div>
                <p className="text-sm">{l.notes}</p>
                <p className="text-xs text-muted-foreground">{l.author}</p>
              </div>
            </article>
          );
        })}
        {p.logs.length === 0 && <p className="text-sm text-muted-foreground">No site logs yet.</p>}
      </div>
    </div>
  );
}
