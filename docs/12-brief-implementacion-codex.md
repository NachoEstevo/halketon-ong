# Brief de implementacion para Codex

## Objetivo

Construir un MVP llamado `whatsapp-impact-intake`.

Aunque el alcance inicial sea pequeño, la implementacion debe tratarse como producto real: integraciones reales, persistencia real, secretos fuera del repo y errores explicitos si falta configuracion.

## Stack base

- Next.js App Router.
- TypeScript.
- Tailwind.
- shadcn/ui.
- Neon Postgres.
- OpenAI para transcripcion y extraccion.
- Provider abstraction para WhatsApp.
- KapsoProvider como proveedor principal.

## Pantallas

1. `/intake-tester`
2. `/dashboard/reports`
3. `/dashboard/reports/[id]`
4. `/dashboard/metrics`
5. `/dashboard/monthly-summary`

## Flujo objetivo

Un voluntario manda texto/audio. El sistema crea `RawMessage`, transcribe si es audio, extrae `ActivityReport`, lo deja pendiente de validacion, permite aprobarlo, actualiza metricas, genera resumen mensual y exporta CSV.

## Reglas

- No inventar datos.
- Usar `null` si falta informacion.
- Marcar datos sensibles.
- Toda metrica debe venir de registros validados.
- Si falta `OPENAI_API_KEY`, fallar de forma clara; no usar extractor mock.
- Si falta configuracion de Neon o Kapso, fallar de forma clara; no usar almacenamiento ni proveedor mock.
- No incluir CRM, fundraising, pagos, Salesforce, app movil ni lectura de grupos.

## Variables sugeridas

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
DATABASE_URL=
OPENAI_API_KEY=
OPENAI_TRANSCRIPTION_MODEL=gpt-4o-mini-transcribe
OPENAI_EXTRACTION_MODEL=gpt-5-mini
KAPSO_API_KEY=
KAPSO_WEBHOOK_SECRET=
KAPSO_PHONE_NUMBER_ID=
DEMO_ORGANIZATION_ID=org_demo
```

## Tipos base

```ts
export type MessageType = "text" | "audio" | "image" | "location" | "unknown";

export type ReportStatus =
  | "pending_validation"
  | "incomplete"
  | "validated"
  | "discarded"
  | "duplicate"
  | "insufficient";

export interface InboundMessage {
  provider: "kapso" | "twilio" | "meta" | "internal";
  providerMessageId?: string;
  organizationId: string;
  senderPhone: string;
  messageType: MessageType;
  text?: string | null;
  mediaId?: string | null;
  mediaUrl?: string | null;
  timestamp: string;
  rawPayload?: unknown;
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
  items_delivered: { item: string; quantity: number | null; estimated: boolean }[];
  missing_items: { item: string; quantity: number | null; estimated: boolean }[];
  follow_ups: { description: string; quantity: number | null; sensitive: boolean }[];
  next_action: string | null;
  notes: string | null;
  sensitive_data_detected: boolean;
  missing_required_fields: string[];
}
```
