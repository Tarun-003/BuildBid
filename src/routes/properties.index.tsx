import { createFileRoute } from "@tanstack/react-router";
import { PropertyCatalog } from "@/components/marketplace/PropertyCatalog";
import { UserPortalShell } from "@/components/marketplace/UserPortalShell";

export const Route = createFileRoute("/properties/")({
  head: () => ({
    meta: [
      { title: "Properties Marketplace — BuildBid" },
      {
        name: "description",
        content:
          "Browse completed homes built by registered builders, properties for sale, and live auctions.",
      },
    ],
  }),
  component: PropertiesMarketplacePage,
});

function PropertiesMarketplacePage() {
  return (
    <UserPortalShell>
      <PropertyCatalog />
    </UserPortalShell>
  );
}
