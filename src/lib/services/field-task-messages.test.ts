import { describe, expect, it } from "vitest";

import {
  buildAssignmentMessage,
  buildNoAssignmentMessage,
  checkInTypeForMessage,
  looksLikeCheckIn
} from "@/lib/services/field-task-messages";
import type { FieldTaskListItem, InboundMessage } from "@/lib/domain/types";

describe("field task messages", () => {
  it("detects greetings, arrival messages, and location check-ins", () => {
    expect(looksLikeCheckIn(message({ text: "Hola, ya llegue" }))).toBe(true);
    expect(checkInTypeForMessage(message({ text: "Estoy en la sede" }))).toBe(
      "arrival"
    );
    expect(
      checkInTypeForMessage(message({ messageType: "location", text: null }))
    ).toBe("location");
  });

  it("does not treat completion reports as check-ins", () => {
    expect(
      looksLikeCheckIn(
        message({
          text: "Terminamos la entrega. Vinieron 41 personas y faltaron frazadas."
        })
      )
    ).toBe(false);
  });

  it("builds concise assignment and unmatched messages", () => {
    expect(buildAssignmentMessage(fieldTaskItem)).toContain(
      "Hola Nacho. Tarea asignada:"
    );
    expect(buildAssignmentMessage(fieldTaskItem)).toContain("Villa Hidalgo");
    expect(buildAssignmentMessage(fieldTaskItem)).toContain(
      "Cuando termines, mandame un audio o mensaje"
    );
    expect(buildNoAssignmentMessage()).toBe(
      "Hola. Recibi tu mensaje, pero no encontre una tarea pendiente para tu numero. Le aviso al coordinador para revisar."
    );
  });
});

function message(overrides: Partial<InboundMessage>): InboundMessage {
  return {
    provider: "kapso",
    providerMessageId: "wamid.test",
    organizationId: "org_demo",
    senderPhone: "541136326812",
    messageType: "text",
    text: "Hola",
    timestamp: "2026-06-06T13:00:00.000Z",
    ...overrides
  };
}

const fieldTaskItem: FieldTaskListItem = {
  task: {
    id: "task-1",
    organizationId: "org_demo",
    title: "Entrega de alimentos",
    description: "Registrar familias, personas y faltantes.",
    locationLabel: "Villa Hidalgo",
    scheduledStartAt: "2026-06-06T16:00:00.000Z",
    scheduledEndAt: null,
    status: "awaiting_check_in",
    priority: "normal",
    createdBy: "coordinator",
    createdAt: "2026-06-06T10:00:00.000Z",
    updatedAt: "2026-06-06T10:00:00.000Z"
  },
  assignment: {
    id: "assignment-1",
    organizationId: "org_demo",
    fieldTaskId: "task-1",
    contactId: "contact-1",
    status: "pending_check_in",
    assignmentMessage: "Entrega de alimentos en Villa Hidalgo.",
    assignedAt: null,
    deliveredAt: null,
    lastWhatsappMessageId: null,
    createdAt: "2026-06-06T10:00:00.000Z",
    updatedAt: "2026-06-06T10:00:00.000Z"
  },
  contact: {
    id: "contact-1",
    organizationId: "org_demo",
    externalId: null,
    name: "Nacho",
    phone: "541136326812",
    role: "volunteer",
    status: "active",
    createdAt: "2026-06-06T10:00:00.000Z",
    updatedAt: "2026-06-06T10:00:00.000Z"
  },
  report: null,
  latestCheckIn: null
};
