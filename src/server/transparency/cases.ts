import type { EventBody, EventType } from "@/server/transparency/log";
import {
  getPolicyRule,
  policyTimings,
  policyVersion,
} from "@/server/transparency/policy";

export type Actor = { role: "operator" | "developer"; id: string };
export type CaseKind = "review" | "removal";
export type CaseStatus =
  | "submitted"
  | "in_review"
  | "approved"
  | "rejected"
  | "noticed"
  | "removed"
  | "withdrawn"
  | "reinstated"
  | "appealed";

export type TransparencyCase = {
  id: string;
  kind: CaseKind;
  appSlug: string;
  appVersion: string;
  status: CaseStatus;
  /** Where the case returns to when an appeal is denied. */
  statusBeforeAppeal: CaseStatus | null;
  appealUsed: boolean;
  emergency: boolean;
  demo: boolean;
  openedAt: string;
  updatedAt: string;
  /** When the store owes a decision. Null when the store owes nothing. */
  decisionDueAt: string | null;
  /** The earliest date a noticed removal may take effect. */
  removalEffectiveAt: string | null;
  events: EventBody[];
};

export type Command = {
  type: EventType;
  /** Required for every type that does not open a new case. */
  caseId?: string;
  /** Required for types that open a new case. */
  appSlug?: string;
  appVersion?: string;
  ruleIds?: string[];
  statement: string;
  emergency?: boolean;
};

export class TransparencyRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransparencyRuleError";
  }
}

const hourMs = 60 * 60 * 1000;
const dayMs = 24 * hourMs;
const minDecisionStatementLength = 20;
const maxStatementLength = 4_000;

const openingTypes: EventType[] = ["REVIEW_SUBMITTED", "REMOVAL_NOTICED"];
const developerTypes: EventType[] = ["REVIEW_SUBMITTED", "APPEAL_FILED"];
const ruleRequiredTypes: EventType[] = ["REVIEW_REJECTED", "REMOVAL_NOTICED"];

const allowedFrom: Partial<Record<EventType, CaseStatus[]>> = {
  REVIEW_STARTED: ["submitted"],
  REVIEW_APPROVED: ["in_review"],
  REVIEW_REJECTED: ["in_review"],
  APP_REMOVED: ["noticed"],
  REMOVAL_WITHDRAWN: ["noticed"],
  APPEAL_FILED: ["rejected", "noticed", "removed"],
  APPEAL_GRANTED: ["appealed"],
  APPEAL_DENIED: ["appealed"],
};

function applyEvent(current: TransparencyCase | undefined, event: EventBody): TransparencyCase {
  if (!current) {
    const isReview = event.type === "REVIEW_SUBMITTED";

    return {
      id: event.caseId,
      kind: isReview ? "review" : "removal",
      appSlug: event.appSlug,
      appVersion: event.appVersion,
      status: isReview ? "submitted" : "noticed",
      statusBeforeAppeal: null,
      appealUsed: false,
      emergency: event.emergency,
      demo: event.demo,
      openedAt: event.at,
      updatedAt: event.at,
      decisionDueAt: isReview ? event.dueAt : null,
      removalEffectiveAt: isReview ? null : event.dueAt,
      events: [event],
    };
  }

  const next: TransparencyCase = {
    ...current,
    updatedAt: event.at,
    events: [...current.events, event],
  };

  switch (event.type) {
    case "REVIEW_STARTED":
      next.status = "in_review";
      break;
    case "REVIEW_APPROVED":
      next.status = "approved";
      next.decisionDueAt = null;
      break;
    case "REVIEW_REJECTED":
      next.status = "rejected";
      next.decisionDueAt = null;
      break;
    case "APP_REMOVED":
      next.status = "removed";
      break;
    case "REMOVAL_WITHDRAWN":
      next.status = "withdrawn";
      break;
    case "APPEAL_FILED":
      next.statusBeforeAppeal = current.status;
      next.status = "appealed";
      next.appealUsed = true;
      next.decisionDueAt = event.dueAt;
      break;
    case "APPEAL_GRANTED":
      next.decisionDueAt = null;
      next.status =
        current.kind === "review"
          ? "approved"
          : current.statusBeforeAppeal === "removed"
            ? "reinstated"
            : "withdrawn";
      break;
    case "APPEAL_DENIED":
      next.decisionDueAt = null;
      next.status = current.statusBeforeAppeal ?? current.status;
      break;
  }

  return next;
}

/** Rebuilds every case from the log. The log is the only source of truth. */
export function projectCases(events: EventBody[]): TransparencyCase[] {
  const cases = new Map<string, TransparencyCase>();

  for (const event of events) {
    cases.set(event.caseId, applyEvent(cases.get(event.caseId), event));
  }

  return [...cases.values()];
}

export function isRemovalInForce(item: TransparencyCase) {
  return (
    item.kind === "removal" &&
    (item.status === "removed" ||
      (item.status === "appealed" && item.statusBeforeAppeal === "removed"))
  );
}

export function isOverdue(item: TransparencyCase, now: Date) {
  return item.decisionDueAt !== null && new Date(item.decisionDueAt) < now;
}

function assertThat(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TransparencyRuleError(message);
}

/**
 * Checks a command against store policy and returns the event to append.
 * `history` must hold every existing event for the app.
 */
