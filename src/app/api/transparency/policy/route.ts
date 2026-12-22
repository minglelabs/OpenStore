import { getPolicySnapshot } from "@/server/transparency/policy";

export function GET() {
  return Response.json(getPolicySnapshot());
}
