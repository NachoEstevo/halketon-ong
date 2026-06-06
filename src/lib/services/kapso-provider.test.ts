import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

import {
  phoneNumberIdFromKapsoPayload,
  parseKapsoInboundMessages,
  verifyKapsoWebhookSignature
} from "./kapso-provider";

describe("Kapso provider", () => {
  it("verifies Kapso webhook signatures", () => {
    vi.stubEnv("KAPSO_WEBHOOK_SECRET", "webhook-secret");
    const rawBody = JSON.stringify({ ok: true });
    const signature = createHmac("sha256", "webhook-secret")
      .update(rawBody)
      .digest("hex");

    expect(
      verifyKapsoWebhookSignature(rawBody, {
        kapsoSignatureHeader: signature
      })
    ).toBe(true);
  });

  it("keeps supporting Meta x-hub signatures", () => {
    vi.stubEnv("KAPSO_WEBHOOK_SECRET", "webhook-secret");
    const rawBody = JSON.stringify({ ok: true });
    const signature =
      "sha256=" +
      createHmac("sha256", "webhook-secret").update(rawBody).digest("hex");

    expect(verifyKapsoWebhookSignature(rawBody, signature)).toBe(true);
  });

  it("parses text webhooks into inbound messages", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "phone_123" },
                contacts: [
                  {
                    wa_id: "5491111111111",
                    profile: { name: "Maria" }
                  }
                ],
                messages: [
                  {
                    from: "5491111111111",
                    id: "wamid_123",
                    timestamp: "1780690200",
                    type: "text",
                    text: { body: "Terminamos la jornada en San Martin" }
                  }
                ]
              },
              field: "messages"
            }
          ]
        }
      ]
    };
    const messages = parseKapsoInboundMessages({
      organizationId: "org_demo",
      payload
    });

    expect(messages[0]).toMatchObject({
      provider: "kapso",
      providerMessageId: "wamid_123",
      senderPhone: "5491111111111",
      messageType: "text",
      text: "Terminamos la jornada en San Martin"
    });
    expect(phoneNumberIdFromKapsoPayload(payload)).toBe("phone_123");
  });

  it("keeps business scoped user ids when phone is absent", () => {
    const messages = parseKapsoInboundMessages({
      organizationId: "org_demo",
      payload: {
        entry: [
          {
            changes: [
              {
                value: {
                  messages: [
                    {
                      id: "wamid_456",
                      timestamp: "1780690200",
                      type: "text",
                      text: { body: "Parte sin telefono" },
                      kapso: { phoneNumber: "business_scoped_user_456" }
                    }
                  ]
                }
              }
            ]
          }
        ]
      }
    });

    expect(messages[0]).toMatchObject({
      senderPhone: null,
      senderExternalId: "business_scoped_user_456"
    });
  });

  it("parses audio media ids", () => {
    const messages = parseKapsoInboundMessages({
      organizationId: "org_demo",
      payload: {
        entry: [
          {
            changes: [
              {
                value: {
                  messages: [
                    {
                      from: "5491111111111",
                      id: "wamid_audio",
                      timestamp: "1780690200",
                      type: "audio",
                      audio: { id: "media_123" }
                    }
                  ]
                }
              }
            ]
          }
        ]
      }
    });

    expect(messages[0]).toMatchObject({
      messageType: "audio",
      mediaId: "media_123"
    });
  });
});
