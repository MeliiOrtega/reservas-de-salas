# Proyecto final

Completa este archivo en tu repositorio, en `main` (sin ramas), y guárdalo con un commit (o edítalo en la web de GitHub). Es tu entrega: si no te toca mostrar en vivo, el instructor lo revisa por escrito.

## Función elegida

Número y título en `docs/requerimiento.md`: 1. Crear una reserva

## Especificación

- Enlace a la especificación (`docs/specs/NNN-nombre.md`): [docs/specs/001-crear-reserva.md](specs/001-crear-reserva.md) (estado: aprobada)
- Criterios de aceptación medibles (uno por línea, como máximo 6):
  - **CA-01** · `POST /api/reservas`, sala 1 reservada de 09:00 a 10:00, pedir de 10:00 a 11:00 → **201** `{ "mensaje": "Reserva creada", ... }` con la reserva creada (`id`, `salaId`, `fecha`, `horaInicio`, `horaFin`, `nombre`, `correo`, `asistentes`).
  - **CA-02** · `POST /api/reservas`, sala 1 reservada de 09:00 a 10:00, pedir de 09:30 a 10:30 → **409** `{ "error": "La sala ya está reservada de 09:00 a 10:00" }`.
  - **CA-03** · `POST /api/reservas`, sala 3 (capacidad 4) con 5 asistentes → **409** `{ "error": "La sala admite hasta 4 personas" }`.
  - **CA-04** · `POST /api/reservas`, de 17:30 a 18:30 → **400** `{ "error": "La reserva debe estar entre 08:00 y 18:00" }`.
  - **CA-05** · `POST /api/reservas`, de 09:00 a 09:45 → **400** `{ "error": "La reserva debe empezar y terminar en :00 o :30" }`.
  - **CA-06** · `POST /api/reservas`, una hora que ya pasó (2026-12-21 09:00 con el reloj en 10:00) → **400** `{ "error": "No se puede reservar en el pasado" }`.
- Preguntas abiertas que resolviste y cómo (o supuestos que tomaste):
  - Respondidas por el usuario: una reserva puede empezar cuando otra termina; horario de lunes a viernes de 08:00 a 18:00; duración de 30 min a 4 h en bloques de 30 min; asistentes por encima de la capacidad dan 409; solo futuro y hasta 30 días; hora local de America/Guayaquil con fecha `AAAA-MM-DD` y hora `HH:MM`; mensajes específicos con el dato.
  - Propuestos por Claude y aceptados por el usuario: validación de asistentes, nombre y correo (400); sala inexistente (404); orden de validaciones; 201 sin código secreto; reloj fijable en las pruebas.
  - Las preguntas sobre quién cancela y qué se muestra de otras personas son de las funciones 3 y 2, y no se resuelven aquí.
- Qué queda fuera de alcance: ver reservas y cancelar (funciones 2 y 3), la página (función 4), editar o repetir reservas, feriados y correos de confirmación. Las reglas de fin de semana, duración máxima y mínima, 30 días, campos inválidos y sala inexistente se implementan pero no tienen criterio propio.

## Evidencia

- Pruebas nuevas (archivo y nombre de cada una):
- Salida de `npm test` (pega las últimas líneas):
- Si una parte no es código (plan de pruebas, documentación): enlace al archivo y cómo lo comprobaste contra el código.

## Revisión

- Algo que Claude propuso y rechazaste o corregiste, y por qué:
- Revisión de seguridad: ¿tu cambio expone datos de personas o secretos? ¿Cómo lo comprobaste?

## Qué aprendí

Una o dos frases.
