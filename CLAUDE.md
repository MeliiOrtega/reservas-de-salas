# Reservas de salas

Proyecto integrador del curso: una API y una página para reservar salas de reunión. Node.js **sin dependencias** (solo módulos de Node: `node:http`, `node:test`). Sin base de datos: las salas están en `data/salas.json` y las reservas, en memoria.

## Comandos

- `npm test`: todas las pruebas (`node --test`). Deben quedar en verde antes de dar algo por terminado.
- `npm start`: servidor en http://localhost:3000 (solo en esta máquina, `127.0.0.1`).
- No hace falta `npm install`: no hay dependencias. No agregues ninguna sin preguntar.

## Cómo está hecho

- `server.js` arranca la app; `src/app.js` decide qué responder a cada ruta (`/api/...` responde JSON; lo demás sirve `public/`).
- `src/salas.js`: catálogo de salas. `src/reservas.js`: reservas en memoria, con `limpiarReservas()` para las pruebas.
- `src/app.js` exporta `leerCuerpo(req)` (JSON del cuerpo; `null` si no es válido) y `responderJson(res, estado, datos)`.
- Los errores de la API responden `{ "error": "mensaje" }` en español, con el código HTTP que corresponde (400, 404, 409).
- `public/index.html` + `public/app.js`: la página, HTML y JS sin framework.
- Diseño: los valores están en `public/tokens.css`. En `public/styles.css` los colores salen solo de tokens semánticos (sin hexadecimales, `rgb()` ni primitivos). Si falta un color, se agrega en `tokens.css`, para claro y oscuro, con contraste WCAG AA.
- Las pruebas están en `tests/` y levantan la app en un puerto libre (ver `tests/salas.test.js`).

## Cómo trabajamos

- El pedido está en `docs/requerimiento.md`. Está incompleto a propósito: tiene preguntas abiertas.
- Antes de construir una función hay una especificación en `docs/specs/` (plantilla: `docs/specs/plantilla.md`) con criterios de aceptación medibles. Si algo no está en la especificación, pregunta: no lo inventes.
- Cada criterio de aceptación tiene al menos una prueba que lo comprueba, y el nombre de la prueba nombra el criterio (por ejemplo `CA-03`).
- Pruebas primero: se escriben, se ven fallar (rojo) y después se implementa hasta verde.
- No cambies pruebas que ya existían para que pasen: si una falla, explica por qué.
- Flujo de una función: `/especificar-funcion`, el usuario aprueba la especificación, agente `backend` (primero solo pruebas, se detiene en rojo; después implementar), agente `revisor`, y el usuario hace el commit. `/flujo-funcion` dice en qué paso va.
- Un hook corre `npm test` después de cada edición. El archivo `.env` no se lee ni se edita.
- Nada de datos reales de personas: en pruebas y ejemplos, datos inventados (`ana@ejemplo.com`).
- Trabajamos en `main`, sin ramas. La entrega es `docs/proyecto-final.md`.
