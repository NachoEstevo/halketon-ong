# Privacidad, riesgos y limites

## Privacidad desde el dia uno

El producto puede recibir datos sensibles. Debe estar diseñado para minimizar datos, marcar riesgos y limitar acceso.

## Regla de minimizacion

No pedir nombres de beneficiarios si no son necesarios. Para impacto, muchas veces alcanza con metricas agregadas.

Correcto:

```text
12 personas atendidas, 3 derivaciones.
```

Sensible:

```text
Juan Perez con DNI X tiene VIH y necesita seguimiento.
```

## Tratamiento recomendado

- Marcar registro como sensible.
- Limitar acceso a admins autorizados.
- No incluir datos individuales en reportes agregados.
- Permitir borrar audio original.
- Registrar auditoria de quien vio o edito.
- No usar datos para entrenamiento sin consentimiento.

## Riesgos de producto

### Se vuelve otro canal mas

Mitigacion:

- Instalarlo como numero oficial de cierre.
- Que reemplace el parte actual.
- Permitir que un coordinador reenvie mensajes importantes.
- Mantener confirmaciones simples.

### Audios vagos o incompletos

Mitigacion:

- Registrar como incompleto.
- Preguntar una aclaracion.
- Mostrar confianza baja.
- Permitir validacion admin.

### Alucinacion de datos

Mitigacion:

- Nunca inventar.
- Usar `null`.
- Guardar transcripcion.
- Exigir validacion admin.
- Trazar cada metrica a registros validados.

### Costos de WhatsApp/API/IA

Mitigacion:

- Procesar solo partes recibidos.
- Respuestas minimas.
- Extraccion compacta.
- Retencion limitada de audios.
- CSV/Sheets antes que BI complejo.

### Dashboard demasiado complejo

Mitigacion:

- Tres superficies fuertes en MVP: bandeja, metricas, cierre mensual.
- No construir CRM.
- No construir tareas avanzadas hasta validar adopcion.

## Que no construir

- Otro Kobo.
- Otro Trello.
- Otro CRM.
- Bot que lee todos los grupos.
- App movil para voluntarios.
- Reportes automaticos sin validacion.
- Envio masivo.
- Gestion de donantes.
- Sistema clinico.
- Base sensible completa de beneficiarios.
- Plataforma todo-en-uno.

