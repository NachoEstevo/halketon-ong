import { describe, expect, it } from "vitest";

import {
  mapOnboardingSessionRow,
  mapWhatsAppConnectionRow
} from "@/lib/persistence/onboarding-repository";

describe("onboarding persistence mappers", () => {
  it("maps onboarding sessions without losing progress state", () => {
    const session = mapOnboardingSessionRow({
      id: "session-1",
      organization_id: "org_demo",
      status: "ready_to_test",
      current_step: 6,
      completed_steps: [1, 2, 3, 4, 5],
      first_report_id: null,
      support_reason: null,
      support_owner: null,
      created_by_email: "coord@example.org",
      created_at: new Date("2026-06-06T10:00:00Z"),
      updated_at: new Date("2026-06-06T10:30:00Z")
    });

    expect(session).toEqual({
      id: "session-1",
      organizationId: "org_demo",
      status: "ready_to_test",
      currentStep: 6,
      completedSteps: [1, 2, 3, 4, 5],
      firstReportId: null,
      supportReason: null,
      supportOwner: null,
      createdByEmail: "coord@example.org",
      createdAt: "2026-06-06T10:00:00.000Z",
      updatedAt: "2026-06-06T10:30:00.000Z"
    });
  });

  it("maps WhatsApp connection rows for setup and first-message checks", () => {
    const connection = mapWhatsAppConnectionRow({
      id: "connection-1",
      organization_id: "org_demo",
      provider: "kapso",
      status: "connected",
      setup_mode: "existing_number",
      kapso_customer_id: "customer-1",
      setup_link_id: "setup-1",
      setup_link_url: "https://app.kapso.ai/whatsapp/setup/test",
      setup_link_expires_at: new Date("2026-07-06T10:00:00Z"),
      phone_number_id: "1234567890",
      display_phone_number: "+5491111111111",
      business_account_id: "waba-1",
      webhook_id: "webhook-1",
      last_error_code: null,
      last_error_message: null,
      connected_at: new Date("2026-06-06T10:15:00Z"),
      created_at: new Date("2026-06-06T10:00:00Z"),
      updated_at: new Date("2026-06-06T10:15:00Z")
    });

    expect(connection).toMatchObject({
      id: "connection-1",
      organizationId: "org_demo",
      provider: "kapso",
      status: "connected",
      setupMode: "existing_number",
      phoneNumberId: "1234567890",
      displayPhoneNumber: "+5491111111111",
      setupLinkUrl: "https://app.kapso.ai/whatsapp/setup/test",
      connectedAt: "2026-06-06T10:15:00.000Z"
    });
  });
});
