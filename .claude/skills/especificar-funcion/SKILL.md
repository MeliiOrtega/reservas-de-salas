---
name: especificar-funcion
description: Entrevista al usuario con las preguntas abiertas de una función de docs/requerimiento.md y escribe su especificación en docs/specs/ con la plantilla. Solo se invoca con /especificar-funcion.
disable-model-invocation: true
---

Especifica la función: $ARGUMENTS

1. Si no te dieron la función, pregúntala. Lee `docs/requerimiento.md`, `docs/specs/plantilla.md`, `CLAUDE.md` y las especificaciones que ya existan en `docs/specs/`.
2. Lo ya decidido en otras especificaciones (zona horaria, formatos, mensajes, horario) se reutiliza: no lo vuelvas a preguntar; cítalo y confirma solo si cambia.
3. Entrevista: haz las preguntas UNA POR UNA, con opciones y tu recomendación. Incluye las del requerimiento que apliquen y las que la función necesite aunque no estén listadas. Elige el usuario. NO escribas ningún archivo hasta terminar.
4. Después escribe `docs/specs/NNN-nombre.md` (NNN = número de la función, tres cifras) con la plantilla.
5. Como máximo 6 criterios CA, cada uno con datos de entrada concretos y UN solo resultado exacto (código HTTP, mensaje, horas). Sin palabras de juicio («correcto», «claro», «rápido»).
6. Si varias validaciones pueden fallar a la vez, decide en la tabla cuál se informa.
7. En «Quién decidió», «Usuario» solo si lo respondió; lo que propongas va como «Claude (confirmar)».
8. Estado: «borrador». La aprobación es del usuario.
9. Lo que no entre en los 6 criterios va a «Fuera de alcance». Datos inventados (`ana@ejemplo.com`).
10. Al final, revisa cada criterio: ¿se puede comprobar con una prueba automática? Si no, di qué dato le falta.
11. Escribe solo la especificación: ni código ni pruebas, y no toques `docs/proyecto-final.md`. Trabajas en `main`, sin ramas.
