import { createFileRoute } from "@tanstack/react-router";
import { PropertyCatalog } from "@/components/marketplace/PropertyCatalog";
import { UserPortalShell } from "@/components/marketplace/UserPortalShell";

export const Route = createFileRoute("/user/")({
  head: () => ({
    meta: [
      { title: "User Portal — Browse Properties & Auctions | BuildBid" },
      {
        name: "description",
        content:
          "Explore completed luxury builds, houses for sale, and verified property auctions on BuildBid.",
      },
    ],
  }),
  component: UserPortalHome,
});

function UserPortalHome() {
  return (
    <UserPortalShell>
      <PropertyCatalog />
    </UserPortalShell>
  );
}
