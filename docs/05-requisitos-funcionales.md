# Requisitos funcionales

## Ingesta de mensajes

El sistema debe recibir mensajes entrantes con:

- `organization_id`
- `sender_id` o telefono
- `timestamp`
- `message_type`
- `text`
- `audio_url` o `media_id`
- `image_url` o `media_id`
- `location`

Para MVP, priorizar texto y audio.

## Transcripcion de audio

Si el mensaje es audio:

1. Descargar archivo.
2. Convertir formato si hace falta.
3. Transcribir.
4. Guardar transcripcion.
5. Procesar transcripcion como texto.

Guardar:

- Texto transcripto.
- Idioma detectado.
- Duracion.
- Estado de procesamiento.
- Error si falla.

## Extraccion de datos

El extractor debe identificar:

- Si el mensaje es parte de actividad.
- Lugar o sede.
- Fecha.
- Programa.
- Tipo de actividad.
- Cantidad de personas.
- Entregas realizadas.
- Faltantes.
- Seguimientos.
- Proximos pasos.
- Observaciones.
- Posibles datos sensibles.

Regla critica: si un dato no esta presente, usar `null`. No inventar.

## Clasificacion de mensajes

Estados sugeridos:

- `activity_report`
- `clarification_answer`
- `evidence_photo`
- `location`
- `question`
- `irrelevant`
- `unprocessable`

Para MVP se puede asumir que todos los mensajes entrantes son partes, pero conviene dejar clasificacion simple.

## Confirmacion al usuario

La respuesta debe ser corta:

- Resumen breve.
- Pregunta si falta un dato critico.
- Error amable si no pudo procesar.

No mandar textos largos por WhatsApp.

## Bandeja de revision

Debe mostrar registros:

- Nuevos.
- Pendientes de validacion.
- Incompletos.
- Validados.
- Descartados.
- Duplicados.

Cada registro muestra:

- Mensaje original.
- Transcripcion.
- Datos extraidos.
- Confianza.
- Campos faltantes.
- Preguntas de aclaracion pendientes.
- Tareas de seguimiento abiertas.
- Alertas de privacidad.
- Acciones.

## Trabajo operativo

Cuando un parte queda incompleto, el sistema debe crear preguntas en
`missing_field_questions` para cada campo requerido faltante.

Cuando la extraccion detecta seguimientos, faltantes materiales o proxima accion,
el sistema debe crear tareas abiertas en `follow_up_tasks` con una clave estable
para no duplicarlas al reprocesar el parte.

El admin debe poder:

- Cerrar una tarea.
- Pedir aclaracion.
- Marcar un parte como duplicado.
- Descartar un parte.

## Metricas

Metricas del MVP:

- Actividades registradas.
- Personas alcanzadas.
- Actividades por sede.
- Actividades por programa.
- Faltantes detectados.
- Seguimientos pendientes.
- Partes incompletos.
- Registros validados.

## Exportacion

Debe permitir exportar:

- Registros validados a CSV.
- Registros incompletos a CSV.
- Resumen mensual a Markdown o CSV.
