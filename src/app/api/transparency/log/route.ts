import { z } from "zod";

import { getLogPage } from "@/server/transparency/store";

const querySchema = z.object({
  after: z.coerce.number().int().min(0).max(2_147_483_647).default(0),
  limit: z.coerce.number().int().min(1).max(500).default(500),
});

export async function GET(request: Request) {
  const query = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );

  if (!query.success) {
    return Response.json({ error: "Invalid after or limit." }, { status: 400 });
  }

  return Response.json(await getLogPage(query.data));
}
