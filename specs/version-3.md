# Spec · Versión 3

Pedido el 21/12/2026. Sustituye a la versión 2 donde la contradiga.

## Qué tiene que pasar
- W1. **Lo generado sale limpio.** Si las vacaciones de partida no son iguales para todos o empiezan saliendo de guardia, se ajustan un día y se dice cuáles se han movido. Tras generar, el programa intenta arreglar por sí mismo lo que quede. Solo queda pendiente lo que no tiene arreglo, y lo dice.
- W2. **Cada aviso dice qué hacer.** En la revisión, cada punto a revisar explica si hay que cambiar algo y cómo, con un botón para que lo intente la aplicación. Nunca cambia el original: trabaja sobre una copia.
- W3. **Contadores que se entienden.** Cada tabla y cada gráfica llevan una frase que dice qué cuenta, qué es bueno y qué es malo. La de refuerzos por subíndice explica el número de la casilla, con un ejemplo y una leyenda.
- W4. **Varios años seguidos.** Se piden de 1 a 10 años. Cada año se reparte contando los anteriores. Al acabar hay un resumen por año y por turno: día negro a día negro, cremà y suma de días rojos.
- W5. **Dos años de descanso.** Quien está de guardia un día negro o un festivo no lo está el mismo en los dos años siguientes. Quien hace el 19 o el 20 de marzo no hace ninguno de los dos en los dos años siguientes. Se comprueba y se tiene en cuenta al generar.
- W6. **Noche de Fallas.** Al elegir qué turnos refuerzan se evita primero a quien trabajó la cremà el año anterior, y después a quien sale de guardia esa mañana.
- W7. **Móvil.** Se instala como aplicación, abre sin conexión, tiene la navegación abajo y una pantalla con lo de cada persona: próxima guardia, el mes y sus refuerzos. La web de ordenador no cambia.

## Fuera de alcance
- Hablar con una IA dentro de la aplicación: solo plan, en `planes/chat-integrado.md`.
