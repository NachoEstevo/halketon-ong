import "server-only";

import { createOnboardingRepository } from "@/lib/persistence/onboarding-repository";
import { mapKapsoSetupFailure } from "@/lib/services/kapso-platform";

interface Dependencies {
  repository?: {
    findOrganizationBySetupLinkId(setupLinkId: string): Promise<string | null>;
    findOrganizationByKapsoCustomerId(customerId: string): Promise<string | null>;
    recordWhatsAppConnected(input: {
      organizationId: string;
      setupLinkId?: string | null;
      phoneNumberId: string;
      displayPhoneNumber?: string | null;
      businessAccountId?: string | null;
      webhookId?: string | null;
    }): Promise<unknown>;
    upsertWhatsAppConnection(input: unknown): Promise<unknown>;
    markReadyToTest(organizationId: string): Promise<unknown>;
    markSupportBlocked(
      organizationId: string,
      reason: string,
      owner?: string | null
    ): Promise<unknown>;
  };
}

export async function handleKapsoSetupSuccess(
  params: URLSearchParams,
  dependencies: Dependencies = {}
) {
  const repository = dependencies.repository ?? createOnboardingRepository();
  const setupLinkId = requiredParam(params, "setup_link_id");
  const phoneNumberId = requiredParam(params, "phone_number_id");
  const organizationId = await repository.findOrganizationBySetupLinkId(setupLinkId);

  if (!organizationId) {
    return { ok: false as const, error: "No organization matched setup link." };
  }

  await repository.recordWhatsAppConnected({
    organizationId,
    setupLinkId,
    phoneNumberId,
    businessAccountId: params.get("business_account_id"),
    displayPhoneNumber: decodeParam(params.get("display_phone_number"))
  });
  await repository.markReadyToTest(organizationId);

  return { ok: true as const, organizationId };
}

export async function handleKapsoSetupFailure(
  params: URLSearchParams,
  dependencies: Dependencies = {}
) {
  const repository = dependencies.repository ?? createOnboardingRepository();
  const setupLinkId = requiredParam(params, "setup_link_id");
  const errorCode = params.get("error_code") ?? "unknown";
  const organizationId = await repository.findOrganizationBySetupLinkId(setupLinkId);
  const message = mapKapsoSetupFailure(errorCode);

  if (!organizationId) {
    return { ok: false as const, error: "No organization matched setup link." };
  }

  await repository.upsertWhatsAppConnection({
    organizationId,
    setupMode: "support",
    status: "failed",
    setupLinkId,
    lastErrorCode: errorCode,
    lastErrorMessage: message
  });
  await repository.markSupportBlocked(organizationId, message, "Traza");

  return { ok: true as const, organizationId };
}

export async function handleKapsoProjectPhoneCreated(
  payload: unknown,
  dependencies: Dependencies = {}
) {
  const repository = dependencies.repository ?? createOnboardingRepository();
  const data = projectPhonePayload(payload);

  if (!data) {
    return { ok: false as const, error: "Unsupported Kapso project event." };
  }

  const organizationId = await repository.findOrganizationByKapsoCustomerId(
    data.customerId
  );
  if (!organizationId) {
    return { ok: false as const, error: "No organization matched Kapso customer." };
  }

  await repository.recordWhatsAppConnected({
    organizationId,
    phoneNumberId: data.phoneNumberId,
    displayPhoneNumber: data.displayPhoneNumber
  });
  await repository.markReadyToTest(organizationId);

  return { ok: true as const, organizationId };
}

function requiredParam(params: URLSearchParams, name: string) {
  const value = params.get(name);
  if (!value) throw new Error(`Missing ${name}.`);
  return value;
}

function decodeParam(value: string | null) {
  return value ? decodeURIComponent(value) : null;
}

function projectPhonePayload(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const event = (payload as { event?: unknown }).event;
  const data = (payload as { data?: unknown }).data;
  if (event !== "whatsapp.phone_number.created" || !data || typeof data !== "object") {
    return null;
  }

  const phoneNumberId = (data as { phone_number_id?: unknown }).phone_number_id;
  const displayPhoneNumber = (data as { display_phone_number?: unknown })
    .display_phone_number;
  const customer = (data as { customer?: { id?: unknown } }).customer;
  const customerId = customer?.id;

  if (typeof phoneNumberId !== "string" || typeof customerId !== "string") {
    return null;
  }

  return {
    phoneNumberId,
    customerId,
    displayPhoneNumber:
      typeof displayPhoneNumber === "string" ? displayPhoneNumber : null
  };
}
