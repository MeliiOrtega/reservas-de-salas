# Reservas de salas

API y página para reservar salas de reunión sin que las reservas se crucen. Proyecto final del curso «Desarrollo con agentes de código (Claude Code)». Node.js **sin dependencias** (solo módulos de Node); las salas están en `data/salas.json` y las reservas viven en memoria, así que se pierden al reiniciar el servidor.

## Qué hay construido

Las cuatro funciones del [requerimiento](docs/requerimiento.md), cada una con su especificación:

| Función | Especificación | Pruebas |
|---|---|---|
| 1. Crear una reserva | [001](docs/specs/001-crear-reserva.md) | [`tests/reservas.test.js`](tests/reservas.test.js) |
| 2. Ver las reservas de una sala en un día | [002](docs/specs/002-ver-reservas.md) | [`tests/ver-reservas.test.js`](tests/ver-reservas.test.js) |
| 3. Cancelar una reserva | [003](docs/specs/003-cancelar-reserva.md) | [`tests/cancelar-reserva.test.js`](tests/cancelar-reserva.test.js) |
| 4. Una página para reservar | [004](docs/specs/004-pagina-para-reservar.md) | [`tests/pagina.test.js`](tests/pagina.test.js) |

| Ruta | Qué hace |
|---|---|
| `GET /api/salud` | Responde `{ "estado": "ok" }` |
| `GET /api/salas` | Lista las salas (id, nombre, capacidad y piso) |
| `GET /api/salas/:id/reservas?fecha=AAAA-MM-DD` | Muestra las horas ocupadas de una sala en un día |
| `POST /api/reservas` | Crea una reserva |
| `DELETE /api/reservas/:id` | Cancela una reserva |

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

### Ver las reservas de una sala

`GET /api/salas/1/reservas?fecha=2026-12-23` responde **200** con las horas ocupadas, ordenadas por inicio. No muestra nombre, correo, asistentes ni número de reserva.

```json
{ "salaId": 1, "fecha": "2026-12-23", "reservas": [{ "horaInicio": "09:00", "horaFin": "10:00" }] }
```

### Cancelar una reserva

`DELETE /api/reservas/1` con `Content-Type: application/json` y el correo con el que se reservó:

```json
{ "correo": "ana@ejemplo.com" }
```

Solo se puede cancelar antes de que empiece. Si el número o el correo no coinciden, responde **404**; si ya empezó, **409**. No hay inicio de sesión: quien sepa el correo de otra persona y pruebe números podría cancelar su reserva.

### La página

Con el servidor en marcha, http://localhost:3000 muestra la tabla de salas y permite reservar, ver las horas ocupadas de la sala y el día elegidos, y cancelar con el número de reserva y el correo.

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

Debe terminar con `# fail 0`. Cada criterio de aceptación tiene una prueba cuyo nombre empieza con su código, en el archivo de su función. Los criterios se numeran desde CA-01 en cada especificación.

| Criterio | 1. Crear | 2. Ver | 3. Cancelar | 4. Página |
|---|---|---|---|---|
| CA-01 | Empieza donde termina otra: 201 | Solo esa sala y día, en orden | Correo en otras mayúsculas: 200 | Abre con la fecha de hoy |
| CA-02 | Se cruza con otra: 409 | Sin reservas: lista vacía | Las horas quedan libres | Muestra las horas ocupadas |
| CA-03 | Supera la capacidad: 409 | Sábado pasado: lista vacía | Otro correo: 404 | Reservar muestra el número |
| CA-04 | Fuera de horario: 400 | Sin fecha: 400 | Otro correo no borra la reserva | Muestra el error de la API |
| CA-05 | No es en :00 o :30: 400 | Sala inexistente: 404 | Cancelar dos veces: 404 | Cancelar tras confirmar |
| CA-06 | En el pasado: 400 | Fecha mal escrita: 400 | Ya empezó: 409 | Sin confirmar no cancela |

Además hay pruebas de la API en `tests/salas.test.js` (salud, salas y ruta inexistente) y de seguridad en `tests/seguridad.test.js` (cuerpo de más de 10 KB y `Content-Type` que no sea JSON). El plan de pruebas de la función 1 está en [`docs/plan-de-pruebas.md`](docs/plan-de-pruebas.md). En GitHub, el workflow «Pruebas» corre `npm test` en cada push.

## Qué hay aquí

| Archivo | Para qué |
|---|---|
| `docs/requerimiento.md` | El pedido, con sus preguntas abiertas |
| `docs/specs/` | Las especificaciones de las funciones 1 a 4 y la plantilla |
| `docs/plan-de-pruebas.md` | Plan de pruebas de la función 1, comparado con el código |
| `docs/proyecto-final.md` | La entrega del curso |
| `CLAUDE.md` | Lo que Claude tiene que saber del proyecto |
| `.claude/` | Configuración de Claude Code del equipo: regla que impide leer `.env`, hooks (correr las pruebas tras cada edición y proteger `.env`), skills (`casos-de-prueba`, `especificar-funcion`, `flujo-funcion`) y agentes (`backend`, `revisor`) |
| `server.js`, `src/`, `public/`, `data/` | La aplicación |
| `tests/` | Las pruebas |

Todos los datos de ejemplo y de pruebas son inventados (`ana@ejemplo.com`).
