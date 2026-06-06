# Alcance MVP

## Objetivo del MVP

Demostrar que una ONG puede capturar informacion de impacto y operacion sin formularios largos ni una nueva app.

## Debe incluir

1. Integracion basica real con WhatsApp/Kapso.
2. Recepcion de mensajes de texto.
3. Recepcion de audios y transcripcion.
4. Extraccion estructurada de campos.
5. Deteccion de datos faltantes.
6. Respuesta breve de confirmacion.
7. Dashboard admin.
8. Validacion de registros.
9. Metricas basicas.
10. Exportacion CSV.
11. Generacion de resumen mensual simple.

## Entorno interno de prueba

El producto debe integrarse con WhatsApp/Kapso desde el inicio. Para desarrollo y soporte puede existir una pantalla interna de prueba:

- Envio manual de texto o audio al mismo pipeline de ingesta.
- Procesamiento real con Neon y OpenAI.
- Marca explicita de origen interno/test.
- Actualizacion del dashboard.

La pantalla interna no reemplaza la integracion real de WhatsApp.

## No incluir en MVP

- App movil propia.
- Login complejo para voluntarios.
- Beneficiarios complejos.
- Datos clinicos sensibles como sistema central.
- Envio masivo.
- Campanas de donantes.
- Pagos.
- Salesforce real.
- Permisos complejos.
- Multi-organizacion avanzado.
- Reportes por financiador.
- IA generativa en cada pantalla.

## Roadmap sugerido

### Hackathon

- WhatsApp/Kapso real basico.
- Texto/audio a registro estructurado.
- Dashboard admin.
- Validacion.
- Metricas.
- Resumen mensual.

### Piloto real

- Numero WhatsApp Business real.
- 1 ONG piloto.
- 1 tipo de actividad.
- 10 voluntarios.
- 4 semanas.
- Exportacion a Sheets.
- Medicion de adopcion.

### Version 2

- Fotos y ubicacion.
- Multiples programas.
- Roles de usuario.
- Google Sheets sync.
- Plantillas de cierre mensual.
- Alertas de datos faltantes.
- Mejor gestion de privacidad.
