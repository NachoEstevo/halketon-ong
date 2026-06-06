import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { WhatsAppClient } from "@kapso/whatsapp-cloud-api";
import { normalizeWebhook, verifySignature } from "@kapso/whatsapp-cloud-api/server";

import type { InboundMessage, MessageType } from "@/lib/domain/types";
import { getKapsoEnv, getKapsoWebhookEnv } from "@/lib/config/env";

type WebhookMessage = {
  id?: string;
  from?: string;
  to?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  audio?: { id?: string; link?: string };
  image?: { id?: string; link?: string; caption?: string };
  location?: {
    latitude?: number;
    longitude?: number;
    name?: string;
    address?: string;
  };
  kapso?: {
    phoneNumber?: string;
    mediaUrl?: string;
    mediaData?: { url?: string };
  };
};

export function createKapsoClient() {
  const env = getKapsoEnv();

  return new WhatsAppClient({
    baseUrl: "https://api.kapso.ai/meta/whatsapp",
    kapsoApiKey: env.KAPSO_API_KEY
  });
}

export function verifyKapsoWebhookSignature(
  rawBody: string,
  signatureHeaders?:
    | string
    | {
        kapsoSignatureHeader?: string;
        metaSignatureHeader?: string;
      }
) {
  const env = getKapsoWebhookEnv();
  const metaSignatureHeader =
    typeof signatureHeaders === "string"
      ? signatureHeaders
      : signatureHeaders?.metaSignatureHeader;
  const kapsoSignatureHeader =
    typeof signatureHeaders === "string"
      ? undefined
      : signatureHeaders?.kapsoSignatureHeader;

  if (verifyKapsoSignature(rawBody, kapsoSignatureHeader, env.KAPSO_WEBHOOK_SECRET)) {
    return true;
  }

  return verifySignature({
    appSecret: env.KAPSO_WEBHOOK_SECRET,
    rawBody,
    signatureHeader: metaSignatureHeader
  });
}

export function parseKapsoInboundMessages({
  organizationId,
  payload
}: {
  organizationId: string;
  payload: unknown;
}): InboundMessage[] {
  const normalized = normalizeWebhook(payload);

  return (normalized.messages as WebhookMessage[]).map((message) => {
    const messageType = toMessageType(message.type);
    const senderPhone = message.from ?? null;
    const senderExternalId = senderPhone
      ? null
      : message.kapso?.phoneNumber ?? message.to ?? null;

    return {
      provider: "kapso",
      providerMessageId: message.id,
      organizationId,
      senderPhone,
      senderExternalId,
      messageType,
      text: message.text?.body ?? locationText(message),
      mediaId: mediaIdFor(message),
      mediaUrl: message.kapso?.mediaUrl ?? message.kapso?.mediaData?.url ?? null,
      timestamp: timestampToIso(message.timestamp),
      rawPayload: message
    };
  });
}

export function phoneNumberIdFromKapsoPayload(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const direct = (payload as { phone_number_id?: unknown }).phone_number_id;
  if (typeof direct === "string" && direct) {
    return direct;
  }

  const entry = (payload as { entry?: unknown }).entry;
  if (!Array.isArray(entry)) {
    return null;
  }

  for (const item of entry) {
    const changes = (item as { changes?: unknown }).changes;
    if (!Array.isArray(changes)) continue;
    for (const change of changes) {
      const value = (change as { value?: unknown }).value;
      const metadata = (value as { metadata?: { phone_number_id?: unknown } } | null)
        ?.metadata;
      if (typeof metadata?.phone_number_id === "string") {
        return metadata.phone_number_id;
      }
    }
  }

  return null;
}

export async function sendKapsoText({
  to,
  body,
  client = createKapsoClient()
}: {
  to: string;
  body: string;
  client?: WhatsAppClient;
}) {
  const env = getKapsoEnv();

  return client.messages.sendText({
    phoneNumberId: env.KAPSO_PHONE_NUMBER_ID,
    to,
    body
  });
}

export async function downloadKapsoMedia({
  mediaId,
  client = createKapsoClient()
}: {
  mediaId: string;
  client?: WhatsAppClient;
}) {
  const env = getKapsoEnv();
  const metadata = await client.media.get({
    mediaId,
    phoneNumberId: env.KAPSO_PHONE_NUMBER_ID
  });
  const audio = await client.media.download({
    mediaId,
    phoneNumberId: env.KAPSO_PHONE_NUMBER_ID,
    as: "arrayBuffer"
  });

  return {
    audio: audio as ArrayBuffer,
    contentType: metadata.mimeType,
    filename: `${mediaId}.${extensionForMimeType(metadata.mimeType)}`
  };
}

function toMessageType(type: string | undefined): MessageType {
  if (
    type === "text" ||
    type === "audio" ||
    type === "image" ||
    type === "location"
  ) {
    return type;
  }

  return "unknown";
}

function mediaIdFor(message: WebhookMessage) {
  return message.audio?.id ?? message.image?.id ?? null;
}

function locationText(message: WebhookMessage) {
  if (!message.location) {
    return null;
  }

  const parts = [
    message.location.name,
    message.location.address,
    message.location.latitude,
    message.location.longitude
  ].filter((part) => part !== undefined && part !== null);

  return parts.length > 0 ? `Ubicacion: ${parts.join(" · ")}` : null;
}

function timestampToIso(timestamp: string | undefined) {
  if (!timestamp) {
    return new Date().toISOString();
  }

  const date = /^\d+$/.test(timestamp)
    ? new Date(Number(timestamp) * 1000)
    : new Date(timestamp);

  return date.toISOString();
}

function verifyKapsoSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string
) {
  if (!signatureHeader) {
    return false;
  }

  const receivedHex = signatureHeader.replace(/^sha256=/, "");
  if (!/^[a-f0-9]+$/i.test(receivedHex)) {
    return false;
  }

  const expectedHex = createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  const received = Buffer.from(receivedHex, "hex");
  const expected = Buffer.from(expectedHex, "hex");

  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

function extensionForMimeType(mimeType: string) {
  if (mimeType.includes("ogg")) {
    return "ogg";
  }

  if (mimeType.includes("webm")) {
    return "webm";
  }

  if (mimeType.includes("mpeg") || mimeType.includes("mp3")) {
    return "mp3";
  }

  if (mimeType.includes("mp4")) {
    return "mp4";
  }

  return "bin";
}
