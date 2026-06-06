import type {
  ActivityReport,
  ExtractedActivityReport,
  InboundMessage,
  RawMessage,
  ReportStatus
} from "@/lib/domain/types";

export interface CreateActivityReportInput {
  organizationId: string;
  rawMessageId: string;
  extraction: ExtractedActivityReport;
}

export type RawMessageRow = {
  id: string;
  organization_id: string;
  contact_id: string | null;
  provider: RawMessage["provider"];
  provider_message_id: string | null;
  sender_phone: string | null;
  sender_external_id: string | null;
  message_type: RawMessage["messageType"];
  text: string | null;
  transcription: string | null;
  media_id?: string | null;
  media_url: string | null;
  storage_path?: string | null;
  received_at: string | Date;
  processing_status: RawMessage["processingStatus"];
  processing_error?: string | null;
};

export type ActivityReportRow = {
  id: string;
  organization_id: string;
  raw_message_id: string;
  status: ReportStatus;
  confidence: number | string;
  date: string | Date | null;
  location: string | null;
  program: string | null;
  activity_type: string | null;
  people_reached: number | null;
  families_reached: number | null;
  volunteers_count: number | null;
  items_delivered: ExtractedActivityReport["items_delivered"];
  missing_items: ExtractedActivityReport["missing_items"];
  follow_ups: ExtractedActivityReport["follow_ups"];
  next_action: string | null;
  notes: string | null;
  sensitive_data_detected: boolean;
  missing_required_fields: string[];
  validated_at: string | Date | null;
  validated_by: string | null;
};

function statusForExtraction(extraction: ExtractedActivityReport): ReportStatus {
  if (!extraction.is_activity_report) {
    return "insufficient";
  }

  if (extraction.missing_required_fields.length > 0) {
    return "incomplete";
  }

  return "pending_validation";
}

export function toRawMessageInsert(message: InboundMessage) {
  return {
    organization_id: message.organizationId,
    provider: message.provider,
    provider_message_id: message.providerMessageId ?? null,
    sender_phone: message.senderPhone,
    sender_external_id: message.senderExternalId ?? null,
    message_type: message.messageType,
    text: message.text ?? null,
    media_id: message.mediaId ?? null,
    media_url: message.mediaUrl ?? null,
    raw_payload: message.rawPayload ?? {},
    received_at: message.timestamp,
    processing_status: "received"
  };
}

export function toActivityReportInsert(input: CreateActivityReportInput) {
  const { extraction } = input;

  return {
    organization_id: input.organizationId,
    raw_message_id: input.rawMessageId,
    status: statusForExtraction(extraction),
    confidence: extraction.confidence,
    date: extraction.date,
    location: extraction.location,
    program: extraction.program,
    activity_type: extraction.activity_type,
    people_reached: extraction.people_reached,
    families_reached: extraction.families_reached,
    volunteers_count: extraction.volunteers_count,
    items_delivered: extraction.items_delivered,
    missing_items: extraction.missing_items,
    follow_ups: extraction.follow_ups,
    next_action: extraction.next_action,
    notes: extraction.notes,
    sensitive_data_detected: extraction.sensitive_data_detected,
    missing_required_fields: extraction.missing_required_fields
  };
}

export function mapRawMessageRow(row: RawMessageRow): RawMessage {
  return {
    id: row.id,
    organizationId: row.organization_id,
    contactId: row.contact_id,
    provider: row.provider,
    providerMessageId: row.provider_message_id,
    senderPhone: row.sender_phone,
    senderExternalId: row.sender_external_id,
    messageType: row.message_type,
    text: row.text,
    transcription: row.transcription,
    mediaUrl: row.media_url,
    receivedAt: requiredTimestampString(row.received_at),
    processingStatus: row.processing_status,
    processingError: row.processing_error ?? null
  };
}

export function mapActivityReportRow(row: ActivityReportRow): ActivityReport {
  return {
    id: row.id,
    organizationId: row.organization_id,
    rawMessageId: row.raw_message_id,
    status: row.status,
    is_activity_report: row.status !== "insufficient",
    confidence: Number(row.confidence),
    date: dateString(row.date),
    location: row.location,
    program: row.program,
    activity_type: row.activity_type,
    people_reached: row.people_reached,
    families_reached: row.families_reached,
    volunteers_count: row.volunteers_count,
    items_delivered: row.items_delivered,
    missing_items: row.missing_items,
    follow_ups: row.follow_ups,
    next_action: row.next_action,
    notes: row.notes,
    sensitive_data_detected: row.sensitive_data_detected,
    missing_required_fields: row.missing_required_fields,
    validatedAt: timestampString(row.validated_at),
    validatedBy: row.validated_by
  };
}

function dateString(value: string | Date | null) {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function timestampString(value: string | Date | null) {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value.toISOString() : value;
}

function requiredTimestampString(value: string | Date) {
  return value instanceof Date ? value.toISOString() : value;
}
