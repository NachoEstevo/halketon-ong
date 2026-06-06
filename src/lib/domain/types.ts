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

export type ContactStatus = "active" | "inactive";

export type FieldTaskStatus =
  | "draft"
  | "ready"
  | "awaiting_check_in"
  | "checked_in"
  | "assigned"
  | "reporting"
  | "reported"
  | "needs_review"
  | "closed"
  | "cancelled";

export type FieldTaskPriority = "low" | "normal" | "high";

export type FieldTaskAssignmentStatus =
  | "pending_check_in"
  | "checked_in"
  | "assignment_sent"
  | "in_progress"
  | "reported"
  | "needs_review"
  | "closed"
  | "cancelled";

export type VolunteerCheckInType = "greeting" | "arrival" | "location" | "manual";

export type VolunteerCheckInMatchedStatus =
  | "matched"
  | "no_pending_assignment"
  | "ambiguous"
  | "late";

export type FieldTaskReportStatus =
  | "received"
  | "extracted"
  | "needs_validation"
  | "validated"
  | "rejected";

export type OnboardingStatus =
  | "in_progress"
  | "blocked_support"
  | "ready_to_test"
  | "completed";

export type OnboardingStepStatus =
  | "pending"
  | "active"
  | "completed"
  | "blocked"
  | "skipped";

export type WhatsAppConnectionStatus =
  | "not_started"
  | "setup_link_created"
  | "connected"
  | "webhook_pending"
  | "blocked_support"
  | "failed";

export type WhatsAppSetupMode =
  | "existing_number"
  | "provision_new"
  | "support";

export type ReportAdminAction =
  | "discard"
  | "mark_duplicate"
  | "request_clarification";

export interface Contact {
  id: string;
  organizationId: string;
  externalId: string | null;
  name: string | null;
  phone: string | null;
  role: string;
  status: ContactStatus;
  createdAt: string;
  updatedAt: string;
}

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

export interface FieldTask {
  id: string;
  organizationId: string;
  title: string;
  description: string | null;
  locationLabel: string | null;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  status: FieldTaskStatus;
  priority: FieldTaskPriority;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FieldTaskAssignment {
  id: string;
  organizationId: string;
  fieldTaskId: string;
  contactId: string;
  status: FieldTaskAssignmentStatus;
  assignmentMessage: string | null;
  assignedAt: string | null;
  deliveredAt: string | null;
  lastWhatsappMessageId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerCheckIn {
  id: string;
  organizationId: string;
  contactId: string | null;
  fieldTaskAssignmentId: string | null;
  rawMessageId: string | null;
  checkInType: VolunteerCheckInType;
  matchedStatus: VolunteerCheckInMatchedStatus;
  createdAt: string;
}

export interface FieldTaskReport {
  id: string;
  organizationId: string;
  fieldTaskAssignmentId: string;
  rawMessageId: string | null;
  activityReportId: string | null;
  status: FieldTaskReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FieldTaskListItem {
  task: FieldTask;
  assignment: FieldTaskAssignment;
  contact: Contact;
  report: FieldTaskReport | null;
  latestCheckIn: VolunteerCheckIn | null;
}

export interface OnboardingSession {
  id: string;
  organizationId: string;
  status: OnboardingStatus;
  currentStep: number;
  completedSteps: number[];
  firstReportId: string | null;
  supportReason: string | null;
  supportOwner: string | null;
  createdByEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppConnection {
  id: string;
  organizationId: string;
  provider: "kapso";
  status: WhatsAppConnectionStatus;
  setupMode: WhatsAppSetupMode;
  phoneNumberId: string | null;
  displayPhoneNumber: string | null;
  setupLinkUrl: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  connectedAt: string | null;
}

export interface OnboardingState {
  session: OnboardingSession | null;
  whatsappConnection: WhatsAppConnection | null;
}
