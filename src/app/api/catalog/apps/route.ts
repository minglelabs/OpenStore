import { listApps } from "@/lib/store-catalog-db";
import { getRemovedAppSlugs } from "@/server/transparency/store";

export const dynamic = "force-dynamic";

/** Compact catalog for native clients. Removed apps stay listed and are marked. */
export async function GET() {
  const [apps, removedSlugs] = await Promise.all([listApps(), getRemovedAppSlugs()]);
  const removed = new Set(removedSlugs);

  return Response.json({
    apps: apps.map((app) => ({
      slug: app.slug,
      name: app.name,
      tagline: app.tagline,
      description: app.description,
      developer: app.developer.name,
      category: app.category.name,
      priceLabel: app.priceLabel,
      rating: app.rating,
      version: app.version,
      gradient: app.gradient,
      removed: removed.has(app.slug),
    })),
  });
}
