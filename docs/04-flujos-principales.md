# Flujos principales

## 1. Parte por texto

1. Voluntario manda parte por WhatsApp.
2. Backend recibe el mensaje.
3. Se guarda `RawMessage`.
4. Extractor genera `ActivityReport`.
5. Sistema crea preguntas y tareas operativas si corresponde.
6. Bot confirma con resumen corto.
7. Reporte queda pendiente de validacion.
8. Admin valida o corrige.
9. Metricas se actualizan.

### Ejemplo

Input:

```text
Terminamos la jornada en San Martin. Vinieron 34 personas, entregamos 28 kits, faltaron 6, hubo dos familias para seguimiento y volvemos el martes.
```

Respuesta:

```text
Registrado. Detecte: San Martin · jornada · 34 personas · 28 kits · 2 seguimientos. Pendiente de validacion.
```

## 2. Parte por audio

1. Voluntario envia audio.
2. Sistema descarga o recibe media.
3. Se transcribe el audio.
4. Se guarda transcripcion.
5. Se procesa como texto.
6. Se responde con resumen corto o pregunta de aclaracion.

## 3. Pregunta de aclaracion

Si falta un dato critico, el sistema hace como maximo una o dos preguntas.

Input:

```text
Hoy hicimos apoyo escolar en Moreno. Faltaron cuadernos y hay tres chicos para seguimiento.
```

Respuesta:

```text
Registre apoyo escolar en Moreno. ¿Cuantas personas participaron aproximadamente?
```

Regla: si el usuario responde "no se", guardar como faltante. No inventar.

## 4. Validacion admin

El admin puede:

- Aprobar.
- Editar.
- Marcar como duplicado.
- Pedir aclaracion.
- Descartar.
- Revisar preguntas faltantes generadas automaticamente.
- Cerrar tareas de seguimiento generadas automaticamente.

## 5. Cierre mensual

1. Admin selecciona mes.
2. Sistema toma solo registros validados.
3. Calcula metricas.
4. Genera resumen textual simple.
5. Permite exportar CSV.
