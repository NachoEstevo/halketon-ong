import { describe, expect, it } from "vitest";

import {
  validateContactsStep,
  validateCoordinatorsStep,
  validateInviteStep,
  validateOrganizationStep,
  validateProgramsLocationsStep,
  validateWhatsAppStep
} from "@/lib/services/onboarding-validation";

describe("onboarding validation", () => {
  it("normalizes the organization step into a stable org id", () => {
    const result = validateOrganizationStep({
      organizationName: "Fundacion Puentes",
      country: "AR",
      timezone: "America/Argentina/Buenos_Aires",
      ownerName: "Ana",
      ownerEmail: "ANA@Example.org",
      privacyAcknowledged: true
    });

    expect(result).toMatchObject({
      ok: true,
      data: {
        organizationId: "org_fundacion_puentes",
        ownerEmail: "ana@example.org"
      }
    });
  });

  it("rejects duplicate coordinator emails and requires an admin", () => {
    expect(
      validateCoordinatorsStep({
        coordinators: [
          { email: "ops@example.org", role: "coordinator" },
          { email: "OPS@example.org", role: "viewer" }
        ]
      })
    ).toEqual({
      ok: false,
      errors: [
        "Este email ya esta en el equipo.",
        "Necesitamos al menos una persona que pueda validar partes."
      ]
    });
  });

  it("accepts WhatsApp support mode and rejects expired setup links", () => {
    expect(
      validateWhatsAppStep({
        setupMode: "support",
        displayName: "Traza Puentes",
        country: "AR"
      })
    ).toMatchObject({ ok: true, data: { setupMode: "support" } });

    expect(
      validateWhatsAppStep({
        setupMode: "existing_number",
        displayName: "Traza Puentes",
        country: "AR",
        currentWhatsAppNumber: "+54 9 11 1234-5678",
        setupLinkExpiresAt: "2026-06-01T00:00:00.000Z",
        now: "2026-06-06T00:00:00.000Z"
      })
    ).toEqual({
      ok: false,
      errors: ["El link vencio. Generamos uno nuevo."]
    });
  });

  it("dedupes contacts and rejects imports without valid phones", () => {
    expect(
      validateContactsStep({
        contacts: [
          { name: "Ana", phone: "+54 9 11 1234-5678", role: "volunteer" },
          { name: "Ana duplicada", phone: "5491112345678", role: "staff" }
        ]
      })
    ).toMatchObject({
      ok: true,
      data: {
        contacts: [{ name: "Ana", phone: "5491112345678", role: "volunteer" }]
      }
    });

    expect(
      validateContactsStep({
        contacts: [{ name: "Sin telefono", phone: "abc", role: "volunteer" }]
      })
    ).toEqual({
      ok: false,
      errors: ["No encontramos telefonos validos en la lista."]
    });
  });

  it("keeps programs required but allows no fixed location", () => {
    expect(
      validateProgramsLocationsStep({
        programs: [],
        locations: ["Moreno"],
        worksWithoutFixedLocation: false
      })
    ).toEqual({
      ok: false,
      errors: ['Agrega al menos un programa o usa "General".']
    });

    expect(
      validateProgramsLocationsStep({
        programs: ["Alimentos", " alimentos "],
        locations: [],
        worksWithoutFixedLocation: true
      })
    ).toMatchObject({
      ok: true,
      data: {
        programs: ["Alimentos"],
        locations: [],
        worksWithoutFixedLocation: true
      }
    });
  });

  it("validates optional extra invites without requiring another admin", () => {
    expect(
      validateInviteStep({
        invites: [{ email: "equipo@example.org", role: "viewer" }]
      })
    ).toMatchObject({
      ok: true,
      data: {
        invites: [{ email: "equipo@example.org", role: "viewer" }]
      }
    });

    expect(
      validateInviteStep({
        invites: [
          { email: "ops@example.org", role: "viewer" },
          { email: "OPS@example.org", role: "viewer" }
        ]
      })
    ).toEqual({
      ok: false,
      errors: ["Este email ya esta en el equipo."]
    });
  });
});
