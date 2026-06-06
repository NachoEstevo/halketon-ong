# Dashboard admin

## Pantallas MVP

### 1. Resumen

Debe mostrar:

- Partes recibidos hoy.
- Pendientes de validacion.
- Incompletos.
- Metricas del mes.
- Seguimientos abiertos.
- Faltantes operativos.

Ejemplo:

```text
Resumen de junio

18 actividades registradas
420 personas alcanzadas
27 seguimientos pendientes
8 registros incompletos
14 faltantes operativos detectados

Pendientes de validacion: 6
```

### 2. Bandeja de partes

Columnas:

- Fecha.
- Enviado por.
- Sede.
- Actividad.
- Personas.
- Estado.
- Confianza.
- Alertas.
- Accion.

Filtros:

- Pendiente.
- Incompleto.
- Validado.
- Sensible.
- Descartado.

### 3. Detalle de parte

Vista de dos columnas.

Izquierda:

- Mensaje original.
- Audio/transcripcion.
- Foto si existe.

Derecha:

- Datos extraidos editables.
- Campos faltantes.
- Preguntas de aclaracion pendientes.
- Tareas operativas abiertas.
- Alertas de privacidad.
- Botones: aprobar, cerrar tarea, descartar, duplicado, pedir aclaracion.

### 4. Metricas

Graficos simples:

- Actividades por semana.
- Personas alcanzadas por programa.
- Partes por sede.
- Faltantes mas frecuentes.
- Seguimientos abiertos/cerrados.

### 5. Cierre mensual

Boton: `Generar resumen mensual`.

Debe producir texto simple basado solo en datos validados:

```text
Durante junio se registraron 18 actividades en 4 sedes. En total se alcanzaron 420 personas. Los programas con mayor actividad fueron Alimentos y Educacion. Se detectaron 27 seguimientos pendientes y 14 faltantes operativos. Hay 8 registros incompletos que requieren revision antes de enviar el reporte final.
```

## Principios UX

- El dashboard es para administracion, no para voluntarios.
- La validacion humana debe ser rapida.
- Las metricas deben mostrar trazabilidad hacia registros fuente.
- No convertir el dashboard en CRM.
