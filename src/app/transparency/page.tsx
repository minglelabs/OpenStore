import Link from "next/link";

import { SectionHeading } from "@/components/store/section-heading";
import { CaseRow, panelClass } from "@/components/store/transparency";
import { getTransparencyReport } from "@/server/transparency/store";

export const dynamic = "force-dynamic";

export default async function TransparencyPage() {
  const { stats, timings, cases } = await getTransparencyReport();
  const figures = [
    {
      label: "Approved at first review",
      value: `${stats.reviewsApproved} of ${stats.reviewsDecided}`,
    },
    {
      label: `Median review time (limit ${timings.reviewHours} h)`,
      value: stats.medianReviewHours === null ? "None yet" : `${stats.medianReviewHours} h`,
    },
    { label: "Removals in force", value: stats.removalsInForce },
    {
      label: "Appeals granted",
      value: `${stats.appealsGranted} of ${stats.appealsGranted + stats.appealsDenied}`,
    },
    { label: "Overdue decisions", value: stats.overdue },
  ];

  return (
    <>
      <section className={panelClass}>
        <SectionHeading
          eyebrow="Transparency"
          title="Every review and removal, in public"
          description="Each decision names the rule it relies on, gives a reason, and can be appealed to a different operator."
          href="/transparency/rules"
          action="Read the rules"
        />
        {cases.some((item) => item.demo) ? (
          <p className="mt-4 rounded-[20px] bg-[var(--accent-soft)] p-4 text-sm">
            This log includes sample cases about fictional apps. They are marked “Sample” and also
            count toward the figures below.
          </p>
        ) : null}
        <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {figures.map((item) => (
            <div key={item.label} className="rounded-[24px] bg-[var(--accent-soft)]/55 p-4">
              <dt className="text-sm text-[var(--ink-soft)]">{item.label}</dt>
              <dd className="mt-3 text-2xl font-semibold tracking-[-0.04em]">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {(["removal", "review"] as const).map((kind) => {
        const items = cases.filter((item) => item.kind === kind);

        return (
          <section key={kind} className={panelClass}>
            <SectionHeading title={kind === "removal" ? "Removals" : "Reviews"} />
            <div className="mt-5 space-y-3">
              {items.length ? (
                items.map((item) => <CaseRow key={item.id} item={item} />)
              ) : (
                <p className="text-sm text-[var(--ink-soft)]">No cases yet.</p>
              )}
            </div>
          </section>
        );
      })}

      <section className={panelClass}>
        <SectionHeading
          title="Check the log yourself"
          description="Each entry includes the hash of the entry before it, so a later edit or deletion breaks the chain."
        />
        <p className="mt-4 text-sm">
          <Link className="font-medium text-[var(--accent-strong)]" href="/api/transparency/log">
            Download the raw log
          </Link>
        </p>
      </section>
    </>
  );
}
