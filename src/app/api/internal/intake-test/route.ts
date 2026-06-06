import { NextResponse } from "next/server";

import type { InboundMessage } from "@/lib/domain/types";
import { getAppEnv } from "@/lib/config/env";
import { ingestMessage } from "@/lib/use-cases/ingest-message";

export async function POST(request: Request) {
  try {
    const env = getAppEnv();
    const formData = await request.formData();
    const text = stringValue(formData.get("text"));
    const audio = fileValue(formData.get("audio"));
    const now = new Date().toISOString();
    const message = buildInternalMessage({ env, text, audio, now });
    const result = await ingestMessage(message, audio ? audioDependencies(audio) : {});

    return NextResponse.json({
      rawMessageId: result.rawMessage.id,
      reportId: result.report.id,
      status: result.report.status,
      confirmation: result.confirmation,
      extracted: result.report
    });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 400 });
  }
}

function buildInternalMessage({
  env,
  text,
  audio,
  now
}: {
  env: ReturnType<typeof getAppEnv>;
  text: string | null;
  audio: File | null;
  now: string;
}): InboundMessage {
  if (audio) {
    return {
      provider: "internal",
      providerMessageId: `internal_audio_${crypto.randomUUID()}`,
      organizationId: env.DEMO_ORGANIZATION_ID,
      senderPhone: null,
      senderExternalId: "internal_tester",
      messageType: "audio",
      text: null,
      mediaId: audio.name || "internal-audio",
      timestamp: now,
      rawPayload: { source: "intake-tester", filename: audio.name }
    };
  }

  if (!text) {
    throw new Error("Enviar texto o audio.");
  }

  return {
    provider: "internal",
    providerMessageId: `internal_text_${crypto.randomUUID()}`,
    organizationId: env.DEMO_ORGANIZATION_ID,
    senderPhone: null,
    senderExternalId: "internal_tester",
    messageType: "text",
    text,
    timestamp: now,
    rawPayload: { source: "intake-tester" }
  };
}

function audioDependencies(audio: File) {
  return {
    downloadMedia: async () => ({
      audio: await audio.arrayBuffer(),
      contentType: audio.type || "audio/ogg",
      filename: audio.name || "internal-audio.ogg"
    })
  };
}

function stringValue(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function fileValue(value: FormDataEntryValue | null) {
  return value instanceof File && value.size > 0 ? value : null;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "No se pudo procesar el parte.";
}
