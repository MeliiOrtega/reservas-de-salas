# Especificación: Cancelar una reserva

- **Función:** 3. Cancelar una reserva (`docs/requerimiento.md`)
- **Estado:** aprobada

## Qué problema resuelve

La gente necesita «cancelar si ya no la necesita». Con esta función, quien reservó cancela su reserva indicando el número de la reserva y su correo, y esas horas quedan libres para otros.

## Decisiones (preguntas abiertas resueltas)

Ruta: `DELETE /api/reservas/:id`, cuerpo JSON `{ "correo": "..." }`.

| Pregunta | Decisión | Quién decidió |
|---|---|---|
| ¿Quién puede cancelar y cómo se comprueba? | Quien envíe el `id` recibido al reservar y el correo con el que se reservó. No hay código secreto: la función 1 no cambia. | Usuario |
| ¿Hasta cuándo se puede cancelar? | Solo antes de que empiece. Si la hora de inicio ya llegó o pasó, no se cancela. | Usuario |
| ¿Qué pasa si el `id` no existe o el correo no es el de la reserva? | En los dos casos 404 con `No hay una reserva 7 con ese correo` (con el `id` pedido). | Usuario |
| ¿Cómo se envía la petición? | `DELETE` con el correo en el cuerpo JSON, no en la dirección. | Usuario |
| ¿Qué responde si se cancela? | 200 con `{ "mensaje": "Reserva cancelada", "id": <número> }`. | Usuario |
| ¿Qué pasa con la reserva cancelada? | Se borra de la memoria: la hora queda libre y cancelarla otra vez responde el 404. | Usuario |
| ¿El correo distingue mayúsculas? | No: `Ana@Ejemplo.com` cancela la reserva de `ana@ejemplo.com`. | Usuario |
| ¿Qué responde si la reserva ya empezó? | 409 con `No se puede cancelar una reserva que ya empezó`. | Usuario |
| ¿Zona horaria? | La de 001: hora local de America/Guayaquil (UTC-5). Errores como `{ "error": "mensaje" }`. | Usuario |
| ¿Qué pasa si el pedido está mal formado? | Como en `POST /api/reservas`: sin `Content-Type: application/json`, 400 con `El Content-Type debe ser application/json`; cuerpo que no es JSON, 400 con `El cuerpo debe ser un JSON válido`; `correo` ausente o sin forma `algo@algo.algo`, 400 con `El correo no es válido`. | Usuario |
| Si falla más de una validación, ¿cuál se informa? | Un solo error, en este orden: `Content-Type` → cuerpo → correo (400) → reserva y correo (404) → ya empezó (409). Así, a quien no acierta el correo no se le dice si la reserva ya empezó. | Usuario |
| ¿Y si el `id` de la ruta no es un número (`/api/reservas/abc`)? | El mismo 404: `No hay una reserva abc con ese correo`. | Usuario |
| ¿Cómo se prueba «ya empezó», si no se puede reservar en el pasado? | La prueba crea la reserva con el reloj en 2026-12-21 10:00 y después adelanta el reloj. | Usuario |

## Criterios de aceptación

Todos usan el método **DELETE** y el endpoint **`/api/reservas/:id`**, con `Content-Type: application/json`. Antes de cada criterio no hay reservas; el reloj fijo es 2026-12-21 10:00 (America/Guayaquil). «La reserva 1» es la que se crea con `POST /api/reservas` con `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `09:00`, `horaFin` `10:00`, `nombre` `Ana Prueba`, `correo` `ana@ejemplo.com` y `asistentes` 4, y recibe el `id` 1.

- **CA-01** · Dado que existe la reserva 1, cuando se envía `DELETE /api/reservas/1` con `{ "correo": "Ana@Ejemplo.com" }`, entonces responde **200** con exactamente `{ "mensaje": "Reserva cancelada", "id": 1 }`.
- **CA-02** · Dado que la reserva 1 se canceló con `{ "correo": "ana@ejemplo.com" }`, cuando se pide `GET /api/salas/1/reservas?fecha=2026-12-22`, entonces responde **200** con `{ "salaId": 1, "fecha": "2026-12-22", "reservas": [] }`.
- **CA-03** · Dado que existe la reserva 1, cuando se envía `DELETE /api/reservas/1` con `{ "correo": "luis@ejemplo.com" }`, entonces responde **404** con `{ "error": "No hay una reserva 1 con ese correo" }`.
- **CA-04** · Dado que existe la reserva 1 y se intentó cancelar con `{ "correo": "luis@ejemplo.com" }`, cuando se pide `GET /api/salas/1/reservas?fecha=2026-12-22`, entonces responde **200** con `{ "salaId": 1, "fecha": "2026-12-22", "reservas": [{ "horaInicio": "09:00", "horaFin": "10:00" }] }`.
- **CA-05** · Dado que la reserva 1 ya se canceló, cuando se envía otra vez `DELETE /api/reservas/1` con `{ "correo": "ana@ejemplo.com" }`, entonces responde **404** con `{ "error": "No hay una reserva 1 con ese correo" }`.
- **CA-06** · Dado que con el reloj en 2026-12-21 10:00 se creó una reserva (`id` 1) en la sala 1 el 2026-12-21 de 10:30 a 11:00 con `ana@ejemplo.com`, cuando el reloj marca 2026-12-21 10:30 y se envía `DELETE /api/reservas/1` con `{ "correo": "ana@ejemplo.com" }`, entonces responde **409** con `{ "error": "No se puede cancelar una reserva que ya empezó" }`.

## Fuera de alcance

- La página para cancelar (función 4).
- Código secreto, inicio de sesión o límite de intentos: quien sepa el correo de otra persona y pruebe números podría cancelar su reserva.
- Cancelar varias reservas a la vez o una reunión ya empezada.
- Recuperar el `id` olvidado o listar las reservas de un correo.
- Guardar un historial de canceladas y enviar correos de aviso.
- Reglas sin criterio propio, que se implementan según la tabla pero no tienen prueba en esta función: `Content-Type` distinto, cuerpo que no es JSON, correo ausente o mal escrito, `id` que no es un número y el orden entre errores.

## Cómo se comprueba

- Pruebas: `tests/cancelar-reserva.test.js`, una prueba por criterio, con el código del criterio en el nombre: `CA-01 …`, `CA-02 …`, `CA-03 …`, `CA-04 …`, `CA-05 …`, `CA-06 …`.
- Comando: `npm test` termina con `fail 0`.
