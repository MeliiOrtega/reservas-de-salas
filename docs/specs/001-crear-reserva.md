# Especificación: Crear una reserva

- **Función:** 1. Crear una reserva (`docs/requerimiento.md`)
- **Estado:** aprobada

## Qué problema resuelve

Hoy las salas se reservan en una planilla compartida y todos los días dos equipos llegan a la misma sala a la misma hora. Con esta función, una persona reserva una sala indicando fecha, horas, sus datos y cuántos asistentes son, y el sistema nunca acepta dos reservas que se crucen.

## Decisiones (preguntas abiertas resueltas)

Ruta: `POST /api/reservas`, cuerpo JSON con `salaId`, `fecha` (`AAAA-MM-DD`), `horaInicio` y `horaFin` (`HH:MM`, 24 h), `nombre`, `correo` y `asistentes`.

| Pregunta | Decisión | Quién decidió |
|---|---|---|
| Si una reserva termina a las 10:00, ¿otra puede empezar a las 10:00 en la misma sala? | Sí. Los intervalos son `[inicio, fin)`: 09:00–10:00 y 10:00–11:00 no se cruzan. | Usuario |
| ¿Hay horario laboral? ¿Fin de semana? | Solo lunes a viernes, de 08:00 a 18:00. La reserva debe empezar y terminar dentro de ese horario. | Usuario |
| ¿Duración mínima y máxima? ¿Bloques? | De 30 min a 4 h, en bloques de 30 min (inicio y fin en `:00` o `:30`). | Usuario |
| ¿Qué pasa si los asistentes superan la capacidad? | 409 con el mensaje que indica la capacidad. | Usuario |
| ¿Se puede reservar en el pasado? ¿Con cuánta anticipación? | Solo futuro (el inicio debe ser posterior a «ahora») y hasta 30 días adelante. | Usuario |
| ¿Zona horaria y formato de fecha y hora? | Hora local de America/Guayaquil (UTC-5), sin zona en los datos. Fecha `AAAA-MM-DD`, hora `HH:MM` de 24 h. | Usuario |
| ¿Qué mensaje ve la persona cuando algo no se puede hacer? | Mensajes específicos con el dato, en español, con el formato `{ "error": "mensaje" }`. | Usuario |
| Asistentes, nombre y correo: ¿qué se acepta? | `asistentes` entero ≥ 1; `nombre` no vacío; `correo` con forma `algo@algo.algo`. Si falta o no cumple, 400. | Usuario |
| ¿Qué pasa si la sala no existe? | 404 con `La sala 99 no existe`. | Usuario |
| Si falla más de una validación, ¿cuál se informa? | Un solo error, en este orden: cuerpo no válido o campos (400) → sala (404) → fecha, horario, duración y anticipación (400) → capacidad (409) → cruce (409). | Usuario |
| ¿Qué responde si se crea? | 201 con `mensaje` («Reserva creada»), `id` y los campos recibidos. No se devuelve ningún código secreto: cómo se comprueba quién cancela se decide en la función 3. | Usuario |
| ¿Cuándo se considera «ahora» en las pruebas? | El reloj se puede fijar en las pruebas (ahora = 2026-12-21 10:00, Guayaquil, lunes). | Usuario |

## Criterios de aceptación

Todos los criterios usan el método **POST** y el endpoint **`/api/reservas`**. Las salas son las de `data/salas.json` (1 Andes, capacidad 6; 3 Caribe, capacidad 4), el reloj fijo de las pruebas es 2026-12-21 10:00 (America/Guayaquil) y los datos son inventados. «Datos válidos» significa `nombre` `Ana Prueba`, `correo` `ana@ejemplo.com` y `asistentes` 4. Los errores responden `{ "error": "mensaje" }`.

- **CA-01** · Dado que la sala 1 ya tiene una reserva el 2026-12-22 de 09:00 a 10:00, cuando se envía `POST /api/reservas` con `{ "salaId": 1, "fecha": "2026-12-22", "horaInicio": "10:00", "horaFin": "11:00", "nombre": "Ana Prueba", "correo": "ana@ejemplo.com", "asistentes": 4 }`, entonces responde **201** con cuerpo `{ "mensaje": "Reserva creada", "id": <número>, "salaId": 1, "fecha": "2026-12-22", "horaInicio": "10:00", "horaFin": "11:00", "nombre": "Ana Prueba", "correo": "ana@ejemplo.com", "asistentes": 4 }`.
- **CA-02** · Dado que la sala 1 ya tiene una reserva el 2026-12-22 de 09:00 a 10:00, cuando se envía `POST /api/reservas` con `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `09:30`, `horaFin` `10:30` y datos válidos, entonces responde **409** con `{ "error": "La sala ya está reservada de 09:00 a 10:00" }`.
- **CA-03** · Dado que la sala 3 (Caribe) tiene capacidad 4 y no tiene reservas, cuando se envía `POST /api/reservas` con `salaId` 3, `fecha` `2026-12-22`, `horaInicio` `09:00`, `horaFin` `10:00`, `asistentes` 5 y los demás datos válidos, entonces responde **409** con `{ "error": "La sala admite hasta 4 personas" }`.
- **CA-04** · Dado el reloj en 2026-12-21 10:00, cuando se envía `POST /api/reservas` con `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `17:30`, `horaFin` `18:30` y datos válidos, entonces responde **400** con `{ "error": "La reserva debe estar entre 08:00 y 18:00" }`.
- **CA-05** · Dado el reloj en 2026-12-21 10:00, cuando se envía `POST /api/reservas` con `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `09:00`, `horaFin` `09:45` y datos válidos, entonces responde **400** con `{ "error": "La reserva debe empezar y terminar en :00 o :30" }`.
- **CA-06** · Dado el reloj en 2026-12-21 10:00, cuando se envía `POST /api/reservas` con `salaId` 1, `fecha` `2026-12-21`, `horaInicio` `09:00`, `horaFin` `10:00` y datos válidos, entonces responde **400** con `{ "error": "No se puede reservar en el pasado" }`.

## Fuera de alcance

- Ver las reservas de una sala en un día (función 2) y cancelar (función 3), incluido cómo se comprueba quién cancela.
- La página para reservar (función 4).
- Editar o mover una reserva existente.
- Reservas que se repiten (semanal, diaria) y varias salas en una sola reserva.
- Feriados: solo se excluyen sábados y domingos.
- Enviar correos de confirmación.
- Guardar reservas fuera de la memoria del servidor.
- Reglas sin criterio propio, que se implementan según la tabla de decisiones pero no tienen prueba en esta función: sábado y domingo, duración mayor de 4 h o menor de 30 min, más de 30 días de anticipación, campos faltantes o inválidos y sala inexistente (404).

## Cómo se comprueba

- Pruebas: `tests/reservas.test.js`, una prueba por criterio, con el código del criterio en el nombre: `CA-01 …`, `CA-02 …`, `CA-03 …`, `CA-04 …`, `CA-05 …`, `CA-06 …`.
- Comando: `npm test` termina con `fail 0`.