export function decide(input: {
  command: Command;
  actor: Actor;
  history: EventBody[];
  seq: number;
  now: Date;
  demo?: boolean;
}): EventBody {
  const { command, actor, history, seq, now } = input;
  const statement = command.statement.trim();
  const ruleIds = [...new Set(command.ruleIds ?? [])];
  const emergency = command.emergency ?? false;
  const cases = projectCases(history);
  const isOpening = openingTypes.includes(command.type);

  assertThat(
    actor.role === (developerTypes.includes(command.type) ? "developer" : "operator"),
    `A ${actor.role} cannot record ${command.type}.`,
  );
  assertThat(statement.length <= maxStatementLength, "The public statement is too long.");
  assertThat(
    command.type === "REVIEW_STARTED" || statement.length >= minDecisionStatementLength,
    `A public statement of at least ${minDecisionStatementLength} characters is required.`,
  );

  for (const id of ruleIds) assertThat(getPolicyRule(id), `Unknown policy rule: ${id}.`);

  assertThat(
    !ruleRequiredTypes.includes(command.type) || ruleIds.length > 0,
    "This decision must cite at least one policy rule.",
  );
  assertThat(
    !emergency || command.type === "REMOVAL_NOTICED",
    "Only a removal notice can be marked as an emergency.",
  );

  const base = {
    v: 1 as const,
    seq,
    type: command.type,
    at: now.toISOString(),
    actor: { role: actor.role, id: actor.id },
    policyVersion,
    ruleIds,
    statement,
    emergency,
    demo: input.demo ?? false,
  };

  if (isOpening) {
    assertThat(command.appSlug, "An app is required.");
    assertThat(command.appVersion, "An app version is required.");
    const { appSlug, appVersion } = command;

    if (command.type === "REVIEW_SUBMITTED") {
      assertThat(
        !cases.some(
          (item) =>
            item.kind === "review" &&
            item.appVersion === appVersion &&
            ["submitted", "in_review", "appealed", "approved"].includes(item.status),
        ),
        "This version already has an open or approved review.",
      );
    } else {
      assertThat(
        !cases.some(
          (item) =>
            item.kind === "removal" && ["noticed", "removed", "appealed"].includes(item.status),
        ),
        "This app already has an active removal case.",
      );
      assertThat(
        !emergency || ruleIds.some((id) => getPolicyRule(id)?.emergencyEligible),
        "None of the cited rules allows an emergency removal.",
      );
    }

    const isReview = command.type === "REVIEW_SUBMITTED";
    const waitMs = isReview
      ? policyTimings.reviewHours * hourMs
      : emergency
        ? 0
        : policyTimings.removalNoticeDays * dayMs;

    return {
      ...base,
      caseId: `${isReview ? "REV" : "REM"}-${now.getUTCFullYear()}-${String(seq).padStart(5, "0")}`,
      appSlug,
      appVersion,
      dueAt: new Date(now.getTime() + waitMs).toISOString(),
    };
  }

  const current = cases.find((item) => item.id === command.caseId);
  assertThat(current, "Case not found.");
  assertThat(
    allowedFrom[command.type]?.includes(current.status),
    `${command.type} is not allowed while the case is "${current.status}".`,
  );

  if (command.type === "APP_REMOVED") {
    assertThat(
      current.removalEffectiveAt && new Date(current.removalEffectiveAt) <= now,
      `The notice period runs until ${current.removalEffectiveAt}.`,
    );
  }

  if (command.type === "APPEAL_FILED") {
    assertThat(!current.appealUsed, "This case was already appealed once.");
  }

  if (command.type === "APPEAL_GRANTED" || command.type === "APPEAL_DENIED") {
    assertThat(
      !current.events.some(
        (event) => event.actor.role === "operator" && event.actor.id === actor.id,
      ),
      "An operator who already worked on this case cannot decide its appeal.",
    );
  }

  return {
    ...base,
    caseId: current.id,
    appSlug: current.appSlug,
    appVersion: current.appVersion,
    dueAt:
      command.type === "APPEAL_FILED"
        ? new Date(now.getTime() + policyTimings.appealDays * dayMs).toISOString()
        : null,
  };
}

export function computeStats(cases: TransparencyCase[], now: Date) {
  const reviews = cases.filter((item) => item.kind === "review");
  const decisions = reviews.flatMap((item) => {
    const decision = item.events.find(
      (event) => event.type === "REVIEW_APPROVED" || event.type === "REVIEW_REJECTED",
    );
    return decision
      ? [
          {
            approved: decision.type === "REVIEW_APPROVED",
            hours:
              (new Date(decision.at).getTime() - new Date(item.openedAt).getTime()) / hourMs,
          },
        ]
      : [];
  });
  const hours = decisions.map((item) => item.hours).sort((a, b) => a - b);
  const middle = Math.floor(hours.length / 2);
  const median =
    hours.length === 0
      ? null
      : hours.length % 2
        ? hours[middle]
        : (hours[middle - 1] + hours[middle]) / 2;
  const countEvents = (type: EventType) =>
    cases.reduce(
      (total, item) => total + item.events.filter((event) => event.type === type).length,
      0,
    );

  return {
    reviewsDecided: decisions.length,
    /** First decisions only. Reversals show up in `appealsGranted`. */
    reviewsApproved: decisions.filter((item) => item.approved).length,
    medianReviewHours: median === null ? null : Math.round(median * 10) / 10,
    removalNotices: countEvents("REMOVAL_NOTICED"),
    appsRemoved: countEvents("APP_REMOVED"),
    removalsInForce: cases.filter(isRemovalInForce).length,
    appealsFiled: countEvents("APPEAL_FILED"),
    appealsGranted: countEvents("APPEAL_GRANTED"),
    appealsDenied: countEvents("APPEAL_DENIED"),
    overdue: cases.filter((item) => isOverdue(item, now)).length,
  };
}
