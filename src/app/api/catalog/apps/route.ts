import { communityLinks, listings, listingsCheckedAt } from "@/server/listings";
import { getRemovedAppSlugs } from "@/server/transparency/store";

export const dynamic = "force-dynamic";

/** The public catalog. Removed apps stay listed and are marked. */
export async function GET() {
  const removed = new Set(await getRemovedAppSlugs());

  return Response.json({
    checkedAt: listingsCheckedAt,
    links: communityLinks,
    apps: listings.map((item) => ({ ...item, removed: removed.has(item.slug) })),
  });
}
