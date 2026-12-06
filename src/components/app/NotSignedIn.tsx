import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function NotSignedIn({ role }: { role: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-semibold">{role} access only</h1>
      <p className="text-sm text-muted-foreground">Sign in or use the demo switcher above.</p>
      <Button asChild><Link to="/">Go to sign-in</Link></Button>
    </div>
  );
}
