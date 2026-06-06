import type { WhatsAppSetupMode } from "@/lib/domain/types";
import { normalizePhone } from "@/lib/persistence/contacts-repository";

export type ValidationResult<T> =
  | { ok: true; data: T; warnings?: string[] }
  | { ok: false; errors: string[] };

type TeamRole = "owner" | "admin" | "coordinator" | "viewer";
type ContactRole = "volunteer" | "coordinator" | "staff" | "other";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateOrganizationStep(input: {
  organizationName: string;
  country: string;
  timezone: string;
  ownerName?: string | null;
  ownerEmail: string;
  privacyAcknowledged: boolean;
}) {
  const errors: string[] = [];
  const organizationName = input.organizationName.trim();
  const ownerEmail = normalizeEmail(input.ownerEmail);

  if (organizationName.length < 3 || organizationName.length > 80) {
    errors.push("El nombre de la organizacion tiene que tener entre 3 y 80 caracteres.");
  }
  if (!emailPattern.test(ownerEmail)) {
    errors.push("Necesitamos un email valido para invitar al primer coordinador.");
  }
  if (!input.country || !input.timezone || !input.privacyAcknowledged) {
    errors.push("Completamos estos datos para crear el espacio de trabajo.");
  }
  if (errors.length > 0) return failed(errors);

  return success({
    organizationId: `org_${slug(organizationName)}`,
    organizationName,
    country: input.country,
    timezone: input.timezone,
    ownerName: input.ownerName?.trim() || null,
    ownerEmail
  });
}

export function validateWhatsAppStep(input: {
  setupMode: WhatsAppSetupMode;
  displayName: string;
  country: string;
  currentWhatsAppNumber?: string | null;
  setupLinkExpiresAt?: string | null;
  now?: string;
}) {
  const errors: string[] = [];
  const displayName = input.displayName.trim();

  if (!displayName || !input.country) {
    errors.push("Necesitamos un nombre visible y pais para preparar WhatsApp.");
  }
  if (input.setupMode === "existing_number" && !normalizePhone(input.currentWhatsAppNumber)) {
    errors.push("El telefono no parece valido. Inclui codigo de pais y area.");
  }
  if (isExpired(input.setupLinkExpiresAt, input.now)) {
    errors.push("El link vencio. Generamos uno nuevo.");
  }
  if (errors.length > 0) return failed(errors);

  return success({
    setupMode: input.setupMode,
    displayName,
    country: input.country,
    currentWhatsAppNumber: normalizePhone(input.currentWhatsAppNumber)
  });
}

export function validateCoordinatorsStep(input: {
  coordinators: Array<{ email: string; role: TeamRole }>;
}) {
  const errors: string[] = [];
  const seen = new Set<string>();
  const coordinators = input.coordinators.map((coordinator) => ({
    email: normalizeEmail(coordinator.email),
    role: coordinator.role
  }));

  for (const coordinator of coordinators) {
    if (!emailPattern.test(coordinator.email)) {
      errors.push("Necesitamos un email valido para invitar al primer coordinador.");
    }
    if (seen.has(coordinator.email)) {
      errors.push("Este email ya esta en el equipo.");
    }
    seen.add(coordinator.email);
  }
  if (!coordinators.some((coordinator) => ["owner", "admin"].includes(coordinator.role))) {
    errors.push("Necesitamos al menos una persona que pueda validar partes.");
  }
  if (coordinators.length > 10) {
    errors.push("Para V1 podes invitar hasta 10 personas en el onboarding.");
  }
  if (errors.length > 0) return failed(unique(errors));

  return success({ coordinators });
}

export function validateProgramsLocationsStep(input: {
  programs: string[];
  locations: string[];
  worksWithoutFixedLocation: boolean;
}) {
  const programs = uniqueClean(input.programs).slice(0, 8);
  const locations = uniqueClean(input.locations).slice(0, 30);
  const errors: string[] = [];

  if (programs.length === 0) {
    errors.push('Agrega al menos un programa o usa "General".');
  }
  if (!input.worksWithoutFixedLocation && locations.length === 0) {
    errors.push('Agrega una sede o marca "Trabajamos sin sede fija".');
  }
  if (errors.length > 0) return failed(errors);

  return success({
    programs,
    locations,
    worksWithoutFixedLocation: input.worksWithoutFixedLocation
  });
}

export function validateContactsStep(input: {
  contacts: Array<{ name?: string | null; phone: string; role: ContactRole }>;
}) {
  const byPhone = new Map<string, {
    name: string | null;
    phone: string;
    role: ContactRole;
  }>();
  const warnings: string[] = [];

  for (const contact of input.contacts.slice(0, 100)) {
    const phone = normalizePhone(contact.phone);
    if (!phone || byPhone.has(phone)) continue;
    const name = contact.name?.trim() || null;
    if (!name) {
      warnings.push("Hay contactos sin nombre; se pueden usar igual si tienen telefono.");
    }
    byPhone.set(phone, { name, phone, role: contact.role });
  }

  if (byPhone.size === 0) {
    return failed(["No encontramos telefonos validos en la lista."]);
  }

  return success({ contacts: Array.from(byPhone.values()) }, unique(warnings));
}

export function validateInviteStep(input: {
  invites: Array<{ email: string; role: TeamRole }>;
}) {
  const errors: string[] = [];
  const seen = new Set<string>();
  const invites = input.invites.map((invite) => ({
    email: normalizeEmail(invite.email),
    role: invite.role
  }));

  for (const invite of invites) {
    if (!emailPattern.test(invite.email)) {
      errors.push("Necesitamos emails validos para invitar al equipo.");
    }
    if (seen.has(invite.email)) {
      errors.push("Este email ya esta en el equipo.");
    }
    seen.add(invite.email);
  }
  if (invites.length > 20) {
    errors.push("Para V1 podes invitar hasta 20 personas por vez.");
  }
  if (errors.length > 0) return failed(unique(errors));

  return success({ invites });
}

function success<T>(data: T, warnings?: string[]): ValidationResult<T> {
  return warnings && warnings.length > 0 ? { ok: true, data, warnings } : { ok: true, data };
}

function failed(errors: string[]): ValidationResult<never> {
  return { ok: false, errors };
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function unique(values: string[]) {
  return Array.from(new Set(values));
}

function uniqueClean(values: string[]) {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const value of values) {
    const label = value.trim();
    const key = label.toLowerCase();
    if (!label || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(label);
  }
  return cleaned;
}

function isExpired(expiresAt: string | null | undefined, now = new Date().toISOString()) {
  return Boolean(expiresAt && new Date(expiresAt).getTime() <= new Date(now).getTime());
}

function slug(value: string) {
  const normalized = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

  return normalized || "organizacion";
}
