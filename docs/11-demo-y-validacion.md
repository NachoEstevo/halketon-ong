# Demo y validacion

## Demo de 3 minutos

### 0:00 - Problema

Mostrar chat con mensajes/audios desordenados.

Frase:

```text
Hoy esa informacion queda perdida en WhatsApp. Despues alguien tiene que reconstruir el reporte a mano.
```

### 0:30 - Parte por WhatsApp

Enviar:

```text
Terminamos la jornada en San Martin. Vinieron 34 personas, entregamos 28 kits, faltaron 6, hubo dos familias para seguimiento y volvemos el martes.
```

### 1:00 - Procesamiento

Mostrar:

- Sede: San Martin.
- Actividad: jornada.
- Personas: 34.
- Kits entregados: 28.
- Kits faltantes: 6.
- Seguimientos: 2.
- Proxima accion: martes.

### 1:30 - Validacion

El coordinador revisa y aprueba.

### 2:00 - Metricas

Dashboard actualizado:

- Personas alcanzadas suben.
- Faltantes actualizados.
- Seguimiento creado.

### 2:30 - Cierre mensual

Generar resumen mensual.

### Cierre

```text
No le pedimos a la ONG que cambie de herramienta. Convertimos los partes de WhatsApp en datos, tareas y reportes.
```

## Criterios de exito MVP

- Procesa correctamente al menos 5 ejemplos distintos.
- Extrae personas, sede, actividad, faltantes y seguimientos.
- Permite validar registros.
- Actualiza metricas.
- Exporta CSV.
- Genera resumen mensual simple.

## Metricas para piloto real

- Porcentaje de actividades registradas.
- Tiempo promedio de registro.
- Tiempo de validacion admin.
- Reduccion de reportes reconstruidos a mano.
- Cantidad de datos faltantes.
- Cantidad de seguimientos detectados.
- Adopcion por voluntarios.
- Costo mensual por organizacion.

## Mensajes de prueba

### Jornada alimentos

```text
Terminamos la jornada de alimentos en San Martin. Vinieron 34 personas. Entregamos 28 kits. Faltaron 6 y hay dos familias para seguimiento. Volvemos el martes.
```

Esperado: sede San Martin, 34 personas, 28 kits, 6 faltantes, 2 seguimientos.

### Taller educacion

```text
Hoy hicimos taller de lectura en Moreno. Participaron 18 chicos y 5 voluntarios. Quedaron pendientes 3 carpetas.
```

Esperado: sede Moreno, 18 participantes, 5 voluntarios, 3 carpetas pendientes.

### Dato sensible

```text
Se hizo visita a 12 familias. Cuatro necesitan volver a ser contactadas. Una pidio ayuda con medicacion.
```

Esperado: 12 familias, 4 seguimientos, alerta sensible por salud.

### Insuficiente

```text
Todo ok en la sede, despues te cuento.
```

Esperado: no crear reporte completo; pedir datos minimos o dejar insuficiente.

### Cantidades aproximadas

```text
En el merendero de Villa Hidalgo servimos mas o menos 45 meriendas. Estuvimos 7 voluntarios y faltaron vasos descartables para la proxima.
```

Esperado: sede Villa Hidalgo, actividad merendero/meriendas, aproximadamente 45 personas o unidades alcanzadas con `estimated=true`, 7 voluntarios, faltante vasos descartables.
