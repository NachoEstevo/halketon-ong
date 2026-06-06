# Arquitectura tecnica

## Stack sugerido

El material fuente propone este stack para MVP:

- Next.js App Router + TypeScript.
- Tailwind + shadcn/ui.
- Neon Postgres para persistencia server-side.
- OpenAI para transcripcion y extraccion.
- Kapso como proveedor WhatsApp inicial.
- Vercel.
- Jobs async con Inngest, Trigger.dev, QStash o equivalente.

Se puede cambiar el stack, pero esta es la base mas directa para una demo web rapida.

## Componentes

```text
WhatsApp / Kapso
  -> webhook o /api/inbound-message
  -> raw_messages
  -> job async
  -> transcripcion si audio
  -> extractor JSON
  -> activity_reports
  -> dashboard de validacion
  -> metricas + resumen + CSV
```

## Regla de webhook

El webhook debe responder rapido. Guardar evento, responder `200` y procesar en background.

## Provider de WhatsApp

```ts
export interface WhatsAppProvider {
  parseInboundEvent(payload: unknown): Promise<InboundMessage>;
  sendText(to: string, text: string): Promise<void>;
  getMediaUrl(mediaId: string): Promise<string>;
  downloadMedia(mediaId: string): Promise<Buffer>;
}
```

Implementar primero:

- `KapsoProvider` para integracion real.

Dejar para despues:

- `TwilioProvider`.
- `MetaProvider`.

## API interna sugerida

### Inbound message

`POST /api/inbound-message`

```json
{
  "organization_id": "org_001",
  "sender_phone": "+5491111111111",
  "message_type": "text",
  "text": "Terminamos la jornada en San Martin...",
  "media_url": null,
  "timestamp": "2026-06-05T18:30:00Z"
}
```

### Process message

`POST /api/messages/{id}/process`

```json
{
  "report_id": "report_001",
  "status": "pending_validation",
  "confidence": 0.89,
  "missing_required_fields": []
}
```

### List reports

`GET /api/reports?status=pending_validation`

### Validate report

`POST /api/reports/{id}/validate`

```json
{
  "validated_by": "user_001",
  "edits": {
    "people_reached": 34,
    "location": "San Martin"
  }
}
```

### Monthly summary

`POST /api/reports/monthly-summary`

```json
{
  "organization_id": "org_001",
  "month": "2026-06"
}
```

## Entorno interno de prueba

Para diagnostico se puede agregar una pantalla interna que envie mensajes al mismo use-case de ingesta:

```text
Intake tester interno
  -> mismo backend
  -> mismo extractor
  -> mismo dashboard
```

Debe usar Neon y OpenAI reales. Si se usa contenido de prueba, debe quedar marcado como fuente interna.
