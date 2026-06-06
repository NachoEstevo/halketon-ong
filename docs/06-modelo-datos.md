# Modelo de datos

## Organization

```json
{
  "id": "org_001",
  "name": "ONG Demo",
  "whatsapp_number": "+5491100000000",
  "settings": {
    "language": "es",
    "data_retention_days_audio": 30,
    "require_admin_validation": true
  }
}
```

## Contact

```json
{
  "id": "contact_001",
  "organization_id": "org_001",
  "name": "Maria",
  "phone": "+5491111111111",
  "role": "volunteer",
  "status": "active"
}
```

## RawMessage

```json
{
  "id": "msg_001",
  "organization_id": "org_001",
  "contact_id": "contact_001",
  "channel": "whatsapp",
  "message_type": "audio",
  "text": null,
  "transcription": "Terminamos la jornada en San Martin...",
  "media_url": "storage/audio/msg_001.ogg",
  "received_at": "2026-06-05T18:30:00Z",
  "processing_status": "processed"
}
```

## ActivityReport

```json
{
  "id": "report_001",
  "organization_id": "org_001",
  "raw_message_id": "msg_001",
  "status": "pending_validation",
  "confidence": 0.89,
  "date": "2026-06-05",
  "location": "San Martin",
  "program": "Alimentos",
  "activity_type": "Jornada",
  "people_reached": 34,
  "families_reached": null,
  "items_delivered": [
    { "item": "kits", "quantity": 28, "estimated": false }
  ],
  "missing_items": [
    { "item": "kits", "quantity": 6, "estimated": false }
  ],
  "follow_ups": [
    { "description": "Dos familias necesitan seguimiento", "quantity": 2, "sensitive": false }
  ],
  "next_action": "Volver el martes",
  "notes": null,
  "sensitive_data_detected": false,
  "missing_required_fields": [],
  "validated_at": null,
  "validated_by": null
}
```

## MissingFieldQuestion

```json
{
  "id": "question_001",
  "activity_report_id": "report_001",
  "organization_id": "org_001",
  "field": "people_reached",
  "question_text": "Cuantas personas participaron aproximadamente?",
  "status": "answered",
  "answer": "18"
}
```

## FollowUpTask

```json
{
  "id": "task_001",
  "activity_report_id": "report_001",
  "organization_id": "org_001",
  "source_key": "follow-up:0:dos-familias-necesitan-seguimiento",
  "title": "Seguimiento a 2 familias",
  "description": "Dos familias necesitan seguimiento despues de la jornada de San Martin.",
  "status": "open",
  "due_date": null,
  "owner_id": null
}
```

## Estados recomendados

### `RawMessage.processing_status`

- `received`
- `transcribing`
- `transcribed`
- `extracting`
- `processed`
- `failed`
- `manual_review`

### `ActivityReport.status`

- `pending_validation`
- `incomplete`
- `validated`
- `discarded`
- `duplicate`
- `insufficient`

### `MissingFieldQuestion.status`

- `pending`
- `answered`
- `dismissed`

### `FollowUpTask.status`

- `open`
- `closed`
- `cancelled`
