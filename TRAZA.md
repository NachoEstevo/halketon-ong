# Traza

## De WhatsApp a reportes confiables para ONGs

Traza es la evolucion de Paisanos hacia una plataforma que convierte mensajes y
audios de voluntarios en informacion ordenada, validada y util para coordinar,
reportar y generar confianza.

La idea central es simple: los voluntarios no deberian completar formularios
largos despues de una jornada. Ya cuentan lo que paso por WhatsApp. Traza toma
ese habito real, estructura la informacion, ayuda al coordinador a validarla y
genera reportes claros para direccion, donantes y equipos.

## Problema

Las ONGs hacen trabajo real todos los fines de semana, pero mucha de la
informacion queda dispersa en chats, audios, fotos, grupos y memoria individual.

Eso genera varios problemas:

- El coordinador tiene que leer chats y escuchar audios para reconstruir que
  paso.
- Direccion recibe informacion tarde, incompleta o dificil de comparar.
- Los donantes no siempre ven que ocurrio con las campanas que apoyaron.
- Los voluntarios hacen mucho trabajo que queda poco visible.
- Los reportes dependen demasiado de una persona que ordena todo manualmente.

Traza no intenta reemplazar la forma en que las ONGs trabajan. Intenta capturar
mejor lo que ya esta pasando.

## Demo central

La demo inmediata deberia contar una historia concreta:

```text
Voluntario habla -> Traza estructura -> Coordinador valida -> Direccion recibe reporte
```

### 1. El voluntario habla por WhatsApp

Despues de una actividad, un voluntario manda un mensaje o audio:

```text
Hoy fuimos al comedor Lujan. Vinieron unas 40 personas, entregamos viandas,
faltaron vasos descartables y dos familias pidieron seguimiento para la semana que viene.
```

El voluntario no entra a una app, no completa una planilla y no aprende un nuevo
sistema.

### 2. Traza estructura la informacion

El sistema transforma ese mensaje en un parte:

- Lugar: Comedor Lujan.
- Actividad: entrega de viandas.
- Personas alcanzadas: aproximadamente 40.
- Faltantes: vasos descartables.
- Seguimientos: 2 familias.
- Estado: pendiente de validacion.

Si falta un dato importante, el bot hace una pregunta corta. Si no puede inferir
algo, lo deja como faltante. No inventa.

### 3. El coordinador valida

El coordinador ve una bandeja ordenada, no una lista interminable de chats.

Puede revisar:

- Mensaje original o transcripcion.
- Datos extraidos.
- Campos faltantes.
- Seguimientos abiertos.
- Alertas de informacion sensible.
- Estado del parte.

El coordinador corrige y valida. Solo despues de esa validacion el dato entra en
metricas y reportes.

### 4. Direccion recibe un reporte

Direccion no necesita leer todos los partes. Necesita entender que paso.

El reporte puede resumir:

- Cuantas actividades se registraron.
- Cuantas personas asistieron o fueron alcanzadas.
- Que programas o sedes estuvieron activos.
- Que faltantes aparecieron.
- Que seguimientos quedaron abiertos.
- Que informacion todavia requiere revision.

La promesa no es automatizar la verdad. La promesa es ordenar la evidencia para
que la ONG pueda validarla y reportarla mejor.

## Que ve cada persona

### Voluntario

El voluntario ve una experiencia simple:

- Manda un mensaje o audio por WhatsApp.
- Recibe una confirmacion breve.
- Responde una aclaracion solo si falta algo critico.
- Mas adelante puede recibir un resumen de su propio aporte voluntario.

Para la demo, el foco es que el voluntario no tenga friccion.

### Coordinador

El coordinador ve una consola de operacion:

- Bandeja de partes recibidos.
- Estados: pendiente, incompleto, validado, descartado o duplicado.
- Preguntas faltantes.
- Tareas de seguimiento.
- Acciones para corregir, aprobar o pedir aclaracion.

El valor para el coordinador es dejar de reconstruir reportes desde chats.

### Direccion

Direccion ve reportes agregados:

- Resumen del fin de semana o del mes.
- Personas alcanzadas.
- Actividades por programa.
- Actividades por sede.
- Seguimientos y faltantes.
- Registros pendientes de validacion.

El valor para direccion es tener informacion confiable y comparable sin cargar
mas trabajo manual sobre el equipo.

