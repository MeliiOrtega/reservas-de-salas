# Plan de pruebas: Crear una reserva

- **Especificación:** `docs/specs/001-crear-reserva.md` (función 1, aprobada)
- **Endpoint:** `POST /api/reservas`
- **Condiciones comunes:** salas de `data/salas.json` (1 Andes, capacidad 6; 3 Caribe, capacidad 4); reloj fijo en 2026-12-21 10:00 (America/Guayaquil); sin reservas al empezar cada prueba, salvo que el criterio diga otra cosa. «Datos válidos» = `nombre` `Ana Prueba`, `correo` `ana@ejemplo.com`, `asistentes` 4.

## Criterios

| CA | Precondición | Datos de entrada (cuerpo JSON) | Cómo se prueba | Resultado exacto esperado |
|---|---|---|---|---|
| CA-01 | La sala 1 tiene una reserva el 2026-12-22 de 09:00 a 10:00 | `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `10:00`, `horaFin` `11:00`, datos válidos | Automática (`tests/reservas.test.js`, reloj fijo). Terminal con `curl` solo si el reloj real permite la fecha. | **201** y cuerpo `{ "mensaje": "Reserva creada", "id": <número>, "salaId": 1, "fecha": "2026-12-22", "horaInicio": "10:00", "horaFin": "11:00", "nombre": "Ana Prueba", "correo": "ana@ejemplo.com", "asistentes": 4 }` |
| CA-02 | La sala 1 tiene una reserva el 2026-12-22 de 09:00 a 10:00 | `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `09:30`, `horaFin` `10:30`, datos válidos | Automática | **409** y `{ "error": "La sala ya está reservada de 09:00 a 10:00" }` |
| CA-03 | La sala 3 (capacidad 4) no tiene reservas | `salaId` 3, `fecha` `2026-12-22`, `horaInicio` `09:00`, `horaFin` `10:00`, `asistentes` 5, `nombre` y `correo` válidos | Automática | **409** y `{ "error": "La sala admite hasta 4 personas" }` |
| CA-04 | Reloj en 2026-12-21 10:00 | `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `17:30`, `horaFin` `18:30`, datos válidos | Automática | **400** y `{ "error": "La reserva debe estar entre 08:00 y 18:00" }` |
| CA-05 | Reloj en 2026-12-21 10:00 | `salaId` 1, `fecha` `2026-12-22`, `horaInicio` `09:00`, `horaFin` `09:45`, datos válidos | Automática | **400** y `{ "error": "La reserva debe empezar y terminar en :00 o :30" }` |
| CA-06 | Reloj en 2026-12-21 10:00 | `salaId` 1, `fecha` `2026-12-21`, `horaInicio` `09:00`, `horaFin` `10:00`, datos válidos | Automática | **400** y `{ "error": "No se puede reservar en el pasado" }` |

## Notas

- El navegador no sirve para estos criterios: la página para reservar es la función 4 y fuera de alcance. Desde el navegador no se puede enviar un `POST` con cuerpo JSON sin esa página.
- Con el servidor real (`npm start`) el reloj no se puede fijar. Por eso CA-04, CA-05 y CA-06 solo se comprueban de forma fiable con la prueba automática.
- Cada criterio se comprueba con exactamente un `test` cuyo nombre empieza con su código. Comando: `npm test`, debe terminar con `fail 0`.
- Las reglas sin criterio propio (fin de semana, duración, más de 30 días, campos inválidos, sala inexistente) no están en este plan, tal como indica la sección «Fuera de alcance» de la especificación.
