import { describe, expect, it } from "vitest";

import { getListing, listingCategories, listings } from "@/server/listings";
import facts from "@/server/listings/facts.json";
import sources from "@/server/listings/sources.json";
import { getAllApps } from "@/lib/store-data";

describe("listings", () => {
  it("has facts for exactly the listed apps, with no duplicates", () => {
    const slugs = sources.map((item) => item.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(sources.map((item) => item.appStoreId)).size).toBe(slugs.length);
    expect(Object.keys(facts.apps).sort()).toEqual([...slugs].sort());
  });

  it("never reuses the slug of a fictional demo app", () => {
    const demo = new Set(getAllApps().map((app) => app.slug));
    expect(listings.filter((item) => demo.has(item.slug))).toEqual([]);
  });

  it("names every permission in plain words and links the evidence", () => {
    for (const item of listings) {
      expect(item.permissions.length, item.slug).toBeGreaterThan(0);
      expect(item.permissions.filter((label) => label.startsWith("NS")), item.slug).toEqual([]);
      expect(item.permissionsUrl).toMatch(/\/blob\/[0-9a-f]{40}\//);
      expect(item.gradient, item.category).toBeDefined();
    }
  });

  it("looks up listings and categories", () => {
    expect(getListing("signal")?.developerId).toBe("signalapp");
    expect(getListing("northstar-notes")).toBeNull();
    expect(listingCategories).toContain("Social");
  });
});
