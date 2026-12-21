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

## Fuera de alcance
- Cambiar el motor de reparto más allá de X8 y X11.