### Donante

El donante no deberia ver datos sensibles ni promesas imposibles de chequear.
Deberia ver trazabilidad razonable sobre campanas y resultados validados.

Ejemplo de lenguaje correcto:

```text
Tu aporte participo de una campana que recaudo $300.000 para el Comedor Lujan.
Esa campana financio una jornada validada por la organizacion. Tu aporte
representa aproximadamente 8 viandas dentro del total recaudado.
```

Ejemplo de lenguaje a evitar:

```text
Con tu plata se compraron exactamente 8 comidas.
```

La diferencia importa. Traza debe construir confianza sin fingir precision que
la ONG no puede demostrar.

## Roadmap para hackathon y demo

### Fase 1: Reporte confiable desde WhatsApp

Objetivo: demostrar el nucleo del producto.

Incluye:

- Ingreso de mensaje o audio de voluntario.
- Extraccion de datos clave.
- Parte pendiente de validacion.
- Bandeja del coordinador.
- Validacion humana.
- Reporte ordenado para direccion.

Esta fase prueba la tesis principal: si el dato nace ordenado desde WhatsApp,
todo lo demas mejora.

### Fase 2: Reporte de fin de semana

Objetivo: convertir partes validados en una narrativa clara para mostrar trabajo
real.

Incluye:

- Resumen por fin de semana.
- Actividades realizadas.
- Personas alcanzadas.
- Programas o sedes activas.
- Fotos o evidencias no sensibles cuando existan.
- Faltantes y seguimientos relevantes.

Esta fase sirve para ONGs, direccion, mentores y donantes. Es la primera
superficie publica o semi-publica de confianza.

### Fase 3: Trazabilidad para donantes

Objetivo: conectar aportes con campanas y resultados validados sin prometer
precision falsa.

Incluye:

- Campanas con monto recaudado.
- Actividades asociadas a esa campana.
- Resultados validados por la ONG.
- Participacion aproximada del aporte dentro de la campana.
- Explicacion transparente de que es estimado y que fue validado.

Esta fase no requiere construir pagos ni CRM de donantes al principio. Puede
funcionar como una pagina de impacto por campana.

### Fase 4: Wrapped de voluntarios

Objetivo: devolver reconocimiento a quienes hacen el trabajo.

Incluye:

- Actividades en las que participo.
- Horas o jornadas registradas, si la ONG las valida.
- Programas donde colaboro.
- Personas alcanzadas por actividades en las que participo.
- Momentos destacados del periodo.

El wrapped no debe inventar meritos individuales. Debe basarse en partes
validados y participacion registrada.

## Que mostrar en la demo

La demo deberia ser concreta y emocionalmente entendible:

1. Mostrar el caos inicial: chats y audios dispersos.
2. Enviar un parte por WhatsApp o por el simulador interno.
3. Ver como Traza lo convierte en datos.
4. Validar el parte como coordinador.
5. Generar un reporte para direccion.
6. Mostrar una vista conceptual de lo que despues podria ver un donante.

La demo no necesita resolver todo. Necesita demostrar que la informacion que
antes se perdia ahora queda ordenada, validada y lista para reportar.

## Principios de confianza

Traza debe ser cuidadoso con lo que afirma.

Principios:

- No inventar datos faltantes.
- Separar datos extraidos de datos validados.
- Mostrar cuando una cifra es aproximada.
- No exponer informacion sensible a donantes o publico.
- No atribuir una compra exacta a un donante si no hay trazabilidad contable.
- Trazar metricas hacia partes validados.
- Mantener al coordinador como responsable de validacion.

Esto hace que el producto sea mas creible, no menos. Para ONGs y donantes, la
confianza vale mas que una promesa exagerada.

## Por que importa

Traza convierte el trabajo invisible en evidencia ordenada.

Para voluntarios, baja la friccion de reportar. Para coordinadores, reduce horas
de reconstruccion manual. Para direccion, genera reportes mas confiables. Para
donantes, muestra impacto de manera mas transparente. Para la ONG, crea una base
de informacion que puede sostener operaciones, fundraising y aprendizaje.

La vision grande no empieza con una plataforma compleja. Empieza con una mejora
concreta: que despues de cada jornada, lo que el voluntario cuenta por WhatsApp
se transforme en un parte que la organizacion puede validar y usar.
