import { NextResponse } from "next/server";

import { handleKapsoSetupFailure } from "@/lib/use-cases/handle-kapso-onboarding-callback";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const result = await handleKapsoSetupFailure(url.searchParams);
  const nextUrl = new URL("/onboarding", url.origin);

  nextUrl.searchParams.set("whatsapp", result.ok ? "failed" : "unmatched");
  return NextResponse.redirect(nextUrl);
}
