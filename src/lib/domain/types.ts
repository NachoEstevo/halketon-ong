export type MessageProvider = "kapso" | "twilio" | "meta" | "internal";

export type MessageType = "text" | "audio" | "image" | "location" | "unknown";

export type ReportStatus =
  | "pending_validation"
  | "incomplete"
  | "validated"
  | "discarded"
  | "duplicate"
  | "insufficient";

export type RawMessageProcessingStatus =
  | "received"
  | "transcribing"
  | "transcribed"
  | "extracting"
  | "processed"
  | "failed"
  | "manual_review";

export type MissingFieldQuestionStatus = "pending" | "answered" | "dismissed";

export type FollowUpTaskStatus = "open" | "closed" | "cancelled";

export type ReportAdminAction =
  | "discard"
  | "mark_duplicate"
  | "request_clarification";

export interface InboundMessage {
  provider: MessageProvider;
  providerMessageId?: string;
  organizationId: string;
  senderPhone: string | null;
  senderExternalId?: string | null;
  messageType: MessageType;
  text?: string | null;
  mediaId?: string | null;
  mediaUrl?: string | null;
  timestamp: string;
  rawPayload?: unknown;
}

export interface RawMessage {
  id: string;
  organizationId: string;
  contactId: string | null;
  provider: MessageProvider;
  providerMessageId: string | null;
  senderPhone: string | null;
  senderExternalId: string | null;
  messageType: MessageType;
  text: string | null;
  transcription: string | null;
  mediaUrl: string | null;
  receivedAt: string;
  processingStatus: RawMessageProcessingStatus;
  processingError: string | null;
}

export interface ReportItem {
  item: string;
  quantity: number | null;
  estimated: boolean;
}

export interface FollowUp {
  description: string;
  quantity: number | null;
  sensitive: boolean;
}

export interface ExtractedActivityReport {
  is_activity_report: boolean;
  confidence: number;
  date: string | null;
  location: string | null;
  program: string | null;
  activity_type: string | null;
  people_reached: number | null;
  families_reached: number | null;
  volunteers_count: number | null;
  items_delivered: ReportItem[];
  missing_items: ReportItem[];
  follow_ups: FollowUp[];
  next_action: string | null;
  notes: string | null;
  sensitive_data_detected: boolean;
  missing_required_fields: string[];
}

export interface ActivityReport extends ExtractedActivityReport {
  id: string;
  organizationId: string;
  rawMessageId: string;
  status: ReportStatus;
  validatedAt: string | null;
  validatedBy: string | null;
}

export interface MissingFieldQuestion {
  id: string;
  organizationId: string;
  activityReportId: string;
  field: string;
  questionText: string;
  status: MissingFieldQuestionStatus;
  answer: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FollowUpTask {
  id: string;
  organizationId: string;
  activityReportId: string;
  sourceKey: string;
  title: string;
  description: string | null;
  status: FollowUpTaskStatus;
  dueDate: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}
