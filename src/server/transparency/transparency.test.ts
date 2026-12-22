import { describe, expect, it } from "vitest";

import { resolveActor } from "@/server/transparency/auth";
import {
  computeStats,
  decide,
  isOverdue,
  isRemovalInForce,
  projectCases,
  type Actor,
  type Command,
} from "@/server/transparency/cases";
import {
  genesisHash,
  hashEntry,
  verifyChain,
  type EventBody,
  type LogEntry,
} from "@/server/transparency/log";

const developer: Actor = { role: "developer", id: "northstar-labs" };
const first: Actor = { role: "operator", id: "reviewer-01" };
const second: Actor = { role: "operator", id: "reviewer-02" };
const statement = "A public reason that is long enough to be useful.";
const start = new Date("2026-12-01T00:00:00.000Z");
const at = (hours: number) => new Date(start.getTime() + hours * 60 * 60 * 1000);

function session() {
  const events: EventBody[] = [];

  return {
    events,
    run(actor: Actor, command: Partial<Command> & Pick<Command, "type">, hours = 0) {
      const event = decide({
        actor,
        command: {
          statement,
          appSlug: "northstar-notes",
          appVersion: "2.4.1",
          caseId: events[0]?.caseId,
          ...command,
        },
        history: events,
        seq: events.length + 1,
        now: at(hours),
      });
      events.push(event);
      return projectCases(events)[0];
    },
  };
}

function rejectedReview() {
  const log = session();
  log.run(developer, { type: "REVIEW_SUBMITTED" });
  log.run(first, { type: "REVIEW_STARTED" }, 1);
  log.run(first, { type: "REVIEW_REJECTED", ruleIds: ["QUAL-1"] }, 10);
  return log;
}

describe("review and removal rules", () => {
  it("requires a public reason and a rule for a rejection", () => {
    const log = session();
    log.run(developer, { type: "REVIEW_SUBMITTED" });
    log.run(first, { type: "REVIEW_STARTED" });

    expect(() => log.run(first, { type: "REVIEW_REJECTED" })).toThrow(/at least one policy rule/);
    expect(() =>
      log.run(first, { type: "REVIEW_REJECTED", ruleIds: ["QUAL-1"], statement: "no" }),
    ).toThrow(/public statement/);
    expect(() =>
      log.run(first, { type: "REVIEW_REJECTED", ruleIds: ["BECAUSE-1"] }),
    ).toThrow(/Unknown policy rule/);
  });

  it("keeps developers and operators to their own actions", () => {
    const log = session();
    expect(() => log.run(first, { type: "REVIEW_SUBMITTED" })).toThrow(/cannot record/);
    log.run(developer, { type: "REVIEW_SUBMITTED" });
    log.run(first, { type: "REVIEW_STARTED" });
    expect(() => log.run(developer, { type: "REVIEW_APPROVED" })).toThrow(/cannot record/);
  });

  it("needs a different operator for the appeal and allows only one appeal", () => {
    const log = rejectedReview();
    log.run(developer, { type: "APPEAL_FILED" }, 12);

    expect(() => log.run(first, { type: "APPEAL_DENIED" }, 13)).toThrow(/already worked/);
    expect(log.run(second, { type: "APPEAL_DENIED" }, 13).status).toBe("rejected");
    expect(() => log.run(developer, { type: "APPEAL_FILED" }, 14)).toThrow(/already appealed/);
  });

  it("approves the version when the appeal is granted", () => {
    const log = rejectedReview();
    log.run(developer, { type: "APPEAL_FILED" }, 12);
    expect(log.run(second, { type: "APPEAL_GRANTED" }, 13).status).toBe("approved");
  });

  it("enforces the notice period before a removal", () => {
    const log = session();
    log.run(first, { type: "REMOVAL_NOTICED", ruleIds: ["HON-1"] });

    expect(() => log.run(first, { type: "APP_REMOVED" }, 13 * 24)).toThrow(/notice period/);
    expect(isRemovalInForce(log.run(first, { type: "APP_REMOVED" }, 14 * 24))).toBe(true);
  });

  it("pauses a noticed removal during an appeal", () => {
    const log = session();
    log.run(first, { type: "REMOVAL_NOTICED", ruleIds: ["HON-1"] });
    log.run(developer, { type: "APPEAL_FILED" }, 1);
    expect(() => log.run(first, { type: "APP_REMOVED" }, 15 * 24)).toThrow(/not allowed/);
  });

  it("allows an emergency removal only under an emergency rule", () => {
    expect(() =>
      session().run(first, { type: "REMOVAL_NOTICED", ruleIds: ["HON-1"], emergency: true }),
    ).toThrow(/emergency removal/);

    const log = session();
    log.run(first, { type: "REMOVAL_NOTICED", ruleIds: ["SAFE-1"], emergency: true });
    log.run(first, { type: "APP_REMOVED" });
    const appealed = log.run(developer, { type: "APPEAL_FILED" }, 1);
    expect(isRemovalInForce(appealed)).toBe(true);
    const reinstated = log.run(second, { type: "APPEAL_GRANTED" }, 2);
    expect(reinstated.status).toBe("reinstated");
    expect(isRemovalInForce(reinstated)).toBe(false);
  });

  it("counts late decisions and reversals", () => {
    const log = session();
    const open = log.run(developer, { type: "REVIEW_SUBMITTED" });
    expect(isOverdue(open, at(47))).toBe(false);
    expect(isOverdue(open, at(49))).toBe(true);

    const appealed = rejectedReview();
    appealed.run(developer, { type: "APPEAL_FILED" }, 12);
    appealed.run(second, { type: "APPEAL_GRANTED" }, 13);
    expect(computeStats(projectCases(appealed.events), at(20))).toMatchObject({
      reviewsDecided: 1,
      reviewsApproved: 0,
      medianReviewHours: 10,
      appealsGranted: 1,
      overdue: 0,
    });
  });
});

describe("hash chain", () => {
  function chain(): LogEntry[] {
    let previousHash = genesisHash;
    return rejectedReview().events.map((event) => {
      const body = JSON.stringify(event);
      const entry = { seq: event.seq, body, previousHash, hash: hashEntry(previousHash, body) };
      previousHash = entry.hash;
      return entry;
    });
  }

  it("accepts an untouched log", () => {
    const entries = chain();
    expect(verifyChain(entries)).toEqual({ valid: true, size: 3, headHash: entries[2].hash });
  });

  it("detects edits, deletions, and reordering", () => {
    const edited = chain();
    edited[1] = { ...edited[1], body: edited[1].body.replace("reviewer-01", "reviewer-09") };
    expect(verifyChain(edited)).toMatchObject({ valid: false, brokenAtSeq: 2 });

    const [a, b, c] = chain();
    expect(verifyChain([a, c])).toMatchObject({ valid: false, brokenAtSeq: 2 });
    expect(verifyChain([b, a, c])).toMatchObject({ valid: false, brokenAtSeq: 1 });
  });
});

describe("actor keys", () => {
  const key = "k".repeat(32);

  it("resolves a configured key and refuses everything else", () => {
    const config = `operator:reviewer-01:${key},admin:root:${"r".repeat(32)},operator:weak:short`;
    expect(resolveActor(key, config)).toEqual(first);
    expect(resolveActor("x".repeat(32), config)).toBeNull();
    expect(resolveActor("r".repeat(32), config)).toBeNull();
    expect(resolveActor("short", config)).toBeNull();
    expect(resolveActor(key, "")).toBeNull();
  });
});
