import { describe, expect, it } from "vitest";
import {
  buildGoogleDirectionsUrl,
  buildGoogleMapsUrl,
  displayAddress,
  filterListingsByLocation,
  hasValidCoordinates,
  haversineDistanceKm,
} from "@/lib/google-maps";
import { formatVisitSlot, validateSiteVisitInput } from "@/lib/site-visits";

describe("Google Maps helpers", () => {
  it("validates coordinates strictly without fake defaults", () => {
    expect(hasValidCoordinates({ lat: 12.9716, lng: 77.5946 })).toBe(true);
    expect(hasValidCoordinates({ lat: null, lng: null })).toBe(false);
    expect(hasValidCoordinates({ lat: 95, lng: 77 })).toBe(false);
    expect(hasValidCoordinates({ lat: 12, lng: 200 })).toBe(false);
    expect(hasValidCoordinates(undefined)).toBe(false);
  });

  it("builds Google Maps search and directions URLs from coordinates or address", () => {
    const withCoords = buildGoogleMapsUrl({
      location: "Whitefield, Bengaluru",
      lat: 12.9698,
      lng: 77.75,
      placeId: "ChIJTestPlace",
    });
    expect(withCoords).toContain("https://www.google.com/maps/search/?api=1");
    expect(withCoords).toContain("query=12.9698%2C77.75");
    expect(withCoords).toContain("query_place_id=ChIJTestPlace");

    const addrOnlyDir = buildGoogleDirectionsUrl({
      location: "Hennur Road, Bengaluru",
      lat: null,
      lng: null,
    });
    expect(addrOnlyDir).toContain("https://www.google.com/maps/dir/?api=1");
    expect(addrOnlyDir).toContain("destination=Hennur+Road%2C+Bengaluru");
  });

  it("prefers formattedAddress in displayAddress", () => {
    expect(
      displayAddress({
        location: "Whitefield",
        formattedAddress: "Plot 14, Whitefield Main Rd, Bengaluru 560066",
      }),
    ).toBe("Plot 14, Whitefield Main Rd, Bengaluru 560066");
  });

  it("filters marketplace listings by text and distance radius", () => {
    const items = [
      {
        id: "1",
        title: "Villa North",
        location: "Hennur Road, Bengaluru",
        lat: 13.045,
        lng: 77.64,
      },
      {
        id: "2",
        title: "Villa East",
        location: "Whitefield, Bengaluru",
        lat: 12.9698,
        lng: 77.75,
      },
      {
        id: "3",
        title: "Villa Unpinned",
        location: "Indiranagar, Bengaluru",
        lat: null,
        lng: null,
      },
    ];

    const byText = filterListingsByLocation(items, { query: "whitefield" });
    expect(byText.map((x) => x.item.id)).toEqual(["2"]);

    const center = { lat: 13.035, lng: 77.63 };
    expect(haversineDistanceKm(center, { lat: 13.045, lng: 77.64 })).toBeLessThan(3);

    const byRadius = filterListingsByLocation(items, { center, radiusKm: 5 });
    expect(byRadius.map((x) => x.item.id)).toEqual(["1"]);
  });
});

describe("Site visit helpers", () => {
  it("validates site visit requests and formats time slots", () => {
    expect(
      validateSiteVisitInput({
        projectId: "skyline-03",
        requestedDate: "2026-12-20",
        requestedTime: "14:30",
        purpose: "Pre-bid property inspection",
      }),
    ).toBeNull();

    expect(
      validateSiteVisitInput({
        projectId: "skyline-03",
        requestedDate: "bad-date",
        requestedTime: "14:30",
        purpose: "Pre-bid property inspection",
      }),
    ).toMatch(/date/i);

    expect(formatVisitSlot("2026-12-20", "14:30")).toContain("2:30 PM");
  });
});
