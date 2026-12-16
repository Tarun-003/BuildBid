import { createFileRoute } from "@tanstack/react-router";
import { AuctionsSection } from "@/components/landing/AuctionsSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { FooterSection } from "@/components/landing/FooterSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { LandingNav } from "@/components/landing/LandingNav";
import { PropertiesSection } from "@/components/landing/PropertiesSection";
import { RolesSection } from "@/components/landing/RolesSection";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BuildBid — Bespoke Construction & Verified Property Auctions" },
      {
        name: "description",
        content:
          "Architectural luxury platform uniting transparent custom home construction with Construction Passport-verified property auctions.",
      },
      {
        property: "og:title",
        content: "BuildBid — Bespoke Construction & Verified Property Auctions",
      },
      {
        property: "og:description",
        content:
          "Track every milestone, certify a Construction Passport, and bid on verified bespoke residences.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip">
      <LandingNav />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <PropertiesSection />
        <AuctionsSection />
        <RolesSection />
      </main>
      <FooterSection />
    </div>
  );
}
