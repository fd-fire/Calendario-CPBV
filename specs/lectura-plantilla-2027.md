# Spec · Leer el calendario oficial nuevo de 2027 (IDT.2027.01)

- **Estado:** implementada
- **Creada:** 2026-12-23

## Problema
El 23/12/2026 el servicio mandó un calendario general de guardias de 2027 nuevo (IDT.2027.01), en PDF A3, en PDF firmado y en foto. La aplicación decía «Hay un cuadrante, pero no parece el general de guardias». La plantilla ha cambiado: cada mes trae una sola fila de vacaciones (antes, dos). La lectura suponía 5 filas por mes, medía mal el alto de fila y cortaba las letras (E leída como F).

## Para quién
Cualquier compañero que suba el calendario que le llega del servicio, desde el móvil o el ordenador.

## Requisitos
- R1. Lee la plantilla de 4 filas por mes y la de 5, en PDF y en imagen.
- R2. Si el PDF lleva texto, los turnos y refuerzos salen del texto: exactos, sin casillas dudosas.
- R3. Los turnos de Fallas se rellenan desde la nota del cuadrante («Turnos D, B y E») y se piden confirmar.
- R4. Las vacaciones se leen aunque el rótulo «Vac-X» tape parte de la franja, sin juntar franjas vecinas de otro color.
- R5. Un PDF del servicio (firmado, IDT, calendario general) se propone como firmado.
- R6. Los cuadrantes antiguos se siguen leyendo igual.

## Casos límite
- Texto incompleto, de otro año o con algo que no es un turno: se descarta y queda lo leído de la imagen.
- Cuadrante repartido en dos páginas: el texto de cada página se coloca debajo del anterior.
- Foto pequeña: lo dudoso sale como duda; si las vacaciones no cuadran, se avisa (como antes).

## Fuera de alcance
- Cambiar el firmado de base de la aplicación por el IDT.2027.01 (se decide aparte, con el usuario).
- Volver a entrenar la red de lectura.

## Decisiones tomadas
- El texto manda sobre la imagen para turnos y refuerzos; la imagen sigue mandando en vacaciones y colores.
- No se publica el PDF original: las pruebas dibujan la plantilla con `tests/hoja_oficial.py`.

## Preguntas abiertas
Ninguna.

## Hecho cuando
`./verificar` pasa con `tests/lectura-texto.test.js` y `tests/lectura.prueba.py`, y los tres ficheros del usuario se leen sin fallos (comprobado a mano: PDF A3 y firmado exactos; foto con turnos y refuerzos exactos).
