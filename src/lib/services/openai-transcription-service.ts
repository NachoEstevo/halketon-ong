import "server-only";

import OpenAI, { toFile } from "openai";

import { getOpenAIEnv } from "@/lib/config/env";
import { createOpenAIClient } from "@/lib/services/openai-extractor";

export interface TranscriptionResult {
  text: string;
}

export async function transcribeAudioWithOpenAI({
  audio,
  filename,
  contentType,
  client = createOpenAIClient()
}: {
  audio: ArrayBuffer;
  filename: string;
  contentType: string;
  client?: OpenAI;
}): Promise<TranscriptionResult> {
  const env = getOpenAIEnv();
  const file = await toFile(Buffer.from(audio), filename, {
    type: contentType
  });

  const result = await client.audio.transcriptions.create({
    model: env.OPENAI_TRANSCRIPTION_MODEL,
    file,
    language: "es",
    response_format: "json"
  });

  return { text: result.text };
}
