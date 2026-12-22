import { getTransparencyReport } from "@/server/transparency/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getTransparencyReport());
}
