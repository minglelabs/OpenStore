import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { CaseStatus } from "@/server/transparency/cases";
import type { EventType } from "@/server/transparency/log";
import type { PublicCase } from "@/server/transparency/store";

export const panelClass =
  "rounded-[34px] border border-white/40 bg-white/75 p-6 shadow-[0_16px_40px_rgba(17,28,55,0.08)]";

export const statusLabels: Record<CaseStatus, string> = {
  submitted: "Waiting for review",
  in_review: "In review",
  approved: "Approved",
  rejected: "Rejected",
  noticed: "Removal notice",
  removed: "Removed",
  withdrawn: "Notice withdrawn",
  reinstated: "Reinstated",
  appealed: "Under appeal",
};

export const eventLabels: Record<EventType, string> = {
  REVIEW_SUBMITTED: "Submitted for review",
  REVIEW_STARTED: "Review started",
  REVIEW_APPROVED: "Approved",
  REVIEW_REJECTED: "Rejected",
  REMOVAL_NOTICED: "Removal notice sent",
  REMOVAL_WITHDRAWN: "Removal notice withdrawn",
  APP_REMOVED: "Removed from the store",
  APPEAL_FILED: "Appeal filed",
  APPEAL_GRANTED: "Appeal granted",
  APPEAL_DENIED: "Appeal denied",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function formatUtc(value: string) {
  return `${dateFormat.format(new Date(value))} UTC`;
}

export function CaseRow({ item }: { item: PublicCase }) {
  return (
    <Link
      href={`/transparency/${item.id}`}
      className="block rounded-[24px] border border-white/40 bg-white/60 p-4 transition hover:bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-[var(--ink-strong)]">
          {item.appName} {item.appVersion}
        </p>
        <div className="flex flex-wrap gap-2">
          {item.demo ? <Badge variant="muted">Sample</Badge> : null}
          {item.overdue ? <Badge>Overdue</Badge> : null}
          <Badge variant={item.status === "approved" ? "success" : "default"}>
            {statusLabels[item.status]}
          </Badge>
        </div>
      </div>
      <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
        {item.events.findLast((event) => event.statement)?.statement}
      </p>
      <p className="mt-2 text-xs text-[var(--ink-soft)]">
        {item.id}, updated {formatUtc(item.updatedAt)}
      </p>
    </Link>
  );
}
