# Plan · Leer el calendario oficial nuevo de 2027 (IDT.2027.01)

- **Estado:** hecho
- **Tipo:** 2 (compleja)
- **Spec:** `specs/lectura-plantilla-2027.md`
- **Creado:** 2026-12-23

## Objetivo
La aplicación lee el IDT.2027.01 en PDF y en imagen, y los cuadrantes antiguos igual que antes.

## Hecho cuando
`./verificar` pasa y los tres ficheros del usuario se leen sin fallos.

## Qué se ha leído
`src/leer.js` (meses, celdas, vacaciones), `src/importar.js` (subida de PDF), `tests/app.prueba.py` (lectura de imagen de 5 filas), los PDF del usuario (fuera del repo).

## Fuera de alcance
Cambiar el firmado de base. Reentrenar la red.

## Pasos
- [x] 1. Pruebas que fallan: `tests/lectura.prueba.py` (plantilla de 4 filas en PDF, imagen grande e imagen pequeña) y `tests/lectura-texto.test.js` · Comprobación: fallaban con «no parece el general de guardias».
- [x] 2. Filas por mes: 4 o 5 según el alto medido, y si la lectura no es segura se prueba la otra · Comprobación: los PDF y la foto del usuario se leen; los antiguos, igual.
- [x] 3. Vacaciones con rótulo encima y unión entre meses · Comprobación: 18 periodos exactos en los PDF.
- [x] 4. Texto del PDF: turnos, refuerzos y Fallas (`deTexto`, `usaTexto`, `textoPagina`) · Comprobación: pruebas en verde, 0 dudas.
- [x] 5. `./verificar` y revisión independiente.

## Riesgos y dudas
Fotos muy pequeñas: alguna franja de vacaciones puede salir corta; se avisa.

## Registro
- 2026-12-23: plan creado y hecho.
