import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Building2, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";
import { useStore } from "@/lib/store";
import { DEMO_BUILDER, activateClient, loginClient } from "@/lib/clients";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — BuildBid" },
      { name: "description", content: "Sign in to BuildBid as a Builder or Client, or activate your Client ID." },
      { property: "og:title", content: "Sign in — BuildBid" },
      { property: "og:description", content: "Builder and client portals for custom home builds and property auctions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function Field({ id, label, ...p }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...p} />
    </div>
  );
}

function ErrorText({ msg }: { msg: string }) {
  return msg ? <p role="alert" className="text-sm text-destructive">{msg}</p> : null;
}

function AuthPage() {
  const { clients, setClients, setSession } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState("builder");
  const [err, setErr] = useState("");

  const builderLogin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("email") !== DEMO_BUILDER.email || f.get("password") !== DEMO_BUILDER.password) return setErr("Incorrect email or password.");
    setSession({ role: "builder", name: DEMO_BUILDER.name });
    void navigate({ to: "/builder/clients" });
  };
  const clientLogin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = loginClient(clients, String(f.get("cid")), String(f.get("password")));
    if (!r.ok) return setErr(r.error);
    setSession({ role: "client", clientId: r.client.clientId });
    void navigate({ to: "/client" });
  };
  const activate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pw = String(f.get("password"));
    if (pw !== String(f.get("confirm"))) return setErr("Passwords don't match.");
    const r = activateClient(clients, String(f.get("cid")), String(f.get("code")), pw);
    if (!r.ok) return setErr(r.error);
    setClients((cs) => cs.map((c) => (c.clientId === r.client.clientId ? r.client : c)));
    toast.success("Account activated", { description: "You can now log in with your Client ID." });
    setErr("");
    setTab("client");
  };

  return (
    <div className="grid min-h-[calc(100vh-2.5rem)] lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <Logo className="text-xl text-sidebar-primary" />
        <div className="space-y-6">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-sidebar-primary">
            Build homes. Bid on property.<br />One trusted platform.
          </h1>
          <p className="max-w-md text-sidebar-foreground/80">Builders manage clients and access; clients track their custom builds and join verified auctions.</p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-success" /> EMD-verified bidders only</li>
            <li className="flex items-center gap-2"><KeyRound className="size-4 text-warning" /> Builder-issued Client IDs</li>
          </ul>
        </div>
        <p className="text-xs text-sidebar-foreground/60">© 2026 BuildBid</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Logo className="mb-8 text-xl lg:hidden" />
          <h2 className="text-2xl font-semibold tracking-tight">Welcome back</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose how you'd like to sign in.</p>
          <Tabs value={tab} onValueChange={(v) => { setTab(v); setErr(""); }} className="mt-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="builder"><Building2 className="size-4" />Builder</TabsTrigger>
              <TabsTrigger value="client"><UserRound className="size-4" />Client</TabsTrigger>
              <TabsTrigger value="activate"><KeyRound className="size-4" />Activate</TabsTrigger>
            </TabsList>

            <TabsContent value="builder">
              <form onSubmit={builderLogin} className="mt-4 space-y-4">
                <Field id="email" name="email" label="Email" type="email" required placeholder="you@company.com" />
                <Field id="bpw" name="password" label="Password" type="password" required />
                <ErrorText msg={err} />
                <Button type="submit" className="w-full">Log in as Builder</Button>
                <p className="text-xs text-muted-foreground">Demo: {DEMO_BUILDER.email} / {DEMO_BUILDER.password}</p>
              </form>
            </TabsContent>

            <TabsContent value="client">
              <form onSubmit={clientLogin} className="mt-4 space-y-4">
                <Field id="cid" name="cid" label="Client ID" required placeholder="CLT-2026-8492" className="font-mono uppercase" />
                <Field id="cpw" name="password" label="Password" type="password" required />
                <ErrorText msg={err} />
                <Button type="submit" className="w-full">Log in as Client</Button>
                <p className="text-xs text-muted-foreground">Demo: CLT-2026-3107 / demo1234</p>
              </form>
            </TabsContent>

            <TabsContent value="activate">
              <form onSubmit={activate} className="mt-4 space-y-4">
                <p className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">First time here? Enter the Client ID and 6-digit code your builder gave you.</p>
                <Field id="acid" name="cid" label="Client ID" required placeholder="CLT-2026-8492" className="font-mono uppercase" />
                <Field id="code" name="code" label="Activation Code" required inputMode="numeric" maxLength={6} pattern="\d{6}" placeholder="6 digits" className="font-mono tracking-widest" />
                <Field id="npw" name="password" label="New password" type="password" required minLength={8} />
                <Field id="cpw2" name="confirm" label="Confirm password" type="password" required />
                <ErrorText msg={err} />
                <Button type="submit" className="w-full">Activate account</Button>
                <p className="text-xs text-muted-foreground">Demo: CLT-2026-8492 / 482913</p>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
