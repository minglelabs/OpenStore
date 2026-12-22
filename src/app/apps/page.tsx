import Link from "next/link";

import { AppArtwork } from "@/components/store/app-artwork";
import { SectionHeading } from "@/components/store/section-heading";
import { panelClass } from "@/components/store/transparency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { communityLinks, listingCategories, listings } from "@/server/listings";
import { getRemovedAppSlugs } from "@/server/transparency/store";

export default async function AppsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const removed = new Set(await getRemovedAppSlugs());
  const matches = listings.filter((item) =>
    [item.name, item.developer, item.category, item.summary]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <>
      <section className={panelClass}>
        <SectionHeading
          title="Open-source apps for iPhone"
          description="Every app here publishes its source code. OpenStore links to each app and does not install it, and a listing does not mean the developer has joined."
          href={communityLinks.suggest}
          action="Suggest an app"
        />
        <form className="mt-5 flex gap-3" role="search">
          <Input
            aria-label="Search apps"
            defaultValue={query}
            name="q"
            placeholder="App, developer, or category"
            type="search"
          />
          <Button type="submit">Search</Button>
        </form>
      </section>

      {matches.length === 0 ? (
        <section className={panelClass}>
          <p className="text-sm">
            No app matches “{query}”. <Link href="/apps" className="font-medium text-[var(--accent-strong)]">Show all apps</Link>
          </p>
        </section>
      ) : null}

      {listingCategories.map((category) => {
        const apps = matches.filter((item) => item.category === category);

        return apps.length ? (
          <section key={category} className={panelClass}>
            <SectionHeading title={category} />
            <ul className="mt-5 grid gap-3 md:grid-cols-2">
              {apps.map((app) => (
                <li key={app.slug}>
                  <Link
                    href={`/apps/${app.slug}`}
                    className="flex h-full items-center gap-4 rounded-[24px] bg-white/60 p-4 transition hover:bg-white"
                  >
                    <AppArtwork name={app.name} gradient={app.gradient} size="sm" />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {app.name}
                        {removed.has(app.slug) ? <Badge>Removed</Badge> : null}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[var(--ink-soft)]">{app.summary}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </>
  );
}
