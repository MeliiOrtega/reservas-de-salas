# Proyecto final

Completa este archivo en tu repositorio, en `main` (sin ramas), y guárdalo con un commit (o edítalo en la web de GitHub). Es tu entrega: si no te toca mostrar en vivo, el instructor lo revisa por escrito.

## Función elegida

Número y título en `docs/requerimiento.md`:

- 1. Crear una reserva
- 2. Ver las reservas de una sala en un día
- 3. Cancelar una reserva
- 4. Una página para reservar

## Especificación

- Enlace a la especificación (`docs/specs/NNN-nombre.md`): [docs/specs/001-crear-reserva.md](specs/001-crear-reserva.md) (estado: aprobada)
  - Las demás, también aprobadas: [002 · ver reservas](specs/002-ver-reservas.md), [003 · cancelar](specs/003-cancelar-reserva.md) y [004 · página](specs/004-pagina-para-reservar.md).
- Criterios de aceptación medibles (uno por línea, como máximo 6). Estos son los de la función 1; los de las funciones 2 a 4 están en sus especificaciones:
  - **CA-01** · `POST /api/reservas`, sala 1 reservada de 09:00 a 10:00, pedir de 10:00 a 11:00 → **201** `{ "mensaje": "Reserva creada", ... }` con la reserva creada (`id`, `salaId`, `fecha`, `horaInicio`, `horaFin`, `nombre`, `correo`, `asistentes`).
  - **CA-02** · `POST /api/reservas`, sala 1 reservada de 09:00 a 10:00, pedir de 09:30 a 10:30 → **409** `{ "error": "La sala ya está reservada de 09:00 a 10:00" }`.
  - **CA-03** · `POST /api/reservas`, sala 3 (capacidad 4) con 5 asistentes → **409** `{ "error": "La sala admite hasta 4 personas" }`.
  - **CA-04** · `POST /api/reservas`, de 17:30 a 18:30 → **400** `{ "error": "La reserva debe estar entre 08:00 y 18:00" }`.
  - **CA-05** · `POST /api/reservas`, de 09:00 a 09:45 → **400** `{ "error": "La reserva debe empezar y terminar en :00 o :30" }`.
  - **CA-06** · `POST /api/reservas`, una hora que ya pasó (2026-12-21 09:00 con el reloj en 10:00) → **400** `{ "error": "No se puede reservar en el pasado" }`.
- Preguntas abiertas que resolviste y cómo (o supuestos que tomaste):
  - Respondidas por el usuario: una reserva puede empezar cuando otra termina; horario de lunes a viernes de 08:00 a 18:00; duración de 30 min a 4 h en bloques de 30 min; asistentes por encima de la capacidad dan 409; solo futuro y hasta 30 días; hora local de America/Guayaquil con fecha `AAAA-MM-DD` y hora `HH:MM`; mensajes específicos con el dato.
  - Propuestos por Claude y aceptados por el usuario: validación de asistentes, nombre y correo (400); sala inexistente (404); orden de validaciones; 201 sin código secreto; reloj fijable en las pruebas.
  - Quién cancela y qué se muestra de otras personas se resolvió en las especificaciones 003 y 002: cancela quien envíe el número de la reserva y el correo con el que se reservó, y al ver las reservas solo salen las horas.
- Qué queda fuera de alcance: editar o repetir reservas, feriados, correos de confirmación, inicio de sesión y guardar las reservas fuera de la memoria del servidor. En la función 1, las reglas de fin de semana, duración máxima y mínima, 30 días, campos inválidos y sala inexistente se implementan pero no tienen criterio propio.

## Evidencia

- Pruebas nuevas (archivo y nombre de cada una):
  - Función 1, en [`tests/reservas.test.js`](../tests/reservas.test.js):
    - `CA-01 una reserva que empieza donde termina otra se crea y responde 201`
    - `CA-02 una reserva que se cruza con otra de la misma sala responde 409`
    - `CA-03 más asistentes que la capacidad de la sala responde 409`
    - `CA-04 una reserva fuera del horario de 08:00 a 18:00 responde 400`
    - `CA-05 una reserva que no empieza y termina en :00 o :30 responde 400`
    - `CA-06 una reserva que empieza antes de ahora responde 400`
  - Función 1, seguridad, en [`tests/seguridad.test.js`](../tests/seguridad.test.js):
    - `un POST con un cuerpo de más de 10 KB responde 400 y no crea la reserva`
    - `un POST con Content-Type text/plain responde 400 y no crea la reserva`
    - `un POST con Content-Type application/json y charset se acepta`
  - Función 2, en [`tests/ver-reservas.test.js`](../tests/ver-reservas.test.js):
    - `CA-01 responde solo las horas de esa sala y ese día, ordenadas por inicio`
    - `CA-02 una sala sin reservas responde 200 con la lista vacía`
    - `CA-03 un sábado ya pasado responde 200 con la lista vacía`
    - `CA-04 sin fecha responde 400`
    - `CA-05 una sala que no existe responde 404`
    - `CA-06 con fecha mal escrita y sala inexistente se informa la fecha (400)`
  - Función 3, en [`tests/cancelar-reserva.test.js`](../tests/cancelar-reserva.test.js):
    - `CA-01 cancelar con el correo en otras mayúsculas responde 200`
    - `CA-02 después de cancelar, las horas quedan libres`
    - `CA-03 cancelar con otro correo responde 404`
    - `CA-04 un intento con otro correo no borra la reserva`
    - `CA-05 cancelar otra vez una reserva ya cancelada responde 404`
    - `CA-06 cancelar una reserva que ya empezó responde 409`
  - Función 4, en [`tests/pagina.test.js`](../tests/pagina.test.js):
    - `CA-01 al abrir, la fecha es la de hoy en Guayaquil y se ve que no hay reservas`
    - `CA-02 al elegir sala y fecha se ven las dos horas ocupadas`
    - `CA-03 reservar envía un solo POST y muestra el número de la reserva`
    - `CA-04 si la API rechaza la reserva se muestra su mensaje de error`
    - `CA-05 cancelar con confirmación aceptada envía un solo DELETE y muestra el mensaje`
    - `CA-06 si no se acepta la confirmación no se envía ningún DELETE`
- Salida de `npm test` (pega las últimas líneas):

  ```
  1..30
  # tests 30
  # suites 0
  # pass 30
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  # duration_ms 3627.0146
  ```

- Si una parte no es código (plan de pruebas, documentación): enlace al archivo y cómo lo comprobaste contra el código.
  - [Plan de pruebas](plan-de-pruebas.md). Claude comparó las entradas y los resultados esperados de CA-01 a CA-06 con `tests/reservas.test.js` y con los mensajes y reglas de `src/reservas.js`: coinciden. `npm test` terminó con `fail 0`.

## Revisión

- La revisión de seguridad encontró 1 problema medio (el POST no limita el tamaño) y 2 bajos.
- Acepté y apliqué: **Medio** límite de 10 KB en el cuerpo del POST y **Bajo** rechazo de los POST que no sean application/json, con una prueba para cada uno.
- No acepté por ahora agregar autenticación, porque la especificación no la pide.
- La respuesta 201 sí devuelve el correo, pero el log no lo muestra. Lo comprobé enviando un POST con genesis@ejemplo.com. No encontró secretos.

## Qué aprendí

- Aprendí que escribir pruebas antes me permite saber si el código cumple lo que pedí.
- Aprendí que lo que no dejo escrito en la especificación, claude lo decide.
- Aprendí que debo hacer revisión de la seguridad.
