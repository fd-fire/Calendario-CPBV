# Plan · Navidad como norma y series más limpias

Spec: `specs/navidad-y-series.md`. Tarea de tipo 2.

1. Medir antes (sin tocar código): series de 5 años desde el firmado y desde el corregido, búsqueda rápida y normal. Resultado: los avisos de días negros los deja el plan (`planificar`) y no cambian buscando más; la regla de parejas a dos años es la que más cierra; y el final de diciembre de un año decide qué turnos pueden hacer el 1 de enero del siguiente.
2. Prueba primero: el firmado 2027 pasa a 4 normas (con `navidad-doble`); diez años seguidos nunca tienen dos días negros en la misma Navidad.
3. Motor: `navidad-doble` a norma; en `planificar`, el cruce diciembre-enero deja de ser un coste y pasa a estar prohibido. Auditor: `navidad-doble` a `NORMAS`.
4. `planificar` devuelve también el turno del 1 de enero del año siguiente (`siguiente`); `generar` le guarda 72 h libres al final de diciembre.
5. `negrosForzados` distingue `'parejas'`. La aplicación: la búsqueda no se alarga por avisos de días negros; mensajes nuevos (parejas, plan de varios años) y `cierre` sin prometer lo que no pasa.
6. Documentos, README y pruebas de la aplicación con las cifras nuevas.
7. Regla de parejas configurable (`parejasAnyos`), pedida por el usuario a mitad de tarea.
8. Tras la revisión independiente: la Navidad manda sobre la víspera de vacaciones (`planificarSeguro`, `repartirNegros`), Navidad doble por persona con refuerzos, `planDias`, textos honestos y pruebas.
9. Medir después con las mismas series; `./verificar`; revisión independiente; commit y push; copia en claude.ai.
