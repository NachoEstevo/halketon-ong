import { NextResponse } from "next/server";

import { handleKapsoSetupSuccess } from "@/lib/use-cases/handle-kapso-onboarding-callback";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const result = await handleKapsoSetupSuccess(url.searchParams);
  const nextUrl = new URL("/onboarding", url.origin);

  nextUrl.searchParams.set("whatsapp", result.ok ? "connected" : "unmatched");
  return NextResponse.redirect(nextUrl);
}
