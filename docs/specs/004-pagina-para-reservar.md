# Especificación: Una página para reservar

- **Función:** 4. Una página para reservar (`docs/requerimiento.md`)
- **Estado:** aprobada

## Qué problema resuelve

La gente necesita reservar salas desde una página, ver qué está libre y cancelar si ya no la necesita. Con esta función hace las tres cosas sin llamar a la API a mano.

## Decisiones (preguntas abiertas resueltas)

La página es `public/index.html` + `public/app.js`, HTML y JS sin framework, y usa las rutas de 001, 002 y 003 sin cambiarlas.

| Pregunta | Decisión | Quién decidió |
|---|---|---|
| ¿Qué incluye la página? | Reservar, ver las horas ocupadas de la sala y el día elegidos, y cancelar con número de reserva y correo. | Usuario |
| ¿Cómo se comprueba con `npm test`, sin navegador? | La prueba carga `public/app.js` con un `document`, un `fetch`, un `confirm` y un reloj simulados, escritos en la propia prueba. Sin dependencias. El aspecto visual se revisa a mano. | Usuario |
| ¿Cuándo se muestran las horas ocupadas? | Solas, al cambiar la sala o la fecha del formulario de reserva, y se actualizan después de reservar o cancelar. | Usuario |
| ¿Cómo se ven las horas ocupadas? | Un elemento por reserva, `09:00 a 10:00`; si no hay, `Sin reservas ese día`. | Usuario |
| ¿Cómo se eligen las horas? | Dos listas en bloques de 30 min: inicio de `08:00` a `17:30` y fin de `08:30` a `18:00`. No se ocultan las horas ocupadas: la API rechaza el cruce. | Usuario |
| ¿Quién valida y qué mensaje se ve cuando algo no se puede hacer? | Valida la API y la página muestra tal cual su `error`. Sin conexión: `No se pudo conectar con el servidor`. | Usuario |
| ¿Qué se ve al crear una reserva? | `Reserva creada. Número 1: guárdalo para cancelar.` (con el `id` recibido). El formulario conserva lo escrito. No se copia nada al formulario de cancelar. | Usuario |
| ¿Qué fecha trae el formulario al abrir? | La de hoy en America/Guayaquil (zona de 001), con la lista de ocupadas ya a la vista. | Usuario |
| ¿Se confirma antes de cancelar? | Sí: `¿Cancelar la reserva 1?`. Solo se envía si se acepta. | Usuario |
| ¿Qué sala sale elegida al abrir y cómo se nombran? | La primera que devuelve `GET /api/salas`; cada opción muestra el nombre de la sala. La tabla de salas actual se mantiene. | Usuario |
| ¿Dónde se ven los mensajes? | Cada formulario tiene el suyo, debajo de él. Cada envío reemplaza el mensaje anterior. | Usuario |
| ¿Qué se ve al cancelar? | El `mensaje` que responde la API (`Reserva cancelada`). | Usuario |
| ¿Y si se cancela sin escribir el número? | El campo del número es obligatorio (`required`): el navegador no deja enviar. Es la única validación propia de la página. | Usuario |
| Si fallan varias validaciones a la vez, ¿cuál se informa? | La que responde la API, con el orden de 001 (al reservar) y 003 (al cancelar). | Usuario |
| ¿Qué identificadores usan la página y las pruebas? | Formularios `form-reservar` y `form-cancelar`; campos `sala`, `fecha`, `horaInicio`, `horaFin`, `nombre`, `correo`, `asistentes`, `reservaId`, `correoCancelar`; lista `ocupadas`; mensajes `mensaje-reservar` y `mensaje-cancelar`. | Usuario |
| ¿Dónde se ve el error si falla la consulta de ocupadas? | En la lista `ocupadas`: el `error` de la API o `No se pudo conectar con el servidor`. | Usuario |
| Si no se acepta la confirmación de cancelar, ¿qué pasa con `mensaje-cancelar`? | Conserva lo que tenía: no hubo envío. | Usuario |

## Criterios de aceptación

