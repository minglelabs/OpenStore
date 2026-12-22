import { SectionHeading } from "@/components/store/section-heading";
import { panelClass } from "@/components/store/transparency";
import { Badge } from "@/components/ui/badge";
import { getPolicySnapshot } from "@/server/transparency/policy";

export default function RulesPage() {
  const policy = getPolicySnapshot();

  return (
    <>
      <section className={panelClass}>
        <SectionHeading
          eyebrow={`Version ${policy.version}`}
          title="What we hold ourselves to"
          href="/transparency"
          action="See all decisions"
        />
        <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-6">
          {policy.commitments.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className={panelClass}>
        <SectionHeading
          title="App rules"
          description="Only these rules can justify a rejection or a removal."
        />
        <div className="mt-5 space-y-3">
          {policy.rules.map((rule) => (
            <div key={rule.id} id={rule.id} className="rounded-[24px] bg-white/60 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-semibold">
                  {rule.id} {rule.title}
                </p>
                {rule.emergencyEligible ? <Badge>Emergency</Badge> : null}
              </div>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{rule.summary}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
