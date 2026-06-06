"use server";

import { redirect } from "next/navigation";

import { createOnboardingRepository } from "@/lib/persistence/onboarding-repository";
import {
  validateInviteStep,
  validateOrganizationStep
} from "@/lib/services/onboarding-validation";
import { saveOnboardingStep } from "@/lib/use-cases/save-onboarding-step";

export async function saveOrganizationAction(formData: FormData) {
  const payload = {
    organizationName: requiredString(formData, "organizationName"),
    country: requiredString(formData, "country"),
    timezone: requiredString(formData, "timezone"),
    ownerName: optionalString(formData, "ownerName"),
    ownerEmail: requiredString(formData, "ownerEmail"),
    privacyAcknowledged: formData.get("privacyAcknowledged") === "yes"
  };
  const validation = validateOrganizationStep(payload);
  if (!validation.ok) throw new Error(validation.errors.join(" "));

  await saveOnboardingStep({ step: 1, payload });
  redirect(`/onboarding?organizationId=${validation.data.organizationId}`);
}

export async function saveWhatsAppAction(formData: FormData) {
  const organizationId = requiredString(formData, "organizationId");
  const result = await saveOnboardingStep({
    step: 2,
    organizationId,
    payload: {
      setupMode: setupMode(formData),
      displayName: requiredString(formData, "displayName"),
      country: requiredString(formData, "country"),
      currentWhatsAppNumber: optionalString(formData, "currentWhatsAppNumber")
    }
  });
  if (!result.ok) throw new Error(result.errors.join(" "));

  const setupLinkUrl = result.result &&
    typeof result.result === "object" &&
    "setupLinkUrl" in result.result &&
    typeof result.result.setupLinkUrl === "string"
      ? result.result.setupLinkUrl
      : null;

  if (setupLinkUrl) redirect(setupLinkUrl);
  redirect(`/onboarding?organizationId=${organizationId}`);
}

export async function saveCoordinatorsAction(formData: FormData) {
  const organizationId = requiredString(formData, "organizationId");
  const coordinators = [
    { email: requiredString(formData, "adminEmail"), role: "admin" as const },
    ...lines(optionalString(formData, "coordinatorEmails")).map((email) => ({
      email,
      role: "coordinator" as const
    }))
  ];
  const result = await saveOnboardingStep({
    step: 3,
    organizationId,
    payload: { coordinators }
  });
  if (!result.ok) throw new Error(result.errors.join(" "));
  redirect(`/onboarding?organizationId=${organizationId}`);
}

export async function saveProgramsLocationsAction(formData: FormData) {
  const organizationId = requiredString(formData, "organizationId");
  const result = await saveOnboardingStep({
    step: 4,
    organizationId,
    payload: {
      programs: lines(optionalString(formData, "programs")),
      locations: lines(optionalString(formData, "locations")),
      worksWithoutFixedLocation:
        formData.get("worksWithoutFixedLocation") === "yes"
    }
  });
  if (!result.ok) throw new Error(result.errors.join(" "));
  redirect(`/onboarding?organizationId=${organizationId}`);
}

export async function saveContactsAction(formData: FormData) {
  const organizationId = requiredString(formData, "organizationId");
  const result = await saveOnboardingStep({
    step: 5,
    organizationId,
    payload: {
      contacts: lines(optionalString(formData, "contacts")).map((line) => {
        const [name, phone, role] = line.split(",").map((part) => part.trim());
        return {
          name: name || null,
          phone: phone ?? "",
          role: contactRole(role)
        };
      })
    }
  });
  if (!result.ok) throw new Error(result.errors.join(" "));
  redirect(`/onboarding?organizationId=${organizationId}`);
}

export async function verifyFirstMessageAction(formData: FormData) {
  const organizationId = requiredString(formData, "organizationId");
  const { verifyFirstWhatsAppReport } = await import(
    "@/lib/use-cases/verify-first-whatsapp-report"
  );
  const result = await verifyFirstWhatsAppReport({ organizationId });
  if (!result.ok) throw new Error(result.message);
  redirect(`/onboarding?organizationId=${organizationId}`);
}

export async function saveInvitesAction(formData: FormData) {
  const organizationId = requiredString(formData, "organizationId");
  const validation = validateInviteStep({
    invites: lines(optionalString(formData, "inviteEmails")).map((email) => ({
      email,
      role: "viewer"
    }))
  });
  if (!validation.ok) throw new Error(validation.errors.join(" "));

  await createOnboardingRepository().upsertInvites(
    organizationId,
    validation.data.invites
  );
  redirect(`/onboarding?organizationId=${organizationId}`);
}

function requiredString(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Campo requerido: ${key}`);
  }
  return value.trim();
}

function optionalString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function lines(value: string | null) {
  return value
    ? value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];
}

function setupMode(formData: FormData) {
  const value = requiredString(formData, "setupMode");
  if (value === "existing_number" || value === "provision_new" || value === "support") {
    return value;
  }
  throw new Error(`Modo de WhatsApp invalido: ${value}`);
}

function contactRole(value: string | undefined) {
  if (
    value === "volunteer" ||
    value === "coordinator" ||
    value === "staff" ||
    value === "other"
  ) {
    return value;
  }
  return "volunteer";
}
