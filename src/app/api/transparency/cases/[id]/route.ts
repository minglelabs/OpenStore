import { getCase } from "@/server/transparency/store";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const item = await getCase((await params).id);

  return item
    ? Response.json(item)
    : Response.json({ error: "Case not found." }, { status: 404 });
}
