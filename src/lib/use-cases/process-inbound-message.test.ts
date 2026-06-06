import { describe, expect, it } from "vitest";

import { processInboundMessage } from "@/lib/use-cases/process-inbound-message";
import type {
  ActivityReport,
  Contact,
  FieldTaskListItem,
  InboundMessage,
  RawMessage
} from "@/lib/domain/types";
import { sampleMessages } from "@/lib/fixtures/sample-messages";

describe("processInboundMessage", () => {
  it("sends an assignment when an assigned volunteer checks in", async () => {
    const calls: string[] = [];

    const result = await processInboundMessage(checkInMessage, {
      contactsRepository: {
        findActiveByPhone: async () => contact
      },
      reportsRepository: {
        createRawMessage: async () => rawMessage,
        updateRawMessageProcessing: async (_id, update) => {
          calls.push(`raw:${update.processingStatus}`);
          return rawMessage;
        }
      },
      fieldTasksRepository: {
        findPendingAssignmentsForContact: async () => [fieldTaskItem],
        findActiveAssignmentForContact: async () => null,
        recordCheckIn: async (input) => {
          calls.push(`check-in:${input.matchedStatus}`);
          return checkIn;
        },
        markAssignmentSent: async (input) => {
          calls.push(`sent:${input.assignmentId}:${input.whatsappMessageId}`);
          return fieldTaskItem.assignment;
        },
        linkReportToAssignment: async () => {
          throw new Error("Should not link report on check-in.");
        }
      },
      sendText: async ({ body }) => {
        calls.push(`body:${body.includes("Entrega de alimentos")}`);
        return { messages: [{ id: "wamid.assignment" }] };
      },
      ingestMessage: async () => {
        throw new Error("Should not extract check-in.");
      }
    });

    expect(result.kind).toBe("field_check_in");
    expect(calls).toEqual([
      "check-in:matched",
      "body:true",
      "sent:assignment-1:wamid.assignment",
      "raw:processed"
    ]);
  });

  it("records unmatched check-ins without inventing an assignment", async () => {
    const calls: string[] = [];

    const result = await processInboundMessage(checkInMessage, {
      contactsRepository: {
        findActiveByPhone: async () => null
      },
      reportsRepository: {
        createRawMessage: async () => rawMessage,
        updateRawMessageProcessing: async (_id, update) => {
          calls.push(`raw:${update.processingStatus}`);
          return rawMessage;
        }
      },
      fieldTasksRepository: {
        findPendingAssignmentsForContact: async () => [],
        findActiveAssignmentForContact: async () => null,
        recordCheckIn: async (input) => {
          calls.push(`check-in:${input.matchedStatus}`);
          return { ...checkIn, matchedStatus: "no_pending_assignment" };
        },
        markAssignmentSent: async () => {
          throw new Error("Should not send assignment.");
        },
        linkReportToAssignment: async () => {
          throw new Error("Should not link report.");
        }
      },
      sendText: async ({ body }) => {
        calls.push(`body:${body.includes("no encontre")}`);
      },
      ingestMessage: async () => {
        throw new Error("Should not extract unmatched check-in.");
      }
    });

    expect(result.kind).toBe("unmatched_check_in");
    expect(calls).toEqual([
      "check-in:no_pending_assignment",
      "body:true",
      "raw:manual_review"
    ]);
  });

  it("does not resend assignments for duplicate check-in deliveries", async () => {
    const calls: string[] = [];

    const result = await processInboundMessage(checkInMessage, {
      contactsRepository: {
        findActiveByPhone: async () => contact
      },
      reportsRepository: {
        createRawMessage: async () => processedRawMessage,
        updateRawMessageProcessing: async () => {
          throw new Error("Should not update duplicate raw message.");
        }
      },
      fieldTasksRepository: {
        findPendingAssignmentsForContact: async () => [fieldTaskItem],
        findActiveAssignmentForContact: async () => null,
        recordCheckIn: async () => {
          throw new Error("Should not record duplicate check-in.");
        },
        markAssignmentSent: async () => {
          throw new Error("Should not resend duplicate assignment.");
        },
        linkReportToAssignment: async () => {
          throw new Error("Should not link report on check-in.");
        }
      },
      sendText: async () => {
        calls.push("sent");
      },
      ingestMessage: async () => {
        throw new Error("Should not extract duplicate check-in.");
      }
    });

    expect(result.kind).toBe("duplicate_message");
    expect(calls).toEqual([]);
  });

  it("uses the first pending assignment when a volunteer has multiple queued tasks", async () => {
    const calls: string[] = [];

    const result = await processInboundMessage(checkInMessage, {
      contactsRepository: {
        findActiveByPhone: async () => contact
      },
      reportsRepository: {
        createRawMessage: async () => rawMessage,
        updateRawMessageProcessing: async (_id, update) => {
          calls.push(`raw:${update.processingStatus}`);
          return rawMessage;
        }
      },
      fieldTasksRepository: {
        findPendingAssignmentsForContact: async () => [
          fieldTaskItem,
          otherFieldTaskItem
        ],
        findActiveAssignmentForContact: async () => null,
        recordCheckIn: async (input) => {
          calls.push(`check-in:${input.assignmentId}:${input.matchedStatus}`);
          return checkIn;
        },
        markAssignmentSent: async (input) => {
          calls.push(`sent:${input.assignmentId}`);
          return fieldTaskItem.assignment;
        },
        linkReportToAssignment: async () => {
          throw new Error("Should not link report on check-in.");
        }
      },
      sendText: async ({ body }) => {
        calls.push(`body:${body.includes("Entrega de alimentos")}`);
      },
      ingestMessage: async () => {
        throw new Error("Should not extract check-in.");
      }
    });

    expect(result.kind).toBe("field_check_in");
    expect(calls).toEqual([
      "check-in:assignment-1:matched",
      "body:true",
      "sent:assignment-1",
      "raw:processed"
    ]);
  });

  it("links a completion report to the active assignment", async () => {
    const linked: string[] = [];

    const result = await processInboundMessage(completionMessage, {
      contactsRepository: {
        findActiveByPhone: async () => contact
      },
      reportsRepository: {
        createRawMessage: async () => rawMessage,
        updateRawMessageProcessing: async () => rawMessage
      },
      fieldTasksRepository: {
        findPendingAssignmentsForContact: async () => [],
        findActiveAssignmentForContact: async () => activeFieldTaskItem,
        recordCheckIn: async () => {
          throw new Error("Should not record check-in.");
        },
        markAssignmentSent: async () => {
          throw new Error("Should not resend assignment.");
        },
        linkReportToAssignment: async (input) => {
          linked.push(`${input.assignmentId}:${input.activityReportId}`);
          return fieldTaskReport;
        }
      },
      sendText: async () => undefined,
      ingestMessage: async () => ({
        rawMessage,
        report: activityReport,
        operations: { synced: true },
        confirmation: "Registrado"
      })
    });

    expect(result.kind).toBe("field_report");
    expect(result.reportIds).toEqual(["report-1"]);
    expect(linked).toEqual(["assignment-1:report-1"]);
  });

  it("keeps existing free-form activity report intake when no field task matches", async () => {
    const result = await processInboundMessage(completionMessage, {
      contactsRepository: {
        findActiveByPhone: async () => contact
      },
      reportsRepository: {
        createRawMessage: async () => rawMessage,
        updateRawMessageProcessing: async () => rawMessage
      },
      fieldTasksRepository: {
        findPendingAssignmentsForContact: async () => [],
        findActiveAssignmentForContact: async () => null,
        recordCheckIn: async () => {
          throw new Error("Should not record check-in.");
        },
        markAssignmentSent: async () => {
          throw new Error("Should not send assignment.");
        },
        linkReportToAssignment: async () => {
          throw new Error("Should not link report.");
        }
      },
      sendText: async () => undefined,
      ingestMessage: async () => ({
        rawMessage,
        report: activityReport,
        operations: { synced: true },
        confirmation: "Registrado"
      })
    });

    expect(result.kind).toBe("activity_report");
    expect(result.reportIds).toEqual(["report-1"]);
  });
});

