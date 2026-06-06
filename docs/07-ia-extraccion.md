# IA, transcripcion y extraccion

## Principio

Usar IA solo donde reduce friccion real: transcribir audios y extraer datos estructurados desde lenguaje natural. No usar IA generativa como reemplazo de validacion humana.

## Regla critica

No inventar datos. Si un dato no aparece, devolver `null` y marcarlo como faltante si es importante.

## Prompt base de extraccion

```text
Extrae informacion estructurada del siguiente mensaje enviado por un voluntario o miembro de una ONG despues de una actividad.

Reglas:
- No inventes datos.
- Si un dato no aparece, devuelve null.
- Si hay cantidades aproximadas, marca estimated=true.
- Si detectas nombres completos, salud, menores, violencia, VIH, discapacidad u otra informacion sensible, marca sensitive_data_detected=true.
- Separa impacto, faltantes y seguimientos.
- Devuelve solo JSON valido.

Mensaje:
"{{message_text}}"

Estructura esperada:
{
  "is_activity_report": true,
  "date": null,
  "location": null,
  "program": null,
  "activity_type": null,
  "people_reached": null,
  "families_reached": null,
  "volunteers_count": null,
  "items_delivered": [],
  "missing_items": [],
  "follow_ups": [],
  "next_action": null,
  "notes": null,
  "sensitive_data_detected": false,
  "missing_required_fields": [],
  "confidence": 0.0
}
```

## Campos criticos MVP

- Tipo de actividad.
- Lugar o sede.
- Cantidad de personas o unidades alcanzadas.
- Fecha si no se puede inferir del timestamp.
- Seguimiento pendiente si existe.

No todos los registros tienen que tener todos los campos. La herramienta debe aceptar informacion imperfecta.

## Confianza

- Alta: datos claros y completos.
- Media: faltan campos menores o hay ambiguedad.
- Baja: mensaje dificil de interpretar.

Regla operativa:

- Alta: validacion simple.
- Media: alerta para revisar.
- Baja: revision manual.

## Aclaraciones

Generar una sola pregunta breve para completar el campo faltante mas importante. Si faltan demasiados datos, registrar como incompleto y dejar para admin.

## Sensibilidad

Marcar sensible si aparecen:

- Salud.
- Menores.
- Violencia.
- VIH.
- Discapacidad.
- Identidad de genero.
- Migracion.
- Situacion economica.
- Datos legales.
- Nombres completos.
- Telefonos.
- Direcciones.

