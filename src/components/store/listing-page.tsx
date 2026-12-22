import { AppArtwork } from "@/components/store/app-artwork";
import { SectionHeading } from "@/components/store/section-heading";
import { CaseRow, panelClass } from "@/components/store/transparency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { communityLinks, listingsCheckedAt, type Listing } from "@/server/listings";
import { isRemovalInForce } from "@/server/transparency/cases";
import { getAppCases } from "@/server/transparency/store";

const linkClass = "font-medium text-[var(--accent-strong)]";

export async function ListingPage({ listing }: { listing: Listing }) {
  const cases = await getAppCases(listing.slug);
  const removal = cases.find(isRemovalInForce);
  const facts = [
    ["Developer", listing.developer],
    ["License", listing.license],
    ["Price", listing.price],
    ["App Store version", `${listing.version}, released ${listing.releasedAt}`],
    ["Requires", `iOS ${listing.minimumOs} or later`],
  ];

  return (
    <>
      {removal ? (
        <section className={panelClass}>
          <SectionHeading
            title="This app was removed from OpenStore"
            description={removal.events.findLast((event) => event.type === "APP_REMOVED")?.statement}
            href={`/transparency/${removal.id}`}
            action="See the full case"
          />
        </section>
      ) : null}

      <section className={panelClass}>
        <div className="flex items-start gap-5">
          <AppArtwork name={listing.name} gradient={listing.gradient} size="lg" />
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.04em]">{listing.name}</h1>
            <p className="mt-2 leading-7 text-[var(--ink-soft)]">{listing.summary}</p>
            <div className="mt-3">
              <Badge variant="muted">Not verified by the developer</Badge>
            </div>
          </div>
        </div>
        {removal ? null : (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <a href={listing.appStoreUrl}>View in the App Store</a>
            </Button>
            <Button asChild variant="secondary">
              <a href={listing.repoUrl}>Source code</a>
            </Button>
          </div>
        )}
        <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-[20px] bg-white/60 p-4">
              <dt className="text-sm text-[var(--ink-soft)]">{label}</dt>
              <dd className="mt-1 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-[var(--ink-soft)]">
          Details from GitHub and the US App Store, checked {listingsCheckedAt}.
        </p>
      </section>

      <section className={panelClass}>
        <SectionHeading
          title="Permissions it can ask for"
          description="Found in the public source code. The App Store build may differ, and iOS still asks you before granting each one."
          href={listing.permissionsUrl}
          action="See the source file"
        />
        <ul className="mt-5 flex flex-wrap gap-2">
          {listing.permissions.map((label) => (
            <li key={label} className="rounded-full bg-[var(--accent-soft)]/55 px-4 py-2 text-sm">
              {label}
            </li>
          ))}
        </ul>
      </section>

      <section className={panelClass}>
        <SectionHeading title="Store decisions about this app" />
        <div className="mt-5 space-y-3">
          {cases.length ? (
            cases.map((item) => <CaseRow key={item.id} item={item} />)
          ) : (
            <p className="text-sm text-[var(--ink-soft)]">No published cases yet.</p>
          )}
        </div>
      </section>

      <section className={panelClass}>
        <SectionHeading title="Is this your app?" />
        <p className="mt-3 text-sm leading-6">
          We listed it from public information, without asking the developer.{" "}
          <a className={linkClass} href={communityLinks.claim}>
            Claim the listing
          </a>{" "}
          or{" "}
          <a className={linkClass} href={communityLinks.correct}>
            ask us to correct or remove it
          </a>
          .
        </p>
      </section>
    </>
  );
}
