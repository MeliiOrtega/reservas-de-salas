# Especificación: Ver las reservas de una sala en un día

- **Función:** 2. Ver las reservas de una sala en un día (`docs/requerimiento.md`)
- **Estado:** aprobada

## Qué problema resuelve

Antes de reservar, la gente necesita «ver qué está libre». Con esta función, una persona consulta una sala y una fecha y recibe las horas ya ocupadas; el resto del horario está libre.

## Decisiones (preguntas abiertas resueltas)

Ruta: `GET /api/salas/:id/reservas?fecha=AAAA-MM-DD`.

| Pregunta | Decisión | Quién decidió |
|---|---|---|
| Al ver las reservas, ¿qué se muestra de las otras personas? | Solo `horaInicio` y `horaFin`. No salen nombre, correo, asistentes ni `id` (cómo se cancela se decide en la función 3). | Usuario |
| ¿Se devuelven las horas libres? | No. Solo las ocupadas, ordenadas por `horaInicio`; lo libre es el resto del horario de 08:00 a 18:00. | Usuario |
| ¿Qué forma tiene la respuesta? | 200 con `{ "salaId", "fecha", "reservas": [{ "horaInicio", "horaFin" }] }`. Sin reservas, `"reservas": []`. | Usuario |
| ¿Y si se consulta un fin de semana, un día pasado o a más de 30 días? | Toda fecha válida responde 200 con lo que haya. Las reglas de horario y anticipación solo aplican al reservar. | Usuario |
| ¿Qué pasa si falta la fecha o está mal escrita? | 400 con `La fecha debe tener el formato AAAA-MM-DD`. No se asume el día de hoy. | Usuario |
| ¿Qué pasa si la sala no existe? | 404 con `La sala 99 no existe` (igual que en 001). | Usuario |
| Si fallan la fecha y la sala a la vez, ¿cuál se informa? | La fecha (400), con el mismo orden de 001: campos → sala. | Usuario |
| ¿Zona horaria y formatos? | Los de 001: hora local de America/Guayaquil, fecha `AAAA-MM-DD`, hora `HH:MM` de 24 h. Errores como `{ "error": "mensaje" }`. | Usuario |
| ¿Y si el `id` de la ruta no es un número (`/api/salas/abc/reservas`)? | 404 con `La sala abc no existe`. | Usuario |

## Criterios de aceptación

Todos usan el método **GET**. Las salas son las de `data/salas.json`, el reloj fijo de las pruebas es 2026-12-21 10:00 (America/Guayaquil) y las reservas previas se crean con `POST /api/reservas` y datos inventados (`Ana Prueba`, `ana@ejemplo.com`, 4 asistentes).

- **CA-01** · Dado que la sala 1 tiene reservas el 2026-12-23 de 11:00 a 12:00 y de 09:00 a 10:00 (creadas en ese orden), otra el 2026-12-24 de 14:00 a 15:00, y la sala 3 una el 2026-12-23 de 15:00 a 16:00, cuando se pide `/api/salas/1/reservas?fecha=2026-12-23`, entonces responde **200** con exactamente `{ "salaId": 1, "fecha": "2026-12-23", "reservas": [{ "horaInicio": "09:00", "horaFin": "10:00" }, { "horaInicio": "11:00", "horaFin": "12:00" }] }`.
- **CA-02** · Dado que no hay reservas, cuando se pide `/api/salas/1/reservas?fecha=2026-12-23`, entonces responde **200** con `{ "salaId": 1, "fecha": "2026-12-23", "reservas": [] }`.
- **CA-03** · Dado que 2026-12-19 es un sábado ya pasado, cuando se pide `/api/salas/1/reservas?fecha=2026-12-19`, entonces responde **200** con `{ "salaId": 1, "fecha": "2026-12-19", "reservas": [] }`.
- **CA-04** · Cuando se pide `/api/salas/1/reservas` (sin `fecha`), entonces responde **400** con `{ "error": "La fecha debe tener el formato AAAA-MM-DD" }`.
- **CA-05** · Cuando se pide `/api/salas/99/reservas?fecha=2026-12-23`, entonces responde **404** con `{ "error": "La sala 99 no existe" }`.
- **CA-06** · Cuando se pide `/api/salas/99/reservas?fecha=23-12-2026`, entonces responde **400** con `{ "error": "La fecha debe tener el formato AAAA-MM-DD" }`.

## Fuera de alcance

- Calcular y devolver los huecos libres o bloques de 30 minutos.
- Mostrar quién reservó (nombre, correo, asistentes) o el `id` de la reserva.
- Consultar varias salas o un rango de fechas en una sola petición.
- Cancelar una reserva (función 3) y la página (función 4).
- Guardar reservas fuera de la memoria del servidor.
- Reglas sin criterio propio, que se implementan según la tabla pero no tienen prueba en esta función: fecha a más de 30 días e `id` de sala que no es un número.

## Cómo se comprueba

- Pruebas: `tests/ver-reservas.test.js`, una prueba por criterio, con el código del criterio en el nombre: `CA-01 …`, `CA-02 …`, `CA-03 …`, `CA-04 …`, `CA-05 …`, `CA-06 …`.
- Comando: `npm test` termina con `fail 0`.
