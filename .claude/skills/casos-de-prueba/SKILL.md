---
name: casos-de-prueba
description: Sirve para escribir casos de prueba de una función de reservas de salas (por ejemplo crear una reserva) a partir de su especificación en docs/specs/. Úsala cuando pidan casos de prueba, qué probar o escenarios de una función.
---

Escribe casos de prueba para la función: $ARGUMENTS

1. Si no te dieron la función, pregúntala. Lee su especificación en `docs/specs/`; si no existe, dilo y no inventes casos.
2. Usa solo lo escrito en la especificación. Lee `src/reservas.js` solo para comprobar, nunca para añadir reglas. Lo que falte, márcalo «supuesto».
3. Devuelve una tabla: ID, Escenario, Datos de entrada, Resultado esperado y Regla de la especificación (criterio CA o fila de decisiones). La precondición (por ejemplo, «la sala 1 ya tiene una reserva») va en Escenario.
4. Incluye al menos un caso feliz, uno límite (por ejemplo, empezar justo donde termina otra reserva, o terminar a las 18:00) y uno inválido.
5. Cada caso inválido rompe una sola regla: si fallan varias, la especificación solo informa una.
6. Si un caso depende de la fecha, di cuál es «ahora» (el reloj fijo de las pruebas, según la especificación).
7. Resultado esperado exacto: el código HTTP y el cuerpo. Éxito: `{ "mensaje": ..., ... }`. Error: `{ "error": "..." }`.
8. Datos inventados (`ana@ejemplo.com`), nunca reales.
9. Solo lectura: no modifiques ningún archivo.
