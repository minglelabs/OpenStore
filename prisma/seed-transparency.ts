import { prisma } from "../src/lib/prisma";
import type { Command } from "../src/server/transparency/cases";
import { appendEvent } from "../src/server/transparency/store";
import { installLogGuard } from "./log-guard";

type Step = { daysAgo: number; by: string; key: string; command: Command };

// Sample cases for the fictional apps in the demo catalog. Every entry is stored with
// `demo: true`, and every client labels it as sample data.
const steps: Step[] = [
  {
    daysAgo: 40,
    by: "developer:orbit-works",
    key: "glyph",
    command: {
      type: "REVIEW_SUBMITTED",
      appSlug: "glyph-ai",
      appVersion: "1.8.2",
      statement: "Adds cloud summaries for long documents.",
    },
  },
  { daysAgo: 39.6, by: "operator:reviewer-01", key: "glyph", command: { type: "REVIEW_STARTED", statement: "" } },
  {
    daysAgo: 39,
    by: "operator:reviewer-01",
    key: "glyph",
    command: {
      type: "REVIEW_REJECTED",
      ruleIds: ["PRIV-1"],
      statement:
        "The build uploads full documents to a summary service, but the privacy section says processing is on-device. Disclose the upload or make it opt-in, then resubmit.",
    },
  },
  {
    daysAgo: 38,
    by: "operator:reviewer-01",
    key: "arcade",
    command: {
      type: "REMOVAL_NOTICED",
      appSlug: "arcade-lane",
      appVersion: "2.0.0",
      ruleIds: ["HON-1"],
      statement:
        "The listing advertises offline play, but every mode requires a connection. Correct the listing or the build before the notice period ends to keep the app available.",
    },
  },
  {
    daysAgo: 30,
    by: "developer:straybyte",
    key: "drift",
    command: {
      type: "REVIEW_SUBMITTED",
      appSlug: "drift-browser",
      appVersion: "2.8.4",
      statement: "Adds a choice of payment providers for the supporter plan.",
    },
  },
  { daysAgo: 29.8, by: "operator:reviewer-01", key: "drift", command: { type: "REVIEW_STARTED", statement: "" } },
  {
    daysAgo: 29.2,
    by: "operator:reviewer-01",
    key: "drift",
    command: {
      type: "REVIEW_REJECTED",
      ruleIds: ["QUAL-1"],
      statement: "The build closed on launch on the review iPad, so the browser could not be used.",
    },
  },
  {
    daysAgo: 28,
    by: "developer:straybyte",
    key: "drift",
    command: {
      type: "APPEAL_FILED",
      statement:
        "The crash comes from a beta system version on the review device. The build launches on every public release we support.",
    },
  },
  {
    daysAgo: 25,
    by: "operator:reviewer-02",
    key: "drift",
    command: {
      type: "APPEAL_GRANTED",
      statement:
        "Confirmed. The review iPad was running a beta system. The build launches and browses normally on public releases, so the rejection was our mistake.",
    },
  },
  {
    daysAgo: 20,
    by: "operator:reviewer-01",
    key: "arcade",
    command: {
      type: "APP_REMOVED",
      ruleIds: ["HON-1"],
      statement:
        "The notice period ended without a change to the listing or the build. The app returns as soon as either one is corrected or an appeal succeeds.",
    },
  },
  {
    daysAgo: 6,
    by: "developer:northstar-labs",
    key: "notes",
    command: {
      type: "REVIEW_SUBMITTED",
      appSlug: "northstar-notes",
      appVersion: "2.4.1",
      statement: "Improves sync reliability and fixes duplicate notes.",
    },
  },
  { daysAgo: 5.8, by: "operator:reviewer-02", key: "notes", command: { type: "REVIEW_STARTED", statement: "" } },
  {
    daysAgo: 5.3,
    by: "operator:reviewer-02",
    key: "notes",
    command: {
      type: "REVIEW_APPROVED",
      statement: "Launch, sync, and export work as described. The privacy section matches observed traffic.",
    },
  },
  {
    daysAgo: 0.5,
    by: "developer:orbit-works",
    key: "cloud",
    command: {
      type: "REVIEW_SUBMITTED",
      appSlug: "pocket-cloud",
      appVersion: "4.7.0",
      statement: "Adds shared folders with per-person permissions.",
    },
  },
];

async function main() {
  await installLogGuard(prisma);

  if ((await prisma.transparencyEntry.count()) > 0) {
    console.log("The transparency log already has entries. Sample cases were not added.");
    return;
  }

  const caseIds = new Map<string, string>();

  for (const step of steps) {
    const [role, id] = step.by.split(":");
    const entry = await appendEvent({
      actor: { role: role as "operator" | "developer", id },
      command: { ...step.command, caseId: caseIds.get(step.key) },
      now: new Date(Date.now() - step.daysAgo * 24 * 60 * 60 * 1000),
      demo: true,
    });

    caseIds.set(step.key, (JSON.parse(entry.body) as { caseId: string }).caseId);
  }

  console.log(`Added ${steps.length} sample transparency entries.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
