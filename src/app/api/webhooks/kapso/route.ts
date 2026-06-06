import { NextResponse } from "next/server";

import { getAppEnv } from "@/lib/config/env";
import {
  parseKapsoInboundMessages,
  verifyKapsoWebhookSignature
} from "@/lib/services/kapso-provider";
import { processInboundMessage } from "@/lib/use-cases/process-inbound-message";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const metaSignatureHeader =
    request.headers.get("x-hub-signature-256") ?? undefined;
  const kapsoSignatureHeader =
    request.headers.get("x-webhook-signature") ?? undefined;

  if (
    !verifyKapsoWebhookSignature(rawBody, {
      kapsoSignatureHeader,
      metaSignatureHeader
    })
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const env = getAppEnv();
  const payload = JSON.parse(rawBody) as unknown;
  const messages = parseKapsoInboundMessages({
    organizationId: env.DEMO_ORGANIZATION_ID,
    payload
  });

  const results = await Promise.all(
    messages.map((message) => processInboundMessage(message))
  );

  return NextResponse.json({
    processed: results.length,
    reportIds: results.flatMap((result) => result.reportIds)
  });
}
