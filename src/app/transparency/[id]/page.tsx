import Link from "next/link";
import { notFound } from "next/navigation";

import { SectionHeading } from "@/components/store/section-heading";
import {
  eventLabels,
  formatUtc,
  panelClass,
  statusLabels,
} from "@/components/store/transparency";
import { Badge } from "@/components/ui/badge";
import { getCase } from "@/server/transparency/store";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const item = await getCase((await params).id);

  if (!item) notFound();

  return (
    <section className={panelClass}>
      <SectionHeading
        eyebrow={item.id}
        title={`${item.appName} ${item.appVersion}`}
        href="/transparency"
        action="All cases"
      />
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge>{statusLabels[item.status]}</Badge>
        {item.emergency ? <Badge>Emergency</Badge> : null}
        {item.overdue ? <Badge>Overdue</Badge> : null}
        {item.demo ? <Badge variant="muted">Sample case, fictional app</Badge> : null}
      </div>
      {item.decisionDueAt ? (
        <p className="mt-4 text-sm">Decision due by {formatUtc(item.decisionDueAt)}</p>
      ) : null}
      {item.status === "noticed" && item.removalEffectiveAt ? (
        <p className="mt-4 text-sm">
          Removal can take effect from {formatUtc(item.removalEffectiveAt)}
        </p>
      ) : null}
      <ol className="mt-6 space-y-4">
        {item.events.map((event) => (
          <li key={event.seq} className="rounded-[24px] bg-white/60 p-4">
            <p className="font-semibold">{eventLabels[event.type]}</p>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              {formatUtc(event.at)}, {event.actor.role} {event.actor.id}, log entry {event.seq}
            </p>
            {event.statement ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{event.statement}</p>
            ) : null}
            {event.ruleIds.length ? (
              <p className="mt-3 flex flex-wrap gap-3 text-sm">
                {event.ruleIds.map((id) => (
                  <Link
                    key={id}
                    className="font-medium text-[var(--accent-strong)]"
                    href={`/transparency/rules#${id}`}
                  >
                    Rule {id}
                  </Link>
                ))}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
