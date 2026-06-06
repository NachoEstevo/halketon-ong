import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createKapsoCustomer,
  createKapsoPhoneWebhook,
  createKapsoSetupLink,
  mapKapsoSetupFailure
} from "@/lib/services/kapso-platform";

const env = {
  KAPSO_API_KEY: "kapso-key",
  NEXT_PUBLIC_APP_URL: "https://traza.example.org"
};

describe("Kapso Platform client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates customers using the platform API", async () => {
    const fetchMock = mockFetch({ data: { id: "customer-1" } });

    await expect(
      createKapsoCustomer(
        { organizationId: "org_demo", name: "Traza Demo" },
        { env, fetch: fetchMock }
      )
    ).resolves.toEqual({ id: "customer-1" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.kapso.ai/platform/v1/customers",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "X-API-Key": "kapso-key" }),
        body: JSON.stringify({
          customer: {
            name: "Traza Demo",
            external_customer_id: "org_demo"
          }
        })
      })
    );
  });

  it("creates setup links with redirects and connection mode", async () => {
    const fetchMock = mockFetch({
      data: {
        id: "setup-1",
        url: "https://app.kapso.ai/whatsapp/setup/test",
        expires_at: "2026-07-06T00:00:00Z"
      }
    });

    await createKapsoSetupLink(
      { customerId: "customer-1", mode: "existing_number" },
      { env, fetch: fetchMock }
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.kapso.ai/platform/v1/customers/customer-1/setup_links",
      expect.objectContaining({
        body: JSON.stringify({
          setup_link: {
            success_redirect_url:
              "https://traza.example.org/onboarding/whatsapp/success",
            failure_redirect_url:
              "https://traza.example.org/onboarding/whatsapp/failed",
            allowed_connection_types: ["coexistence"]
          }
        })
      })
    );

    await createKapsoSetupLink(
      { customerId: "customer-1", mode: "provision_new" },
      { env, fetch: fetchMock }
    );

    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://api.kapso.ai/platform/v1/customers/customer-1/setup_links",
      expect.objectContaining({
        body: JSON.stringify({
          setup_link: {
            success_redirect_url:
              "https://traza.example.org/onboarding/whatsapp/success",
            failure_redirect_url:
              "https://traza.example.org/onboarding/whatsapp/failed",
            allowed_connection_types: ["dedicated"],
            provision_phone_number: true
          }
        })
      })
    );
  });

  it("creates phone-number webhooks for inbound messages", async () => {
    const fetchMock = mockFetch({ data: { id: "webhook-1" } });

    await expect(
      createKapsoPhoneWebhook(
        {
          phoneNumberId: "phone-1",
          url: "https://traza.example.org/api/webhooks/kapso",
          secret: "webhook-secret"
        },
        { env, fetch: fetchMock }
      )
    ).resolves.toEqual({ id: "webhook-1" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.kapso.ai/platform/v1/whatsapp/phone_numbers/phone-1/webhooks",
      expect.objectContaining({
        body: JSON.stringify({
          whatsapp_webhook: {
            kind: "kapso",
            url: "https://traza.example.org/api/webhooks/kapso",
            events: ["whatsapp.message.received"],
            secret_key: "webhook-secret"
          }
        })
      })
    );
  });

  it("maps setup failures to coordinator-friendly copy", () => {
    expect(mapKapsoSetupFailure("phone_verification_failed")).toBe(
      "No se pudo verificar el telefono. Te ayudamos a resolverlo."
    );
    expect(mapKapsoSetupFailure("link_expired")).toBe(
      "El link vencio. Generamos uno nuevo."
    );
  });
});

function mockFetch(body: unknown) {
  return vi.fn(async () => ({
    ok: true,
    json: async () => body
  })) as unknown as typeof fetch;
}
