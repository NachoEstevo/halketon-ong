import { describe, expect, it } from "vitest";

import { ingestMessage } from "./ingest-message";
import { sampleMessages } from "@/lib/fixtures/sample-messages";
import type { ActivityReport, InboundMessage, RawMessage } from "@/lib/domain/types";

const inboundMessage: InboundMessage = {
  provider: "kapso",
  providerMessageId: "wamid_123",
  organizationId: "org_demo",
  senderPhone: "5491111111111",
  messageType: "text",
  text: sampleMessages[0].text,
  timestamp: "2026-06-05T18:30:00.000Z"
};

describe("ingestMessage", () => {
  it("persists raw message, extraction, report, and confirmation", async () => {
    const sentMessages: string[] = [];

    const result = await ingestMessage(inboundMessage, {
      repository: {
        createRawMessage: async () => rawMessage,
        createActivityReport: async () => activityReport
      },
      syncReportOperations: async () => ({ synced: true }),
      extractActivityReport: async () => sampleMessages[0].expectedExtraction,
      sendConfirmation: async ({ body }) => {
        sentMessages.push(body);
      },
      transcribeAudio: async () => {
        throw new Error("Should not transcribe text.");
      },
      downloadMedia: async () => {
        throw new Error("Should not download text media.");
      }
    });

    expect(result.report.status).toBe("pending_validation");
    expect(result.operations).toEqual({ synced: true });
    expect(sentMessages[0]).toContain("Pendiente de validacion");
  });

  it("downloads and transcribes audio before extraction", async () => {
    let extractedText = "";

    await ingestMessage(
      {
        ...inboundMessage,
        messageType: "audio",
        text: null,
        mediaId: "media_123"
      },
      {
        repository: {
          createRawMessage: async () => rawMessage,
          createActivityReport: async () => activityReport
        },
        syncReportOperations: async () => undefined,
        extractActivityReport: async (text) => {
          extractedText = text;
          return sampleMessages[0].expectedExtraction;
        },
        sendConfirmation: async () => undefined,
        downloadMedia: async () => ({
          audio: new ArrayBuffer(8),
          contentType: "audio/ogg",
          filename: "media_123.ogg"
        }),
        transcribeAudio: async () => ({ text: "Transcripcion real" })
      }
    );

    expect(extractedText).toBe("Transcripcion real");
  });

  it("marks the raw message failed when extraction fails", async () => {
    const statusUpdates: string[] = [];
    let createdReport = false;

    await expect(
      ingestMessage(inboundMessage, {
        repository: {
          createRawMessage: async () => rawMessage,
          createActivityReport: async () => {
            createdReport = true;
            return activityReport;
          },
          updateRawMessageProcessing: async (_rawMessageId, update) => {
            statusUpdates.push(
              `${update.processingStatus}:${update.processingError ?? ""}`
            );
            return rawMessage;
          }
        },
        extractActivityReport: async () => {
          throw new Error("OpenAI not configured");
        },
        sendConfirmation: async () => undefined,
        syncReportOperations: async () => undefined
      })
    ).rejects.toThrow("OpenAI not configured");

    expect(createdReport).toBe(false);
    expect(statusUpdates).toEqual([
      "extracting:",
      "failed:OpenAI not configured"
    ]);
  });

  it("returns existing reports for duplicate processed raw messages", async () => {
    const calls: string[] = [];

    const result = await ingestMessage(inboundMessage, {
      repository: {
        createRawMessage: async () => processedRawMessage,
        createActivityReport: async () => {
          calls.push("create-report");
          return activityReport;
        },
        findActivityReportByRawMessage: async () => activityReport,
        updateRawMessageProcessing: async () => {
          calls.push("update-raw");
          return processedRawMessage;
        }
      },
      extractActivityReport: async () => {
        calls.push("extract");
        return sampleMessages[0].expectedExtraction;
      },
      sendConfirmation: async () => {
        calls.push("send");
      },
      syncReportOperations: async () => {
        calls.push("sync");
      }
    });

    expect(result.report.id).toBe("report_1");
    expect(result.operations).toEqual({ idempotent: true });
    expect(calls).toEqual([]);
  });
});

const rawMessage: RawMessage = {
  id: "raw_1",
  organizationId: "org_demo",
  contactId: null,
  provider: "kapso",
  providerMessageId: "wamid_123",
  senderPhone: "5491111111111",
  senderExternalId: null,
  messageType: "text",
  text: sampleMessages[0].text,
  transcription: null,
  mediaUrl: null,
  receivedAt: "2026-06-05T18:30:00.000Z",
  processingStatus: "received",
  processingError: null
};

const processedRawMessage: RawMessage = {
  ...rawMessage,
  processingStatus: "processed"
};

const activityReport: ActivityReport = {
  id: "report_1",
  organizationId: "org_demo",
  rawMessageId: "raw_1",
  status: "pending_validation",
  validatedAt: null,
  validatedBy: null,
  ...sampleMessages[0].expectedExtraction
};
