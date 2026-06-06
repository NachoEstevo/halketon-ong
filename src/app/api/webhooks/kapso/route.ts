import { NextResponse } from "next/server";

import { getAppEnv } from "@/lib/config/env";
import { createOnboardingRepository } from "@/lib/persistence/onboarding-repository";
import {
  phoneNumberIdFromKapsoPayload,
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

  const payload = JSON.parse(rawBody) as unknown;
  const phoneNumberId = phoneNumberIdFromKapsoPayload(payload);
  const organizationId = phoneNumberId
    ? await createOnboardingRepository().findOrganizationByPhoneNumberId(
        phoneNumberId
      )
    : getAppEnv().DEMO_ORGANIZATION_ID;

  if (!organizationId) {
    return NextResponse.json(
      { processed: 0, error: "Unknown phone_number_id" },
      { status: 202 }
    );
  }

  const messages = parseKapsoInboundMessages({
    organizationId,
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
