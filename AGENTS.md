# AGENTS.md — Calendario de guardias CPBV

## Verificar
- Todo: `./verificar` (menos de un minuto). Con `--largo` regenera además los calendarios de 2027 y comprueba que salen idénticos.
- Un solo grupo: `node --test tests/motor.test.js` o `python3 tests/app.prueba.py` (necesita Playwright; si falta, se omite).
- Tras tocar `src/` o `datos/`: `node scripts/construir.js`. `index.html` se genera, no se edita a mano.

## Trampas del código
- `validador/` es un auditor escrito aparte, a propósito, sin mirar `src/motor.js`. No los unifiques ni copies código de uno a otro: su valor es que se equivoquen por separado. Si discrepan, decide con `documentos/reglas.md` y un caso contado a mano.
- Cambiar un peso, el orden de las llamadas a `rnd()` o los pasos del generador cambia los calendarios de 2027. Si los datos ya se han repartido, no los regeneres sin avisar.
- Los calendarios `cpbv-2026`, `cpbv-2027-aprobado` y las propuestas son transcripciones de documentos oficiales: no se corrigen aunque tengan errores.
- El motor corre también dentro de un worker que lee el texto de `<script id="motor">`: no uses en él `document`, `window` ni `require`.

## Decisiones que no están en el código
- Las reglas, su fuente y los supuestos están en `documentos/reglas.md`. Una regla nueva entra ahí, en el motor, en el auditor y en una prueba.
- «Norma» es lo que hace que el calendario esté mal. «Reparto» es equidad. No subas un criterio a norma sin fuente.
- No se guardan aquí los decretos en PDF ni nombres de personas.
- Las propuestas se marcan siempre como propuesta de trabajo, no como documento oficial. Sin escudo del Consorcio.

## Cuestiones de criterio
- Aspecto igual al de las guías BUP-211 y AEA-261: cabecera oscura, línea roja, Barlow, esquinas poco redondeadas.
- Textos para oficiales y compañeros: frases cortas, sin jerga de programación.
- Todo en español.

## Forma de trabajo
- Una tarea por sesión. Antes de empezar, di de qué tipo es (1 clara y pequeña, 2 compleja, 3 larga).
- Tareas 2-3: spec en `specs/` y plan en `planes/`. Un commit por paso verificado.
- Primero la prueba que falla, después el código.
- Al terminar una tarea 2-3, la revisa un agente que no la escribió, contra la spec y solo con lectura.
- Si el usuario te corrige, pregunta cómo evitar que se repita (comprobación en `./verificar`, línea de criterio o nada). Tras dos correcciones de lo mismo, propón empezar en limpio con un prompt de relevo.
- Antes de dar algo por terminado, `./verificar`. Entrega con su salida.
