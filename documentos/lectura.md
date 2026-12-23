# Cómo lee la aplicación un cuadrante, y cuánto acierta

Fecha: 21/12/2026. Todo ocurre en el navegador: el fichero no sale del equipo y no se usa ningún servicio externo.

1. **Encuentra la rejilla** por las bandas rojas de sábado y domingo (37 columnas) y las bandas grises de los números. Si el cuadrante viene tumbado en la página, lo endereza.
2. **Elige el general.** En un PDF con varios cuadrantes se queda con el primero que tiene turnos de la A a la F y más de cien refuerzos.
3. **Deduce el año** por el día de la semana en que empieza cada mes.
4. **Lee cada casilla** con dos redes neuronales pequeñas (83 KB en total) que van dentro de la página.
5. **Saca las vacaciones** del color de las franjas; el turno es el que no trabaja en ninguna de las franjas de ese color.
6. **Se comprueba:** guardias por turno y refuerzos por subíndice. Lo que no lee con seguridad lo enseña recortado, y no deja guardar hasta confirmarlo.

## Acierto medido
**Con los ficheros reales**, tal como los usaría una persona:

| Fichero | Turnos (365) | Refuerzos | Vacaciones | Casillas que pide confirmar |
|---|---|---|---|---|
| PDF del decreto de 2027 | 365 | 285 de 285 | 18 de 18 | 0 |
| PDF del decreto de 2026 | 365 | 285 de 285 | 24 de 24 | 4 |
| Foto de la propuesta A-1 (934 píxeles de ancho) | 365 | 285 de 285 | 24 de 24 | 61 |
| Foto de la propuesta B-1.3 (913 píxeles de ancho) | 365 | 284 de 285, y el fallo sale entre las dudas | 16 de 18 | 54 |

**Prueba exigente.** Las redes se entrenaron con esos cuadrantes, así que lo anterior es optimista. Repitiendo el entrenamiento sin ver nunca el cuadrante que se lee:

| Cuadrante que no había visto | Turnos | Refuerzos | Fallos sin avisar |
|---|---|---|---|
| 2027 | 100 % | 100 % | 0 |
| 2026 | 94,8 % | 94,0 % | 4 de 650 |
| A-1 | 100 % | 97,5 % | 0 |
| B-1.3 | 100 % | 97,2 % | 0 |

Es lo que cabe esperar si cambian la tipografía del cuadrante. Con la plantilla de siempre se parecerá más a la primera tabla.

## La plantilla del IDT.2027.01 (desde el 23/12/2026)
El calendario que mandó el servicio el 23/12/2026 trae una sola fila de vacaciones por mes; los anteriores traían dos. La lectura mide el alto de las filas y prueba con 4 y con 5 por mes. Con los tres ficheros que llegaron (PDF A3, PDF firmado y foto del móvil), turnos y refuerzos salen exactos. Si el PDF lleva texto, como estos, los turnos, los refuerzos y los turnos de Fallas se sacan del texto y no hay casillas dudosas; de la imagen salen las vacaciones y los colores. En la foto, una franja de vacaciones que pasa de un mes a otro puede salir corta: entonces avisa de que los días no cuadran.

## Lo que no lee
Fotos en perspectiva, torcidas o con reflejos; imágenes de menos de unos 15 píxeles por día; y cuadrantes con otra plantilla. En esos casos lo dice.

## Rehacer las redes
`scripts/cuadrantes-sinteticos.py` dibuja cuadrantes inventados con varias tipografías y calidades. `scripts/extraer-casillas.js` recorta las casillas. `scripts/entrenar-lectura.py` valida y entrena. Las imágenes de los decretos no están en el repositorio.
