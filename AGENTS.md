# AGENTS.md — Calendario de guardias CPBV

## Verificar
- Todo: `./verificar` (unos diez minutos). Con `--largo` regenera además los calendarios de 2027 y comprueba que salen idénticos.
- Rápido: `./verificar --rapido` (unos diez segundos: auditores, comparación, reglas e `index.html`; sin las pruebas del motor ni las del navegador). Lo usan los hooks al terminar y al hacer commit. El completo, al cerrar cada paso y al entregar.
- Un solo grupo: `node --test tests/motor.test.js` o `python3 tests/app.prueba.py` (necesita Playwright; si falta, sale como «sin comprobar» y `verificar` termina en INCOMPLETO, nunca en OK).
- Hook de git (`.githooks/`): pasa `verificar --rapido` y el detector de atajos en cada commit. Con el plugin `arnes`, se activa solo al empezar la sesión; sin él, en cada copia nueva: `git config core.hooksPath .githooks`.
- Tras tocar `src/` o `datos/`: `node scripts/construir.js`. `index.html` se genera, no se edita a mano.

## Trampas del código
- Nunca `//` a mitad de una línea de JavaScript con código detrás: se traga el resto de la línea. Usa `/* */`. `verificar` lo busca (`comprobaciones/comentarios-que-tragan-codigo.py`).
- `validador/` es un auditor escrito aparte, a propósito, sin mirar `src/motor.js`. No los unifiques ni copies código de uno a otro: su valor es que se equivoquen por separado. Si discrepan, decide con `documentos/reglas.md` y un caso contado a mano.
- Cambiar un peso, el orden de las llamadas a `rnd()` o los pasos del generador cambia los calendarios de 2027. Si los datos ya se han repartido, no los regeneres sin avisar.
- Los calendarios `cpbv-2026`, `cpbv-2027-aprobado`, `cpbv-2027-decreto-1770` y las propuestas son transcripciones de documentos oficiales: no se corrigen aunque tengan errores.
- El motor corre también dentro de un worker que lee el texto de `<script id="motor">`: no uses en él `document`, `window` ni `require`.

- `src/modelo-lectura.js` lo escribe `scripts/entrenar-lectura.py`. Si cambias `casilla` o `normaliza` en `src/leer.js`, hay que volver a entrenar: la red espera las casillas recortadas exactamente así.
- La lectura acepta las dos plantillas del servicio: meses de 5 filas (dos de vacaciones, hasta el decreto 1770) y de 4 (una, como el IDT.2027.01). Si un PDF lleva texto, los turnos, los refuerzos y los turnos de Fallas salen del texto (`deTexto` en `src/leer.js`); de la imagen salen las vacaciones y los colores. `tests/hoja_oficial.py` dibuja la plantilla nueva para las pruebas, sin publicar el PDF.
- `src/app.js`, `src/ayuda.js`, `src/importar.js`, `src/movil.js` y `src/asistente.js` son trozos de un mismo programa: `construir.js` los une en un solo bloque, en ese orden, y no funcionan sueltos.

