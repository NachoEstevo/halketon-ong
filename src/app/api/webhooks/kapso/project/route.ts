import { NextResponse } from "next/server";

import { verifyKapsoWebhookSignature } from "@/lib/services/kapso-provider";
import { handleKapsoProjectPhoneCreated } from "@/lib/use-cases/handle-kapso-onboarding-callback";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const kapsoSignatureHeader =
    request.headers.get("x-webhook-signature") ?? undefined;

  if (!verifyKapsoWebhookSignature(rawBody, { kapsoSignatureHeader })) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const result = await handleKapsoProjectPhoneCreated(JSON.parse(rawBody));

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 202 });
  }

  return NextResponse.json({
    ok: true,
    organizationId: result.organizationId
  });
}
