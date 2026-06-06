import { describe, expect, it } from "vitest";

import { saveOnboardingStep } from "@/lib/use-cases/save-onboarding-step";

describe("saveOnboardingStep", () => {
  it("creates an organization and onboarding session for step 1", async () => {
    const repository = fakeRepository();

    const result = await saveOnboardingStep(
      {
        step: 1,
        payload: {
          organizationName: "Fundacion Puentes",
          country: "AR",
          timezone: "America/Argentina/Buenos_Aires",
          ownerName: "Ana",
          ownerEmail: "ANA@example.org",
          privacyAcknowledged: true
        }
      },
      { repository }
    );

    expect(result.ok).toBe(true);
    expect(repository.calls).toContainEqual([
      "createOrganizationWithSession",
      {
        organizationId: "org_fundacion_puentes",
        organizationName: "Fundacion Puentes",
        ownerName: "Ana",
        ownerEmail: "ana@example.org",
        country: "AR",
        timezone: "America/Argentina/Buenos_Aires"
      }
    ]);
  });

  it("stores WhatsApp support mode as a support blocker", async () => {
    const repository = fakeRepository();

    const result = await saveOnboardingStep(
      {
        step: 2,
        organizationId: "org_demo",
        payload: {
          setupMode: "support",
          displayName: "Traza Demo",
          country: "AR"
        }
      },
      { repository }
    );

    expect(result.ok).toBe(true);
    expect(repository.calls).toContainEqual([
      "upsertWhatsAppConnection",
      {
        organizationId: "org_demo",
        setupMode: "support",
        status: "blocked_support",
        lastErrorCode: "support_requested",
        lastErrorMessage: "Necesita ayuda para elegir el tipo de conexion."
      }
    ]);
    expect(repository.calls).toContainEqual([
      "markSupportBlocked",
      "org_demo",
      "Necesita ayuda para elegir el tipo de conexion.",
      "Traza"
    ]);
  });

  it("creates a Kapso customer and setup link for self-serve WhatsApp setup", async () => {
    const repository = fakeRepository();
    const kapsoPlatform = {
      calls: [] as unknown[],
      async createCustomer(input: unknown) {
        this.calls.push(["createCustomer", input]);
        return { id: "customer-1" };
      },
      async createSetupLink(input: unknown) {
        this.calls.push(["createSetupLink", input]);
        return {
          id: "setup-1",
          url: "https://app.kapso.ai/whatsapp/setup/test",
          expiresAt: "2026-07-06T00:00:00.000Z"
        };
      }
    };

    await saveOnboardingStep(
      {
        step: 2,
        organizationId: "org_demo",
        payload: {
          setupMode: "existing_number",
          displayName: "Traza Demo",
          country: "AR",
          currentWhatsAppNumber: "+54 9 11 1234-5678"
        }
      },
      { repository, kapsoPlatform }
    );

    expect(kapsoPlatform.calls).toEqual([
      [
        "createCustomer",
        { organizationId: "org_demo", name: "Traza Demo" }
      ],
      [
        "createSetupLink",
        { customerId: "customer-1", mode: "existing_number" }
      ]
    ]);
    expect(repository.calls).toContainEqual([
      "upsertWhatsAppConnection",
      {
        organizationId: "org_demo",
        setupMode: "existing_number",
        status: "setup_link_created",
        kapsoCustomerId: "customer-1",
        setupLinkId: "setup-1",
        setupLinkUrl: "https://app.kapso.ai/whatsapp/setup/test",
        setupLinkExpiresAt: "2026-07-06T00:00:00.000Z"
      }
    ]);
  });

  it("saves programs and locations after validation", async () => {
    const repository = fakeRepository();

    await saveOnboardingStep(
      {
        step: 4,
        organizationId: "org_demo",
        payload: {
          programs: ["Alimentos", "alimentos"],
          locations: ["Moreno"],
          worksWithoutFixedLocation: false
        }
      },
      { repository }
    );

    expect(repository.calls).toContainEqual([
      "saveOrganizationSettings",
      "org_demo",
      {
        programs: ["Alimentos"],
        locations: ["Moreno"],
        works_without_fixed_location: false
      }
    ]);
  });

  it("dedupes contacts by normalized phone before saving", async () => {
    const repository = fakeRepository();

    await saveOnboardingStep(
      {
        step: 5,
        organizationId: "org_demo",
        payload: {
          contacts: [
            { name: "Ana", phone: "+54 9 11 1234-5678", role: "volunteer" },
            { name: "Ana duplicada", phone: "5491112345678", role: "staff" }
          ]
        }
      },
      { repository }
    );

    expect(repository.calls).toContainEqual([
      "upsertContacts",
      "org_demo",
      [{ name: "Ana", phone: "5491112345678", role: "volunteer" }]
    ]);
    expect(repository.calls).toContainEqual(["markStepComplete", "org_demo", 5, 6]);
  });
});

function fakeRepository() {
  const calls: unknown[] = [];
  return {
    calls,
    async createOrganizationWithSession(input: unknown) {
      calls.push(["createOrganizationWithSession", input]);
      return { id: "session-1" };
    },
    async upsertWhatsAppConnection(input: unknown) {
      calls.push(["upsertWhatsAppConnection", input]);
      return { id: "connection-1" };
    },
    async markSupportBlocked(
      organizationId: string,
      reason: string,
      owner: string
    ) {
      calls.push(["markSupportBlocked", organizationId, reason, owner]);
      return { id: "session-1" };
    },
    async saveOrganizationSettings(organizationId: string, settings: unknown) {
      calls.push(["saveOrganizationSettings", organizationId, settings]);
      return { id: "session-1" };
    },
    async upsertContacts(organizationId: string, contacts: unknown) {
      calls.push(["upsertContacts", organizationId, contacts]);
      return [];
    },
    async markStepComplete(organizationId: string, step: number, nextStep: number) {
      calls.push(["markStepComplete", organizationId, step, nextStep]);
      return { id: "session-1" };
    }
  };
}
