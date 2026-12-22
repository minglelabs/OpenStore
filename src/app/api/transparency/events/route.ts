import { resolveActor } from "@/server/transparency/auth";
import { TransparencyRuleError } from "@/server/transparency/cases";
import { commandSchema } from "@/server/transparency/command-schema";
import { appendEvent } from "@/server/transparency/store";

/** Records one event. Requires `Authorization: Bearer <actor key>`. */
export async function POST(request: Request) {
  const actor = resolveActor(
    request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1],
  );

  if (!actor) return Response.json({ error: "Unknown actor key." }, { status: 401 });

  const command = commandSchema.safeParse(await request.json().catch(() => null));

  if (!command.success) {
    return Response.json(
      { error: "Invalid request.", issues: command.error.issues },
      { status: 400 },
    );
  }

  try {
    return Response.json(await appendEvent({ actor, command: command.data }), { status: 201 });
  } catch (error) {
    if (error instanceof TransparencyRuleError) {
      return Response.json({ error: error.message }, { status: 422 });
    }

    throw error;
  }
}
