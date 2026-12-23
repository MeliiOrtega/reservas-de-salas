---
name: flujo-funcion
description: Indica en qué paso del flujo va una función de reservas de salas y qué sigue. Solo se invoca con /flujo-funcion.
disable-model-invocation: true
---

Di en qué paso va la función: $ARGUMENTS

1. Si no te dieron la función, pregúntala. Mira `docs/specs/`, `tests/` y `src/`, y corre `npm test`.
2. Decide el paso (usa el primero que se cumpla):
   - Sin especificación en `docs/specs/` → `/especificar-funcion <función>`.
   - Especificación con Estado «borrador» o con filas «Claude (confirmar)» → el usuario la revisa y la aprueba.
   - Aprobada y sin pruebas con sus CA en el nombre → agente `backend`, solo pruebas.
   - Pruebas de la función en rojo → agente `backend`, implementar hasta verde, sin cambiar pruebas.
   - `npm test` en verde → agente `revisor` (trazabilidad y seguridad).
   - Revisado → el usuario hace commit y push, y completa `docs/proyecto-final.md`.
3. Responde: el paso actual, en qué te basaste, el prompt exacto para el siguiente paso y qué debe comprobar el usuario antes de seguir.
4. No ejecutes ningún paso ni modifiques archivos.
