import { prisma } from "@/lib/prisma";
import { getListing } from "@/server/listings";
import {
  computeStats,
  decide,
  isOverdue,
  isRemovalInForce,
  projectCases,
  TransparencyRuleError,
  type Actor,
  type Command,
} from "@/server/transparency/cases";
import {
  genesisHash,
  hashEntry,
  parseBody,
  type LogEntry,
} from "@/server/transparency/log";
import { policyTimings } from "@/server/transparency/policy";

/** Serializes appends across all server processes. */
const appendLockKey = 7_301_001;
const maxPageSize = 500;

export async function appendEvent(input: {
  command: Command;
  actor: Actor;
  now?: Date;
  demo?: boolean;
}): Promise<LogEntry> {
  const { command, actor } = input;

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${appendLockKey}::bigint)`;

    const head = await tx.transparencyEntry.findFirst({ orderBy: { seq: "desc" } });
    const appSlug = command.caseId
      ? (await tx.transparencyEntry.findFirst({ where: { caseId: command.caseId } }))?.appSlug
      : command.appSlug;

    if (!appSlug) {
      throw new TransparencyRuleError(command.caseId ? "Case not found." : "An app is required.");
    }

    const developerId =
      getListing(appSlug)?.developerId ??
      (await tx.app.findUnique({ where: { slug: appSlug }, include: { developer: true } }))
        ?.developer.slug;

    if (!developerId) throw new TransparencyRuleError("App not found.");
    if (actor.role === "developer" && developerId !== actor.id) {
      throw new TransparencyRuleError("Developers can only act on their own apps.");
    }

    const rows = await tx.transparencyEntry.findMany({
      where: { appSlug },
      orderBy: { seq: "asc" },
    });
    const event = decide({
      command,
      actor,
      history: rows.map(parseBody),
      seq: (head?.seq ?? 0) + 1,
      now: input.now ?? new Date(),
      demo: input.demo,
    });
    const body = JSON.stringify(event);
    const previousHash = head?.hash ?? genesisHash;

    return tx.transparencyEntry.create({
      data: {
        seq: event.seq,
        caseId: event.caseId,
        appSlug: event.appSlug,
        body,
        previousHash,
        hash: hashEntry(previousHash, body),
      },
    });
  });
}

export async function getLogPage(input: { after?: number; limit?: number } = {}) {
  const after = input.after ?? 0;
  const limit = Math.min(input.limit ?? maxPageSize, maxPageSize);
  const [rows, head] = await Promise.all([
    prisma.transparencyEntry.findMany({
      where: { seq: { gt: after } },
      orderBy: { seq: "asc" },
      take: limit,
    }),
    prisma.transparencyEntry.findFirst({ orderBy: { seq: "desc" } }),
  ]);

  return {
    entries: rows.map(({ seq, body, previousHash, hash }): LogEntry => ({
      seq,
      body,
      previousHash,
      hash,
    })),
    head: { seq: head?.seq ?? 0, hash: head?.hash ?? genesisHash },
  };
}

async function loadCases(where?: { appSlug?: string; caseId?: string }) {
  const rows = await prisma.transparencyEntry.findMany({ where, orderBy: { seq: "asc" } });
  const cases = projectCases(rows.map(parseBody));
  const apps = await prisma.app.findMany({
    where: { slug: { in: [...new Set(cases.map((item) => item.appSlug))] } },
    select: { slug: true, name: true },
  });
  const names = new Map(apps.map((app) => [app.slug, app.name]));
  const now = new Date();

  return cases
    .map((item) => ({
      ...item,
      appName: getListing(item.appSlug)?.name ?? names.get(item.appSlug) ?? item.appSlug,
      overdue: isOverdue(item, now),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export type PublicCase = Awaited<ReturnType<typeof loadCases>>[number];

export async function getTransparencyReport() {
  const cases = await loadCases();

  return { stats: computeStats(cases, new Date()), timings: policyTimings, cases };
}

export async function getCase(id: string) {
  return (await loadCases({ caseId: id }))[0] ?? null;
}

export async function getAppCases(appSlug: string) {
  return loadCases({ appSlug });
}

export async function getRemovedAppSlugs() {
  return (await loadCases()).filter(isRemovalInForce).map((item) => item.appSlug);
}

/** Blocks new installs and purchases while a removal is in force. */
export async function assertAppAvailable(appSlug: string) {
  const removal = (await getAppCases(appSlug)).find(isRemovalInForce);

  if (removal) {
    throw new TransparencyRuleError(
      `This app was removed from OpenStore. See case ${removal.id} for the public reason.`,
    );
  }
}
