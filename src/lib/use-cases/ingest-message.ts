import "server-only";

import type {
  ActivityReport,
  ExtractedActivityReport,
  InboundMessage,
  RawMessage
} from "@/lib/domain/types";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { buildConfirmationMessage } from "@/lib/services/confirmation-message";
import { downloadKapsoMedia, sendKapsoText } from "@/lib/services/kapso-provider";
import { extractActivityReport } from "@/lib/services/extraction-service";
import { transcribeAudioWithOpenAI } from "@/lib/services/openai-transcription-service";
import { syncReportOperations } from "@/lib/use-cases/sync-report-operations";

interface DownloadedMedia {
  audio: ArrayBuffer;
  contentType: string;
  filename: string;
}

interface IngestDependencies {
  repository?: {
    createRawMessage(message: InboundMessage): Promise<RawMessage>;
    createActivityReport(input: {
      organizationId: string;
      rawMessageId: string;
      extraction: ExtractedActivityReport;
    }): Promise<ActivityReport>;
    findActivityReportByRawMessage?: (
      rawMessageId: string
    ) => Promise<ActivityReport | null>;
    updateRawMessageProcessing?: (
      rawMessageId: string,
      update: {
        transcription?: string;
        processingStatus: RawMessage["processingStatus"];
        processingError?: string;
      }
    ) => Promise<RawMessage>;
  };
  extractActivityReport?: (text: string) => Promise<ExtractedActivityReport>;
  sendConfirmation?: (message: { to: string; body: string }) => Promise<unknown>;
  downloadMedia?: (mediaId: string) => Promise<DownloadedMedia>;
  transcribeAudio?: (media: DownloadedMedia) => Promise<{ text: string }>;
  syncReportOperations?: (report: ActivityReport) => Promise<unknown>;
}

export async function ingestMessage(
  message: InboundMessage,
  dependencies: IngestDependencies = {}
) {
  const repository = dependencies.repository ?? createReportsRepository();
  const rawMessage = await repository.createRawMessage(message);

  if (rawMessage.processingStatus === "processed") {
    const report = await repository.findActivityReportByRawMessage?.(rawMessage.id);
    if (report) {
      return {
        rawMessage,
        report,
        operations: { idempotent: true },
        confirmation: buildConfirmationMessage(report)
      };
    }
  }

  let extraction: ExtractedActivityReport;
  let report: ActivityReport;
  let operations: unknown;

  try {
    await repository.updateRawMessageProcessing?.(rawMessage.id, {
      processingStatus: message.messageType === "audio" ? "transcribing" : "extracting"
    });

    const textForExtraction = await resolveTextForExtraction(
      message,
      rawMessage,
      dependencies,
      repository
    );

    if (message.messageType === "audio") {
      await repository.updateRawMessageProcessing?.(rawMessage.id, {
        processingStatus: "extracting"
      });
    }

    extraction = await (dependencies.extractActivityReport ??
      extractActivityReport)(textForExtraction);
    report = await repository.createActivityReport({
      organizationId: message.organizationId,
      rawMessageId: rawMessage.id,
      extraction
    });
    operations = await (dependencies.syncReportOperations ??
      syncReportOperations)(report);

    await repository.updateRawMessageProcessing?.(rawMessage.id, {
      processingStatus: "processed"
    });
  } catch (error) {
    await repository.updateRawMessageProcessing?.(rawMessage.id, {
      processingStatus: "failed",
      processingError: errorMessage(error)
    });
    throw error;
  }

  const confirmation = buildConfirmationMessage(extraction);
  if (message.senderPhone) {
    await (dependencies.sendConfirmation ?? sendKapsoText)({
      to: message.senderPhone,
      body: confirmation
    });
  }

  return {
    rawMessage,
    report,
    operations,
    confirmation
  };
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "No se pudo procesar el parte.";
}

async function resolveTextForExtraction(
  message: InboundMessage,
  rawMessage: RawMessage,
  dependencies: IngestDependencies,
  repository: NonNullable<IngestDependencies["repository"]>
) {
  if (message.messageType === "text" && message.text) {
    return message.text;
  }

  if (message.messageType !== "audio" || !message.mediaId) {
    throw new Error("Inbound message has no text or supported audio media.");
  }

  const downloadMedia =
    dependencies.downloadMedia ??
    ((mediaId: string) => downloadKapsoMedia({ mediaId }));
  const media = await downloadMedia(message.mediaId);
  const transcription = await (dependencies.transcribeAudio ??
    transcribeAudioWithOpenAI)(media);

  await repository.updateRawMessageProcessing?.(rawMessage.id, {
    transcription: transcription.text,
    processingStatus: "transcribed"
  });

  return transcription.text;
}