En todos, el `fetch` simulado responde a `GET /api/salas` con las salas 1 (Andes) y 3 (Caribe) de `data/salas.json`, el reloj es 2026-12-21 10:00 (America/Guayaquil) salvo que el criterio diga otro, y los datos son inventados. «La reserva de Ana» es `sala` 1, `fecha` `2026-12-22`, `horaInicio` `10:00`, `horaFin` `11:00`, `nombre` `Ana Prueba`, `correo` `ana@ejemplo.com` y `asistentes` 4.

- **CA-01** · Dado el reloj en 2026-12-22 02:00 UTC (2026-12-21 21:00 en Guayaquil) y que `GET /api/salas/1/reservas?fecha=2026-12-21` responde `"reservas": []`, cuando se abre la página, entonces el campo `fecha` vale `2026-12-21` y `ocupadas` muestra `Sin reservas ese día`.
- **CA-02** · Dada la página abierta y que `GET /api/salas/3/reservas?fecha=2026-12-23` responde las reservas 09:00–10:00 y 11:00–12:00, cuando se elige `sala` 3 y `fecha` `2026-12-23`, entonces `ocupadas` muestra exactamente dos elementos: `09:00 a 10:00` y `11:00 a 12:00`.
- **CA-03** · Dado que `POST /api/reservas` responde **201** con `id` 1, cuando se envía `form-reservar` con la reserva de Ana, entonces se hace un solo `POST /api/reservas` con `Content-Type: application/json` y cuerpo `{ "salaId": 1, "fecha": "2026-12-22", "horaInicio": "10:00", "horaFin": "11:00", "nombre": "Ana Prueba", "correo": "ana@ejemplo.com", "asistentes": 4 }`, y `mensaje-reservar` muestra `Reserva creada. Número 1: guárdalo para cancelar.`
- **CA-04** · Dado que `POST /api/reservas` responde **409** con `{ "error": "La sala ya está reservada de 09:00 a 10:00" }`, cuando se envía `form-reservar` con la reserva de Ana, entonces `mensaje-reservar` muestra `La sala ya está reservada de 09:00 a 10:00`.
- **CA-05** · Dado que `DELETE /api/reservas/1` responde **200** con `{ "mensaje": "Reserva cancelada", "id": 1 }` y que en la confirmación `¿Cancelar la reserva 1?` se acepta, cuando se envía `form-cancelar` con `reservaId` 1 y `correoCancelar` `ana@ejemplo.com`, entonces se hace un solo `DELETE /api/reservas/1` con `Content-Type: application/json` y cuerpo `{ "correo": "ana@ejemplo.com" }`, y `mensaje-cancelar` muestra `Reserva cancelada`.
- **CA-06** · Dado que en la confirmación `¿Cancelar la reserva 1?` no se acepta, cuando se envía `form-cancelar` con `reservaId` 1 y `correoCancelar` `ana@ejemplo.com`, entonces se hacen **0** peticiones `DELETE`.

## Fuera de alcance

- Cambiar la API, las reglas de reserva o las especificaciones 001 a 003.
- Validar en la página horario, capacidad, cruces o formato del correo.
- Ocultar o deshabilitar las horas ocupadas en las listas.
- Calendario semanal, vista de varias salas a la vez o huecos libres calculados.
- Recordar el número de reserva o los datos de la persona en el navegador.
- Inicio de sesión, recuperar un número olvidado o editar una reserva.
- Diseño visual más allá del estilo que ya tiene `index.html`.
- Reglas sin criterio propio, que se implementan según la tabla pero no tienen prueba en esta función: las opciones de las listas de horas, la actualización de `ocupadas` después de reservar o cancelar, el mensaje sin conexión, el error de la API al cancelar o al consultar ocupadas, el campo obligatorio del número y la sala elegida al abrir.

## Cómo se comprueba

- Pruebas: `tests/pagina.test.js`, una prueba por criterio, con el código del criterio en el nombre: `CA-01 …`, `CA-02 …`, `CA-03 …`, `CA-04 …`, `CA-05 …`, `CA-06 …`.
- Comando: `npm test` termina con `fail 0`.
- A mano, con `npm start` en http://localhost:3000: que los dos formularios y la lista se vean y respondan en un navegador real.
