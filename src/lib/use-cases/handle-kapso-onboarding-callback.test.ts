import { describe, expect, it } from "vitest";

import {
  handleKapsoProjectPhoneCreated,
  handleKapsoSetupFailure,
  handleKapsoSetupSuccess
} from "@/lib/use-cases/handle-kapso-onboarding-callback";

describe("Kapso onboarding callbacks", () => {
  it("marks WhatsApp connected from setup success params", async () => {
    const repository = fakeRepository();

    await expect(
      handleKapsoSetupSuccess(
        new URLSearchParams({
          setup_link_id: "setup-1",
          phone_number_id: "phone-1",
          business_account_id: "waba-1",
          display_phone_number: "%2B5491111111111"
        }),
        { repository }
      )
    ).resolves.toEqual({ ok: true, organizationId: "org_demo" });

    expect(repository.calls).toContainEqual([
      "recordWhatsAppConnected",
      {
        organizationId: "org_demo",
        setupLinkId: "setup-1",
        phoneNumberId: "phone-1",
        businessAccountId: "waba-1",
        displayPhoneNumber: "+5491111111111"
      }
    ]);
    expect(repository.calls).toContainEqual(["markReadyToTest", "org_demo"]);
  });

  it("stores setup failure as a support blocker", async () => {
    const repository = fakeRepository();

    await handleKapsoSetupFailure(
      new URLSearchParams({
        setup_link_id: "setup-1",
        error_code: "phone_verification_failed"
      }),
      { repository }
    );

    expect(repository.calls).toContainEqual([
      "upsertWhatsAppConnection",
      {
        organizationId: "org_demo",
        setupMode: "support",
        status: "failed",
        setupLinkId: "setup-1",
        lastErrorCode: "phone_verification_failed",
        lastErrorMessage: "No se pudo verificar el telefono. Te ayudamos a resolverlo."
      }
    ]);
  });

  it("marks project phone-created webhooks connected by customer id", async () => {
    const repository = fakeRepository();

    await expect(
      handleKapsoProjectPhoneCreated(
        {
          event: "whatsapp.phone_number.created",
          data: {
            phone_number_id: "phone-1",
            customer: { id: "customer-1" },
            display_phone_number: "+5491111111111"
          }
        },
        { repository }
      )
    ).resolves.toEqual({ ok: true, organizationId: "org_demo" });

    expect(repository.calls).toContainEqual([
      "recordWhatsAppConnected",
      {
        organizationId: "org_demo",
        phoneNumberId: "phone-1",
        displayPhoneNumber: "+5491111111111"
      }
    ]);
  });
});

function fakeRepository() {
  const calls: unknown[] = [];
  return {
    calls,
    async findOrganizationBySetupLinkId(setupLinkId: string) {
      calls.push(["findOrganizationBySetupLinkId", setupLinkId]);
      return "org_demo";
    },
    async findOrganizationByKapsoCustomerId(customerId: string) {
      calls.push(["findOrganizationByKapsoCustomerId", customerId]);
      return "org_demo";
    },
    async recordWhatsAppConnected(input: unknown) {
      calls.push(["recordWhatsAppConnected", input]);
      return {};
    },
    async upsertWhatsAppConnection(input: unknown) {
      calls.push(["upsertWhatsAppConnection", input]);
      return {};
    },
    async markReadyToTest(organizationId: string) {
      calls.push(["markReadyToTest", organizationId]);
      return {};
    },
    async markSupportBlocked(organizationId: string, reason: string, owner: string) {
      calls.push(["markSupportBlocked", organizationId, reason, owner]);
      return {};
    }
  };
}