## Decisiones que no están en el código
- Coste cero: ni claves, ni servicios de pago, ni suscripciones que puedan cobrar. El asistente de la web pública pregunta a la IA gratuita de Cloudflare (Workers AI, plan gratuito sin tarjeta) a través de `servicios/chat-worker.js`, desplegado a mano en la cuenta del usuario; su dirección va en `servicios/direccion.txt`. Al pasar del cupo da error y no cobra: entonces contesta el asistente local. Nunca añadir un medio de pago a esa cuenta. Dentro de claude.ai usa la cuenta de cada persona.
- La IA no toca nada: elige una acción de una lista cerrada (`validaAccion` en `src/asistente.js`) y la ejecuta la aplicación. Generar y arreglar se confirman antes.
- Noche de Fallas: van los tres turnos libres que no salen de guardia esa mañana (no van los del 18, 19 y 20), como el decreto de 2027 y el servicio (en el tipo de 2026 solo quedan dos libres y va también el que sale de guardia: aviso inevitable); el 19 y el 20 no hay refuerzos. Para los descansos cuenta con el horario del calendario (`fallas.inicio`, `fallas.horas`; si falta, 20:00 a 5:00): el firmado IDT.2027.01 dice de 19:00 a 7:00. Pendiente: el usuario dudó si debían ir todos los libres; está en `documentos/pendientes.md`. Los corregidos de 2027 se generaron con el motor de la versión 3 y solo se cambió quién va a Fallas (`scripts/generar-2027.js` lo reproduce).
- La aplicación que se reparte lleva de base solo los firmados de 2026 y 2027 (decisión del 22/12/2026). El corregido (`cpbv-2027-recomendado`) y las propuestas siguen en `datos/` para los PDF y las pruebas: `tests/app.prueba.py` construye su propia versión con ellos (`node scripts/construir.js --pruebas RUTA`). Desde el 23/12/2026 `datos/cpbv-2027-aprobado.json` es el IDT.2027.01 (mismo id, para que lo guardado en los navegadores siga apuntando al firmado). El del Decreto 2026-1770 queda en `datos/cpbv-2027-decreto-1770.json`: de él salen el corregido, los PDF y varias pruebas, y en la app de pruebas sale como «Anterior».
- «Firmado» es la palabra para el calendario aprobado por decreto.
- El asistente no cambia ningún calendario por su cuenta. Generar sí puede, si se le pide con una orden clara, porque crea calendarios nuevos. Para lo demás propone, el motor calcula el efecto y la persona acepta.
- Un dato que no se lee con seguridad se enseña para confirmarlo. No se rellena en silencio.
- Refuerzos: todos los días de mayo a septiembre y algo más que el aprobado en enero y febrero. Con eso, 18 personas se quedan sin refuerzo en un cuatrimestre como mínimo (33 en año bisiesto).
- Regla de dos años: un día negro, un festivo o la cremà no le vuelven a tocar al mismo turno en los dos años siguientes. Se decide antes que nada, en `planificar`, mirando varios años por delante; el generador solo rellena alrededor.
- Lo generado sale limpio o explica por qué no: si ninguna semilla llega a cero avisos, la aplicación sigue buscando, salvo por los avisos de días negros, que decide `planificar` y buscar más no cambia. `negrosForzados` dice cuándo el año anterior lo hace imposible (`'siempre'`, `'vacaciones'`) o solo se evitaría saltándose la regla de parejas (`'parejas'`).
- Navidad (24, 25 y 31 de diciembre y 1 y 6 de enero siguientes): ningún turno hace dos días negros. Es norma desde el 25/12/2026, por indicación del usuario; `planificar` no la rompe nunca y `generar` deja libre al final de diciembre el turno que el plan pone el 1 de enero siguiente.
- En ordenador la web no cambia por el móvil: lo del móvil va por debajo de 820 px y en `src/movil.js`.
- `sw.js` pide siempre primero la versión de internet. No lo cambies a «primero lo guardado»: la gente se quedaría con calendarios viejos.
- Las reglas, su fuente y los supuestos están en `documentos/reglas.md`. Una regla nueva entra ahí, en el motor, en el auditor, en `src/ayuda.js` y en una prueba. `verificar` comprueba los tres últimos por el código de la regla; las ausencias antiguas, pendientes de decidir, están en `comprobaciones/reglas-excepciones.txt`.
- «Norma» es lo que hace que el calendario esté mal. «Reparto» es equidad. No subas un criterio a norma sin fuente.
- No se guardan aquí los decretos en PDF ni nombres de personas.
- Las propuestas se marcan siempre como propuesta de trabajo, no como documento oficial. Sin escudo del Consorcio.

## Cuestiones de criterio
- Aspecto igual al de las guías BUP-211 y AEA-261: cabecera oscura, línea roja, Source Serif en los títulos, Barlow Condensed en el cuadrante, esquinas poco redondeadas. Sobrio: nada infantil ni con aire de plantilla.
- Textos para oficiales y compañeros: frases cortas, sin jerga de programación.
- Todo en español.

## Forma de trabajo
- Una tarea por sesión. Antes de empezar, di de qué tipo es (1 clara y pequeña, 2 compleja, 3 larga).
- Tareas 2-3: spec en `specs/` y plan en `planes/`. Un commit por paso verificado.
- Primero la prueba que falla, después el código.
- Si la tarea, la spec o una prueba parecen imposibles o contradictorias, para y pregunta. No las rodees: ni casos especiales, ni pruebas saltadas, ni errores tragados, ni un comentario que lo justifique.
- Al terminar una tarea 2-3, la revisa un agente que no la escribió, contra la spec y solo con lectura.
- Si el usuario te corrige, pregunta cómo evitar que se repita (comprobación en `./verificar`, línea de criterio o nada). Tras dos correcciones de lo mismo, propón empezar en limpio con un prompt de relevo.
- Antes de dar algo por terminado, `./verificar` (completo). Entrega con su salida.
