import "server-only";

import type { WhatsAppConnection } from "@/lib/domain/types";
import { createOnboardingRepository } from "@/lib/persistence/onboarding-repository";
import {
  validateContactsStep,
  validateCoordinatorsStep,
  validateOrganizationStep,
  validateProgramsLocationsStep,
  validateWhatsAppStep
} from "@/lib/services/onboarding-validation";
import {
  createKapsoCustomer,
  createKapsoSetupLink
} from "@/lib/services/kapso-platform";

type SaveResult =
  | { ok: true; result: unknown }
  | { ok: false; errors: string[] };

type SaveInput =
  | { step: 1; payload: Parameters<typeof validateOrganizationStep>[0] }
  | {
      step: 2;
      organizationId: string;
      payload: Parameters<typeof validateWhatsAppStep>[0];
    }
  | {
      step: 3;
      organizationId: string;
      payload: Parameters<typeof validateCoordinatorsStep>[0];
    }
  | {
      step: 4;
      organizationId: string;
      payload: Parameters<typeof validateProgramsLocationsStep>[0];
    }
  | {
      step: 5;
      organizationId: string;
      payload: Parameters<typeof validateContactsStep>[0];
    };

interface SaveDependencies {
  repository?: {
    createOrganizationWithSession(input: unknown): Promise<unknown>;
    upsertWhatsAppConnection(input: unknown): Promise<WhatsAppConnection | unknown>;
    markSupportBlocked(
      organizationId: string,
      reason: string,
      owner?: string | null
    ): Promise<unknown>;
    upsertInvites?(
      organizationId: string,
      invites: Array<{ email: string; role: string }>
    ): Promise<unknown>;
    saveOrganizationSettings(
      organizationId: string,
      settings: unknown
    ): Promise<unknown>;
    upsertContacts(organizationId: string, contacts: unknown): Promise<unknown>;
    markStepComplete(
      organizationId: string,
      step: number,
      nextStep?: number
    ): Promise<unknown>;
  };
  kapsoPlatform?: {
    createCustomer(input: { organizationId: string; name: string }): Promise<{ id: string }>;
    createSetupLink(input: {
      customerId: string;
      mode: "existing_number" | "provision_new";
    }): Promise<{ id: string; url: string; expiresAt: string }>;
  };
}

export async function saveOnboardingStep(
  input: SaveInput,
  dependencies: SaveDependencies = {}
): Promise<SaveResult> {
  const repository = dependencies.repository ?? createOnboardingRepository();

  if (input.step === 1) {
    const validation = validateOrganizationStep(input.payload);
    if (!validation.ok) return validation;
    return {
      ok: true,
      result: await repository.createOrganizationWithSession(validation.data)
    };
  }

  if (input.step === 2) {
    const validation = validateWhatsAppStep(input.payload);
    if (!validation.ok) return validation;
    if (validation.data.setupMode === "support") {
      const reason = "Necesita ayuda para elegir el tipo de conexion.";
      await repository.upsertWhatsAppConnection({
        organizationId: input.organizationId,
        setupMode: "support",
        status: "blocked_support",
        lastErrorCode: "support_requested",
        lastErrorMessage: reason
      });
      return {
        ok: true,
        result: await repository.markSupportBlocked(
          input.organizationId,
          reason,
          "Traza"
        )
      };
    }

    const kapsoPlatform = dependencies.kapsoPlatform ?? {
      createCustomer: createKapsoCustomer,
      createSetupLink: createKapsoSetupLink
    };
    const customer = await kapsoPlatform.createCustomer({
      organizationId: input.organizationId,
      name: validation.data.displayName
    });
    const setupLink = await kapsoPlatform.createSetupLink({
      customerId: customer.id,
      mode: validation.data.setupMode
    });
    const connection = await repository.upsertWhatsAppConnection({
      organizationId: input.organizationId,
      setupMode: validation.data.setupMode,
      status: "setup_link_created",
      kapsoCustomerId: customer.id,
      setupLinkId: setupLink.id,
      setupLinkUrl: setupLink.url,
      setupLinkExpiresAt: setupLink.expiresAt
    });
    await repository.markStepComplete(input.organizationId, 2, 3);
    return { ok: true, result: connection };
  }

  if (input.step === 3) {
    const validation = validateCoordinatorsStep(input.payload);
    if (!validation.ok) return validation;
    if (repository.upsertInvites) {
      return {
        ok: true,
        result: await repository.upsertInvites(
          input.organizationId,
          validation.data.coordinators
        )
      };
    }
    return {
      ok: true,
      result: await repository.markStepComplete(input.organizationId, 3, 4)
    };
  }

  if (input.step === 4) {
    const validation = validateProgramsLocationsStep(input.payload);
    if (!validation.ok) return validation;
    return {
      ok: true,
      result: await repository.saveOrganizationSettings(input.organizationId, {
        programs: validation.data.programs,
        locations: validation.data.locations,
        works_without_fixed_location: validation.data.worksWithoutFixedLocation
      })
    };
  }

  const validation = validateContactsStep(input.payload);
  if (!validation.ok) return validation;
  await repository.upsertContacts(input.organizationId, validation.data.contacts);
  return {
    ok: true,
    result: await repository.markStepComplete(input.organizationId, 5, 6)
  };
}
