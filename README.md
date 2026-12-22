# Reservas de salas

API para reservar salas de reunión sin que las reservas se crucen. Proyecto final del curso «Desarrollo con agentes de código (Claude Code)». Node.js **sin dependencias** (solo módulos de Node); las salas están en `data/salas.json` y las reservas viven en memoria, así que se pierden al reiniciar el servidor.

## Qué hay construido

Solo la **función 1 del requerimiento: crear una reserva** (`POST /api/reservas`). Está especificada en [`docs/specs/001-crear-reserva.md`](docs/specs/001-crear-reserva.md).

| Ruta | Qué hace |
|---|---|
| `GET /api/salud` | Responde `{ "estado": "ok" }` |
| `GET /api/salas` | Lista las salas (id, nombre, capacidad y piso) |
| `POST /api/reservas` | Crea una reserva |

**Todavía no existe:** ver las reservas de una sala en un día (función 2), cancelar (función 3) ni la página para reservar (función 4). La página de `public/` solo muestra la tabla de salas.

### Crear una reserva

Cuerpo JSON (`Content-Type: application/json`, máximo 10 KB):

```json
{
  "salaId": 1,
  "fecha": "2026-12-23",
  "horaInicio": "09:00",
  "horaFin": "10:00",
  "nombre": "Ana Prueba",
  "correo": "ana@ejemplo.com",
  "asistentes": 4
}
```

Reglas principales (todas en la especificación): lunes a viernes de 08:00 a 18:00, hora de America/Guayaquil; de 30 min a 4 h, en bloques de 30 min; solo en el futuro y hasta 30 días adelante; no más asistentes que la capacidad de la sala; dos reservas no se cruzan, pero una puede empezar cuando otra termina. Si se crea, responde **201** con los datos de la reserva y su `id`. Los errores responden `{ "error": "mensaje" }` en español, con 400, 404 o 409.

## Cómo se corre

Hace falta Node.js 20 o más nuevo (`node --version`). No hace falta `npm install`.

```
npm start
```

Deja el servidor en http://localhost:3000, solo accesible desde esta máquina. Se detiene con `Ctrl+C`.

## Cómo se prueba

```
npm test
```

Debe terminar con `# fail 0`. Cada criterio de aceptación tiene una prueba en [`tests/reservas.test.js`](tests/reservas.test.js) cuyo nombre empieza con su código:

| Criterio | Qué comprueba | Resultado |
|---|---|---|
| CA-01 | Una reserva puede empezar donde termina otra | 201 |
| CA-02 | Una reserva que se cruza con otra de la misma sala | 409 |
| CA-03 | Más asistentes que la capacidad de la sala | 409 |
| CA-04 | Reserva fuera del horario de 08:00 a 18:00 | 400 |
| CA-05 | Reserva que no empieza y termina en :00 o :30 | 400 |
| CA-06 | Reserva que empieza antes de ahora | 400 |

Además hay pruebas de la API en `tests/salas.test.js` (salud, salas y ruta inexistente) y de seguridad en `tests/seguridad.test.js` (cuerpo de más de 10 KB y `Content-Type` que no sea JSON). El plan de pruebas está en [`docs/plan-de-pruebas.md`](docs/plan-de-pruebas.md). En GitHub, el workflow «Pruebas» corre `npm test` en cada push.

## Qué hay aquí

| Archivo | Para qué |
|---|---|
| `docs/requerimiento.md` | El pedido, con sus preguntas abiertas |
| `docs/specs/` | La especificación de la función 1 y la plantilla |
| `docs/plan-de-pruebas.md` | Plan de pruebas de los criterios, comparado con el código |
| `docs/proyecto-final.md` | La entrega del curso |
| `CLAUDE.md` | Lo que Claude tiene que saber del proyecto |
| `.claude/` | Regla que impide a Claude leer `.env` y hooks del equipo (correr las pruebas tras cada edición y proteger `.env`) |
| `server.js`, `src/`, `public/`, `data/` | La aplicación |
| `tests/` | Las pruebas |

Todos los datos de ejemplo y de pruebas son inventados (`ana@ejemplo.com`).
