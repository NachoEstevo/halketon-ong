# Estado actual y backlog

## Estado actual

El producto ya tiene una primera superficie real, sin almacenamiento mock:

- Next.js App Router con TypeScript.
- Neon Postgres como persistencia server-side.
- Schema `paisanos` con organizaciones, contactos, mensajes crudos, partes, preguntas faltantes, tareas de seguimiento, tareas de campo y auditoria.
- Webhook Kapso para mensajes entrantes.
- Descarga de media Kapso para audio.
- Transcripcion OpenAI para audio.
- Extraccion OpenAI con schema estructurado.
- `RawMessage` y `ActivityReport` persistidos en Postgres.
- Manejo de error de procesamiento: si transcripcion/extraccion falla, el raw message queda en `failed` con error.
- Preguntas automaticas en `missing_field_questions` para campos requeridos faltantes.
- Tareas automaticas en `follow_up_tasks` desde seguimientos, faltantes materiales y proxima accion.
- Bandeja de partes.
- Detalle de parte con fuente original, transcripcion y campos extraidos.
- Detalle de parte con preguntas pendientes y tareas abiertas.
- Edicion y aprobacion manual.
- Acciones admin para pedir aclaracion, marcar duplicado, descartar y cerrar tareas.
- Flujo de coordinacion: crear tareas de campo, asignarlas a voluntarios y esperar check-in por WhatsApp antes de enviar instrucciones.
- Link real entre check-in, tarea de campo, parte final y dashboard de coordinadores.
- Auditoria de cambios de partes.
- Metricas basadas en registros validados y tareas abiertas persistidas.
- Panel de tareas de campo en el dashboard principal.
- Cierre mensual textual.
- Exportacion CSV de validados e incompletos.
- Intake tester interno que usa el mismo pipeline real.
- Wizard de onboarding en `/onboarding` con 7 pasos: organizacion, WhatsApp, coordinadores, programas/sedes, contactos, prueba real e invitaciones.
- Persistencia de onboarding, invitaciones y conexiones WhatsApp en Neon.
- Setup links de Kapso Platform para conectar WhatsApp sin pedir credenciales tecnicas a la ONG.
- Webhooks de onboarding Kapso para marcar conexiones exitosas, fallidas o pendientes de soporte.
- Gate de activacion: el onboarding se completa solo cuando un mensaje real de WhatsApp genera un `ActivityReport` visible en dashboard.

## Demo local vigente

La demo local puede correr contra Neon real con:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
DATABASE_URL=
DEMO_ORGANIZATION_ID=org_demo
```

Para ingesta y extraccion real tambien hacen falta:

```env
OPENAI_API_KEY=
OPENAI_TRANSCRIPTION_MODEL=gpt-4o-mini-transcribe
OPENAI_EXTRACTION_MODEL=gpt-5-mini
KAPSO_API_KEY=
KAPSO_WEBHOOK_SECRET=
KAPSO_PHONE_NUMBER_ID=
```

La pantalla de dashboard no debe requerir OpenAI ni Kapso para leer datos ya guardados.
El onboarding de WhatsApp por setup link usa `KAPSO_API_KEY` y `NEXT_PUBLIC_APP_URL`; no requiere un `KAPSO_PHONE_NUMBER_ID` fijo para organizaciones nuevas. `KAPSO_PHONE_NUMBER_ID` sigue siendo util como fallback/demo mientras no haya una conexion asociada a una organizacion.

## Pendiente critico

1. Aplicar `neon/schema.sql` en el proyecto Neon de Traza antes de usar `/onboarding` en deploy.
2. Completar credenciales reales de OpenAI y Kapso Platform en entorno local/deploy.
3. Configurar `NEXT_PUBLIC_APP_URL` publico para redirects de setup links Kapso.
4. Probar setup link Kapso end-to-end con una organizacion nueva.
5. Probar webhook Kapso con resolucion real por `phone_number_id`, sin depender de `DEMO_ORGANIZATION_ID`.
6. Probar check-in real de voluntario: saludo por WhatsApp -> envio de tarea -> reporte final vinculado.
7. Probar audio real end-to-end: Kapso media -> OpenAI transcription -> extraction -> dashboard.
8. Agregar auth/roles para coordinadores antes de un piloto con datos reales sensibles.
9. Definir retencion y borrado de audio/media original.
10. Responder preguntas faltantes desde dashboard y aplicar esas respuestas al parte.
11. Registrar `actor_user_id` real en auditoria cuando auth este disponible.
12. Definir templates aprobados por WhatsApp para recontacto fuera de la ventana de 24 horas.

## Siguiente bloque recomendado

Prioridad 1: cerrar ingesta real.

- Completar `OPENAI_API_KEY` y credenciales Kapso fuera del repo.
- Enviar un mensaje real al webhook.
- Guardar una corrida de prueba en Neon.
- Verificar confirmacion de WhatsApp.
- Crear una tarea de campo para un voluntario real y validar el check-in.
- Documentar payload real recibido por Kapso, sin secretos ni datos personales.

Prioridad 2: preparar piloto seguro.

- Login minimo para coordinadores.
- Roles simples por organizacion.
- Audit actor real para aprobaciones y acciones admin.
- Politica de datos sensibles.
- Export para financiadores o direccion.
- Ejecutar checklist de piloto del onboarding: datos minimos, setup link, mensaje real, primer parte, invitaciones y handoff de soporte.
