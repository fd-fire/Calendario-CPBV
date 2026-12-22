# Versión 4

Pedido el 21/12/2026. Tipo de tarea: 3.

## Qué se quiere
| Id | Qué | Cómo se comprueba |
|---|---|---|
| X1 | Navegación: Calendarios · Calendario · Análisis de datos · Reglas · Generador de calendarios | Prueba en navegador |
| X2 | Al abrir un calendario se ve el cuadrante. La revisión se despliega a la derecha con un botón que se marca si hay fallos, y trae «Arreglar» | Prueba en navegador |
| X3 | Calendarios tiene una pestaña para descargar los guardados, uno o varios a la vez | Prueba: descarga un .zip con varios |
| X4 | El generador deja descargar de una vez todos los años de una serie, explica la búsqueda y las preferencias y avisa si faltan años anteriores | Prueba en navegador |
| X5 | Análisis de datos: se eligen los calendarios y su orden; gráficos (quesitos y barras) de días negros, rojos, guardias por mes, vacaciones y refuerzos; dice qué hay que cambiar | Prueba y captura |
| X6 | Reglas: todas, explicadas, con su fuente; las cifras se cambian ahí y las usan la revisión y el generador | Prueba: cambiar el máximo al mes cambia la revisión |
| X7 | Tema claro y oscuro (antracita), con botón, y se recuerda | Prueba y captura |
| X8 | Parejas Nochebuena-Navidad y Año Nuevo-Nochevieja: preferencia, sin contar como fallo | Pruebas del motor |
| X9 | Explicaciones del asistente comprensibles | Lectura |
| X10 | Chat con IA gratis (Cloudflare) que puede manejar la aplicación con acciones cerradas | Plan en `planes/chat-integrado.md` y prueba |
| X11 | Otro tipo de calendario (1/4 todo el año, vacaciones en 4 periodos) | Decidido el 21/12/2026 (ver abajo). Pendiente de construir |

## X11: calendario 1/4 (decisiones del usuario, 21/12/2026)
Como el de 2026: bloques de 14 días de jueves a miércoles; en cada bloque un turno está fuera (6 días de descanso y 8 de vacaciones) y los otros cinco hacen la guardia por orden. Del 16/12 al 14/01 no hay vacaciones.
1. En los 6 días de descanso del bloque no hay refuerzos de ese turno.
2. El orden de los bloques es rígido, como el del servicio; si algo no cuadra, la aplicación avisa.
3. El orden de los turnos en los bloques lo elige el programa.
4. El turno que está en sus días de descanso no va a la noche de Fallas.
Criterios de aceptación: el generador produce un 1/4 que reproduce la forma del 2026 (336 de 336 días del esqueleto), la revisión lo reconoce como tipo 1/4 y aplica estas cuatro reglas, y las pruebas lo comprueban.

## Noche de Fallas (indicación del usuario, 22/12/2026) — sustituido en parte por el cambio de las 11:14, más abajo
A Fallas solo no van los turnos que trabajan el 19 y el 20 de marzo. Esos dos días no hay refuerzos por subíndice (así vienen los cuadrantes del servicio), así que nadie de un turno que va se queda sin ir por reforzar. El resto sí va, también el turno que sale de guardia el 19 por la mañana: son horas extra que todos quieren, así que hay que repartir entre años a quién le toca trabajar el 19 y el 20 y quién va. Se mira por turnos enteros; los subíndices son secundarios.
1. Se quita el criterio anterior «A Fallas no va quien sale de guardia esa mañana» (`fallas-salida`), en todos los tipos de calendario.
2. Nuevo criterio `fallas-reparto`: contando este año y los cinco anteriores con turnos de Fallas conocidos, ningún turno va más de dos veces que otro. El generador prefiere a los turnos que menos han ido.
3. Nueva norma `fallas-refuerzo`: ningún refuerzo el 19 ni el 20 de marzo. El generador ya no los pone.
4. Nueva norma `ref-negros`: ningún refuerzo en los días negros, como en los cuadrantes del servicio. Se puede permitir con una opción en Reglas.
5. En el tipo de 2026 se mantiene que el turno que está fuera no va (`fallas-fuera`).
6. Sigue valiendo el descanso semanal de 32 h, con la noche de 20:00 a 5:00: si el que sale de guardia el 19 no lo respeta, no puede ir.
Criterio de aceptación: pruebas del motor, los dos auditores coinciden, y los calendarios 2027 a 2031 corregidos salen sin normas incumplidas y sin avisos de reparto.

### Cambio el mismo día (decisión del usuario, 22/12/2026, 11:14)
Al comprobar el decreto de 2027 (van E, B y D; F, libre, sale de guardia el 19 y no va) y las propuestas recibidas, se vuelve a lo que hace el servicio: van los tres turnos libres que no salen de guardia esa mañana (`fallas-salida`, reparto). Se retira `fallas-reparto`: con esa regla quién va queda fijado por quién trabaja el 18, el 19 y el 20. Se mantienen `fallas-refuerzo`, `ref-negros` y `fallas-fuera`. La duda de si deberían ir todos los libres queda en `documentos/pendientes.md`.

## Fuera de alcance
- Cambiar el motor de reparto más allá de X8 y X11.
