import { createHash } from "node:crypto";

import { z } from "zod";

export const genesisHash = "0".repeat(64);

export const eventTypes = [
  "REVIEW_SUBMITTED",
  "REVIEW_STARTED",
  "REVIEW_APPROVED",
  "REVIEW_REJECTED",
  "REMOVAL_NOTICED",
  "REMOVAL_WITHDRAWN",
  "APP_REMOVED",
  "APPEAL_FILED",
  "APPEAL_GRANTED",
  "APPEAL_DENIED",
] as const;

export type EventType = (typeof eventTypes)[number];

export const eventBodySchema = z.object({
  v: z.literal(1),
  seq: z.number().int().positive(),
  caseId: z.string(),
  type: z.enum(eventTypes),
  at: z.iso.datetime(),
  actor: z.object({ role: z.enum(["operator", "developer"]), id: z.string() }),
  appSlug: z.string(),
  appVersion: z.string(),
  policyVersion: z.string(),
  ruleIds: z.array(z.string()),
  statement: z.string(),
  /** Deadline for the next step: decision due date, or the date a removal may take effect. */
  dueAt: z.iso.datetime().nullable(),
  emergency: z.boolean(),
  /** True for sample data. Sample entries must never be presented as real decisions. */
  demo: z.boolean(),
});

export type EventBody = z.infer<typeof eventBodySchema>;

/**
 * `body` is the exact JSON string that was hashed. Verifiers hash the string as received
 * and only then parse it, so no canonical JSON format is needed across languages.
 */
export type LogEntry = {
  seq: number;
  body: string;
  previousHash: string;
  hash: string;
};

export function hashEntry(previousHash: string, body: string) {
  return createHash("sha256").update(`${previousHash}\n${body}`, "utf8").digest("hex");
}

export function parseBody(entry: LogEntry): EventBody {
  return eventBodySchema.parse(JSON.parse(entry.body));
}

export type ChainResult =
  | { valid: true; size: number; headHash: string }
  | { valid: false; brokenAtSeq: number; reason: string };

/** Verifies a complete log, starting from the genesis hash. */
export function verifyChain(entries: LogEntry[]): ChainResult {
  let previousHash = genesisHash;

  for (const [index, entry] of entries.entries()) {
    const expectedSeq = index + 1;
    const fail = (reason: string): ChainResult => ({
      valid: false,
      brokenAtSeq: expectedSeq,
      reason,
    });

    if (entry.seq !== expectedSeq) return fail("Entry is missing or out of order.");
    if (entry.previousHash !== previousHash) return fail("Link to the previous entry is broken.");
    if (hashEntry(previousHash, entry.body) !== entry.hash) return fail("Entry content was changed.");

    try {
      if (parseBody(entry).seq !== entry.seq) return fail("Entry number does not match its content.");
    } catch {
      return fail("Entry content is not readable.");
    }

    previousHash = entry.hash;
  }

  return { valid: true, size: entries.length, headHash: previousHash };
}
