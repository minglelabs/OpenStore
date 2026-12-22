import { NextResponse } from "next/server";

import { demoEnabled } from "@/lib/demo";

export function proxy() {
  return demoEnabled ? NextResponse.next() : new NextResponse("Not found", { status: 404 });
}

/** Demo-only surfaces. The tRPC API can change demo state without signing in. */
export const config = {
  matcher: [
    "/today/:path*",
    "/discover/:path*",
    "/charts/:path*",
    "/search/:path*",
    "/library/:path*",
    "/account/:path*",
    "/checkout/:path*",
    "/categories/:path*",
    "/collections/:path*",
    "/developers/:path*",
    "/api/trpc/:path*",
  ],
};