const checkInMessage: InboundMessage = {
  provider: "kapso",
  providerMessageId: "wamid.check-in",
  organizationId: "org_demo",
  senderPhone: "541136326812",
  messageType: "text",
  text: "Hola, ya llegue",
  timestamp: "2026-06-06T13:00:00.000Z"
};

const completionMessage: InboundMessage = {
  ...checkInMessage,
  providerMessageId: "wamid.report",
  text: "Terminamos. Vinieron 41 personas y faltaron 8 frazadas."
};

const contact: Contact = {
  id: "contact-1",
  organizationId: "org_demo",
  externalId: null,
  name: "Nacho",
  phone: "541136326812",
  role: "volunteer",
  status: "active",
  createdAt: "2026-06-06T10:00:00.000Z",
  updatedAt: "2026-06-06T10:00:00.000Z"
};

const rawMessage: RawMessage = {
  id: "raw-1",
  organizationId: "org_demo",
  contactId: null,
  provider: "kapso",
  providerMessageId: "wamid.check-in",
  senderPhone: "541136326812",
  senderExternalId: null,
  messageType: "text",
  text: "Hola",
  transcription: null,
  mediaUrl: null,
  receivedAt: "2026-06-06T13:00:00.000Z",
  processingStatus: "received",
  processingError: null
};

const processedRawMessage: RawMessage = {
  ...rawMessage,
  processingStatus: "processed"
};

const activityReport: ActivityReport = {
  id: "report-1",
  organizationId: "org_demo",
  rawMessageId: "raw-1",
  status: "pending_validation",
  validatedAt: null,
  validatedBy: null,
  ...sampleMessages[0].expectedExtraction
};

const fieldTaskItem: FieldTaskListItem = {
  task: {
    id: "task-1",
    organizationId: "org_demo",
    title: "Entrega de alimentos",
    description: "Registrar personas, familias y faltantes.",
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
  contact,
  report: null,
  latestCheckIn: null
};

const activeFieldTaskItem: FieldTaskListItem = {
  ...fieldTaskItem,
  task: { ...fieldTaskItem.task, status: "assigned" },
  assignment: { ...fieldTaskItem.assignment, status: "assignment_sent" }
};

const otherFieldTaskItem: FieldTaskListItem = {
  ...fieldTaskItem,
  task: {
    ...fieldTaskItem.task,
    id: "task-2",
    title: "Retiro de donaciones"
  },
  assignment: {
    ...fieldTaskItem.assignment,
    id: "assignment-2",
    fieldTaskId: "task-2"
  }
};

const checkIn = {
  id: "check-in-1",
  organizationId: "org_demo",
  contactId: "contact-1",
  fieldTaskAssignmentId: "assignment-1",
  rawMessageId: "raw-1",
  checkInType: "arrival" as const,
  matchedStatus: "matched" as const,
  createdAt: "2026-06-06T13:00:00.000Z"
};

const fieldTaskReport = {
  id: "field-report-1",
  organizationId: "org_demo",
  fieldTaskAssignmentId: "assignment-1",
  rawMessageId: "raw-1",
  activityReportId: "report-1",
  status: "needs_validation" as const,
  createdAt: "2026-06-06T15:00:00.000Z",
  updatedAt: "2026-06-06T15:00:00.000Z"
};
