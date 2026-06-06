import "server-only";

import type {
  ActivityReport,
  FieldTaskAssignment,
  FieldTaskListItem,
  FieldTaskReport,
  InboundMessage,
  RawMessage,
  VolunteerCheckIn,
  VolunteerCheckInMatchedStatus
} from "@/lib/domain/types";
import { createContactsRepository } from "@/lib/persistence/contacts-repository";
import { createFieldTasksRepository } from "@/lib/persistence/field-tasks-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import {
  buildAssignmentMessage,
  buildNoAssignmentMessage,
  checkInTypeForMessage
} from "@/lib/services/field-task-messages";
import { sendKapsoText } from "@/lib/services/kapso-provider";
import { ingestMessage } from "@/lib/use-cases/ingest-message";

type ProcessInboundResult =
  | { kind: "field_check_in"; reportIds: string[]; assignmentId: string }
  | { kind: "unmatched_check_in"; reportIds: string[] }
  | { kind: "field_report"; reportIds: string[]; fieldTaskReport: FieldTaskReport }
  | { kind: "activity_report"; reportIds: string[]; report: ActivityReport }
  | { kind: "duplicate_message"; reportIds: string[] };

interface IngestResult {
  rawMessage: RawMessage;
  report: ActivityReport;
  operations: unknown;
  confirmation: string;
}

interface ProcessInboundDependencies {
  contactsRepository?: {
    findActiveByPhone(
      organizationId: string,
      phone: string | null
    ): Promise<{ id: string } | null>;
  };
  reportsRepository?: {
    createRawMessage(message: InboundMessage): Promise<RawMessage>;
    updateRawMessageProcessing?: (
      rawMessageId: string,
      update: {
        processingStatus: RawMessage["processingStatus"];
        processingError?: string;
      }
    ) => Promise<RawMessage>;
  };
  fieldTasksRepository?: {
    findPendingAssignmentsForContact(
      organizationId: string,
      contactId: string
    ): Promise<FieldTaskListItem[]>;
    findActiveAssignmentForContact(
      organizationId: string,
      contactId: string
    ): Promise<FieldTaskListItem | null>;
    recordCheckIn(input: {
      organizationId: string;
      contactId: string | null;
      assignmentId: string | null;
      rawMessageId: string | null;
      checkInType: NonNullable<ReturnType<typeof checkInTypeForMessage>>;
      matchedStatus: VolunteerCheckInMatchedStatus;
    }): Promise<VolunteerCheckIn>;
    markAssignmentSent(input: {
      assignmentId: string;
      assignmentMessage: string;
      whatsappMessageId?: string | null;
    }): Promise<FieldTaskAssignment>;
    linkReportToAssignment(input: {
      organizationId: string;
      assignmentId: string;
      rawMessageId: string;
      activityReportId: string;
    }): Promise<FieldTaskReport>;
  };
  sendText?: (message: { to: string; body: string }) => Promise<unknown>;
  ingestMessage?: (message: InboundMessage) => Promise<IngestResult>;
}

export async function processInboundMessage(
  message: InboundMessage,
  dependencies: ProcessInboundDependencies = {}
): Promise<ProcessInboundResult> {
  const contactsRepository =
    dependencies.contactsRepository ?? createContactsRepository();
  const reportsRepository =
    dependencies.reportsRepository ?? createReportsRepository();
  const fieldTasksRepository =
    dependencies.fieldTasksRepository ?? createFieldTasksRepository();
  const contact = await contactsRepository.findActiveByPhone(
    message.organizationId,
    message.senderPhone
  );
  const checkInType = checkInTypeForMessage(message);

  if (checkInType) {
    return handleCheckIn({
      message,
      contactId: contact?.id ?? null,
      checkInType,
      reportsRepository,
      fieldTasksRepository,
      sendText: dependencies.sendText ?? sendKapsoText
    });
  }

  if (contact) {
    const activeAssignment =
      await fieldTasksRepository.findActiveAssignmentForContact(
        message.organizationId,
        contact.id
      );

    if (activeAssignment) {
      const result = await (dependencies.ingestMessage ?? ingestMessage)(message);
      const fieldTaskReport = await fieldTasksRepository.linkReportToAssignment({
        organizationId: message.organizationId,
        assignmentId: activeAssignment.assignment.id,
        rawMessageId: result.rawMessage.id,
        activityReportId: result.report.id
      });

      return {
        kind: "field_report",
        reportIds: [result.report.id],
        fieldTaskReport
      };
    }
  }

  const result = await (dependencies.ingestMessage ?? ingestMessage)(message);
  return {
    kind: "activity_report",
    reportIds: [result.report.id],
    report: result.report
  };
}

async function handleCheckIn({
  message,
  contactId,
  checkInType,
  reportsRepository,
  fieldTasksRepository,
  sendText
}: {
  message: InboundMessage;
  contactId: string | null;
  checkInType: NonNullable<ReturnType<typeof checkInTypeForMessage>>;
  reportsRepository: NonNullable<ProcessInboundDependencies["reportsRepository"]>;
  fieldTasksRepository: NonNullable<
    ProcessInboundDependencies["fieldTasksRepository"]
  >;
  sendText: NonNullable<ProcessInboundDependencies["sendText"]>;
}) {
  const rawMessage = await reportsRepository.createRawMessage(message);
  if (rawMessage.processingStatus !== "received") {
    return { kind: "duplicate_message" as const, reportIds: [] };
  }
  const pendingAssignments = contactId
    ? await fieldTasksRepository.findPendingAssignmentsForContact(
        message.organizationId,
        contactId
      )
    : [];
  const matchedStatus = matchedStatusFor(pendingAssignments);

  await fieldTasksRepository.recordCheckIn({
    organizationId: message.organizationId,
    contactId,
    assignmentId:
      matchedStatus === "matched" ? pendingAssignments[0].assignment.id : null,
    rawMessageId: rawMessage.id,
    checkInType,
    matchedStatus
  });

  if (matchedStatus !== "matched") {
    if (message.senderPhone) {
      await sendText({ to: message.senderPhone, body: buildNoAssignmentMessage() });
    }
    await reportsRepository.updateRawMessageProcessing?.(rawMessage.id, {
      processingStatus: "manual_review"
    });
    return { kind: "unmatched_check_in" as const, reportIds: [] };
  }

  const assignment = pendingAssignments[0];
  const body = buildAssignmentMessage(assignment);
  const response = message.senderPhone
    ? await sendText({ to: message.senderPhone, body })
    : null;
  await fieldTasksRepository.markAssignmentSent({
    assignmentId: assignment.assignment.id,
    assignmentMessage: body,
    whatsappMessageId: whatsappMessageId(response)
  });
  await reportsRepository.updateRawMessageProcessing?.(rawMessage.id, {
    processingStatus: "processed"
  });

  return {
    kind: "field_check_in" as const,
    reportIds: [],
    assignmentId: assignment.assignment.id
  };
}

function matchedStatusFor(
  assignments: FieldTaskListItem[]
): VolunteerCheckInMatchedStatus {
  if (assignments.length === 1) return "matched";
  if (assignments.length > 1) return "ambiguous";
  return "no_pending_assignment";
}

function whatsappMessageId(response: unknown) {
  if (!response || typeof response !== "object") {
    return null;
  }
  const messages = (response as { messages?: Array<{ id?: unknown }> }).messages;
  const id = messages?.[0]?.id;
  return typeof id === "string" ? id : null;
}
