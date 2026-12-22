import type { Gradient } from "@/lib/store-data";
import facts from "@/server/listings/facts.json";
import sources from "@/server/listings/sources.json";

type Facts = {
  developer: string;
  version: string;
  price: string;
  minimumOs: string;
  releasedAt: string;
  license: string;
  commit: string;
  permissionKeys: string[] | null;
};

const factsBySlug = facts.apps as Record<string, Facts>;

const permissionLabels: Record<string, string> = {
  NSAppleMusicUsageDescription: "Media library",
  NSBluetoothAlwaysUsageDescription: "Bluetooth",
  NSBluetoothPeripheralUsageDescription: "Bluetooth",
  NSCalendarsFullAccessUsageDescription: "Calendars",
  NSCalendarsUsageDescription: "Calendars",
  NSCameraUsageDescription: "Camera",
  NSContactsUsageDescription: "Contacts",
  NSCrossWebsiteTrackingUsageDescription: "Cross-website tracking",
  NSFaceIDUsageDescription: "Face ID",
  NSFocusStatusUsageDescription: "Focus status",
  NSHealthShareUsageDescription: "Read health data",
  NSHealthUpdateUsageDescription: "Write health data",
  NSLocalNetworkUsageDescription: "Local network",
  NSLocationAlwaysAndWhenInUseUsageDescription: "Location, also in the background",
  NSLocationAlwaysUsageDescription: "Location, also in the background",
  NSLocationTemporaryUsageDescription: "Precise location, one time",
  NSLocationUsageDescription: "Location",
  NSLocationWhenInUseUsageDescription: "Location",
  NSMicrophoneUsageDescription: "Microphone",
  NSMotionUsageDescription: "Motion and fitness",
  NSPhotoLibraryAddUsageDescription: "Save to photos",
  NSPhotoLibraryUsageDescription: "Photo library",
  NSRemindersFullAccessUsageDescription: "Reminders",
  NSRemindersUsageDescription: "Reminders",
  NSSiriUsageDescription: "Siri",
  NSSpeechRecognitionUsageDescription: "Speech recognition",
  NSUserNotificationsUsageDescription: "Notifications",
  NSUserTrackingUsageDescription: "Tracking across apps and websites",
};

/** Listings use a plain color per category, because app icons belong to their owners. */
const categoryGradients: Record<string, Gradient> = {
  Social: { from: "#1f4fd8", to: "#5aa2ff", accent: "#dce9ff" },
  "Privacy and security": { from: "#0f5c4d", to: "#35b08f", accent: "#d8f5ec" },
  "Browsing and reading": { from: "#8a3b12", to: "#e58a3c", accent: "#ffe8d3" },
  "Notes and publishing": { from: "#6b4a00", to: "#d0a020", accent: "#fff2cc" },
  Media: { from: "#7a1f5c", to: "#d9578f", accent: "#ffe0ee" },
  Everyday: { from: "#155e75", to: "#38a9c5", accent: "#d6f3fa" },
  "Tools and emulation": { from: "#312e52", to: "#7a74c9", accent: "#e6e4ff" },
};

export const listingsCheckedAt = facts.checkedAt;

export const listings = sources.map((source) => {
  const app = factsBySlug[source.slug];
  const repoUrl = `https://github.com/${source.repo}`;

  return {
    slug: source.slug,
    name: source.name,
    category: source.category,
    summary: source.summary,
    developer: app.developer,
    /** Actor id a developer key must use to act on this listing. */
    developerId: source.repo.split("/")[0].toLowerCase(),
    license: app.license,
    version: app.version,
    price: app.price,
    minimumOs: app.minimumOs,
    releasedAt: app.releasedAt,
    repoUrl,
    appStoreUrl: `https://apps.apple.com/app/id${source.appStoreId}`,
    permissions: [
      ...new Set((app.permissionKeys ?? []).map((key) => permissionLabels[key] ?? key)),
    ].sort(),
    /** The exact file and commit the permissions were read from. */
    permissionsUrl: `${repoUrl}/blob/${app.commit}/${source.permissionsPath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
    gradient: categoryGradients[source.category],
  };
});

export type Listing = (typeof listings)[number];

export const listingCategories = [...new Set(listings.map((item) => item.category))];

export function getListing(slug: string) {
  return listings.find((item) => item.slug === slug) ?? null;
}

const issueUrl = "https://github.com/minglelabs/OpenStore/issues/new";

export const communityLinks = {
  suggest: `${issueUrl}?template=suggest-app.yml`,
  claim: `${issueUrl}?template=claim-listing.yml`,
  correct: `${issueUrl}?template=correct-or-remove-listing.yml`,
};
