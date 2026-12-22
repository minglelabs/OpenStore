"use server";

import { revalidatePath } from "next/cache";

import { resolveActor } from "@/server/transparency/auth";
import { TransparencyRuleError } from "@/server/transparency/cases";
import { commandSchema } from "@/server/transparency/command-schema";
import { parseBody } from "@/server/transparency/log";
import { appendEvent } from "@/server/transparency/store";

export type RecordState = { ok: boolean; message: string; caseId?: string } | null;

export async function recordTransparencyEvent(
  _previous: RecordState,
  formData: FormData,
): Promise<RecordState> {
  const text = (name: string) => String(formData.get(name) ?? "").trim() || undefined;
  const actor = resolveActor(text("actorKey"));

  if (!actor) return { ok: false, message: "This actor key is not recognized." };

  const command = commandSchema.safeParse({
    type: text("type"),
    caseId: text("caseId"),
    appSlug: text("appSlug"),
    appVersion: text("appVersion"),
    ruleIds: formData.getAll("ruleIds").map(String),
    statement: text("statement"),
    emergency: formData.get("emergency") === "on",
  });

  if (!command.success) return { ok: false, message: "Some fields are missing or invalid." };

  try {
    const event = parseBody(await appendEvent({ actor, command: command.data }));
    revalidatePath("/", "layout");
    return { ok: true, message: `Published as log entry ${event.seq}.`, caseId: event.caseId };
  } catch (error) {
    if (error instanceof TransparencyRuleError) return { ok: false, message: error.message };
    throw error;
  }
}
