import { describe, expect, it } from "vitest";

import {
  mapActivityReportRow,
  mapRawMessageRow,
  toActivityReportInsert,
  toRawMessageInsert
} from "./reports-mappers";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import type { DatabaseClient } from "@/lib/database/client";
import { sampleMessages } from "@/lib/fixtures/sample-messages";

describe("reports repository mapping", () => {
  it("maps inbound messages to raw_messages inserts without inventing sender data", () => {
    expect(
      toRawMessageInsert({
        provider: "kapso",
        providerMessageId: "wamid_123",
        organizationId: "org_demo",
        senderPhone: null,
        senderExternalId: "business_scoped_user_123",
        messageType: "text",
        text: "Parte de prueba",
        timestamp: "2026-06-05T18:30:00.000Z",
        rawPayload: { event: "message" }
      })
    ).toMatchObject({
      organization_id: "org_demo",
      sender_phone: null,
      sender_external_id: "business_scoped_user_123",
      provider_message_id: "wamid_123"
    });
  });

  it("keeps raw message creation idempotent for webhook retries", async () => {
    const queries: string[] = [];
    const client: DatabaseClient = {
      async query<T extends Record<string, unknown>>(queryText: string) {
        queries.push(queryText);
        return [
          {
            id: "msg_1",
            organization_id: "org_demo",
            contact_id: null,
            provider: "kapso",
            provider_message_id: "wamid_123",
            sender_phone: "541100000001",
            sender_external_id: null,
            message_type: "text",
            text: "Llegue",
            transcription: null,
            media_url: null,
            received_at: "2026-06-06T18:30:00.000Z",
            processing_status: "received",
            processing_error: null
          }
        ] as unknown as T[];
      }
    };

    await createReportsRepository(client).createRawMessage({
      provider: "kapso",
      providerMessageId: "wamid_123",
      organizationId: "org_demo",
      senderPhone: "541100000001",
      messageType: "text",
      text: "Llegue",
      timestamp: "2026-06-06T18:30:00.000Z",
      rawPayload: { event: "message" }
    });

    expect(queries[0]).toContain("on conflict");
    expect(queries[0]).toContain("provider_message_id");
  });

  it("maps extraction output to an activity_reports insert", () => {
    const extraction = sampleMessages[0].expectedExtraction;

    expect(
      toActivityReportInsert({
        organizationId: "org_demo",
        rawMessageId: "00000000-0000-0000-0000-000000000001",
        extraction
      })
    ).toMatchObject({
      status: "pending_validation",
      location: "San Martin",
      items_delivered: [{ item: "kits", quantity: 28, estimated: false }],
      missing_required_fields: []
    });
  });

  it("maps insufficient extractions to insufficient reports", () => {
    const extraction = sampleMessages[3].expectedExtraction;

    expect(
      toActivityReportInsert({
        organizationId: "org_demo",
        rawMessageId: "00000000-0000-0000-0000-000000000002",
        extraction
      }).status
    ).toBe("insufficient");
  });

  it("maps Postgres rows back to domain objects", () => {
    expect(
      mapRawMessageRow({
        id: "msg_1",
        organization_id: "org_demo",
        contact_id: null,
        provider: "kapso",
        provider_message_id: "wamid_123",
        sender_phone: null,
        sender_external_id: "business_scoped_user_123",
        message_type: "text",
        text: "Parte",
        transcription: null,
        media_url: null,
        received_at: "2026-06-05T18:30:00.000Z",
        processing_status: "processed",
        processing_error: null
      })
    ).toMatchObject({
      organizationId: "org_demo",
      senderPhone: null,
      senderExternalId: "business_scoped_user_123",
      processingStatus: "processed",
      processingError: null
    });

    expect(
      mapActivityReportRow({
        id: "report_1",
        organization_id: "org_demo",
        raw_message_id: "msg_1",
        status: "pending_validation",
        confidence: 0.9,
        date: null,
        location: "San Martin",
        program: null,
        activity_type: "jornada",
        people_reached: 34,
        families_reached: null,
        volunteers_count: null,
        items_delivered: [],
        missing_items: [],
        follow_ups: [],
        next_action: null,
        notes: null,
        sensitive_data_detected: false,
        missing_required_fields: [],
        validated_at: null,
        validated_by: null
      })
    ).toMatchObject({
      id: "report_1",
      organizationId: "org_demo",
      people_reached: 34
    });
  });
});
