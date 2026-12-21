# Calendario de guardias CPBV

Aplicación para revisar, comparar y crear el calendario anual de guardias de bomberos con seis turnos, y dos propuestas corregidas para 2027.

**Usarla:** https://fd-fire.github.io/Calendario-CPBV/ (móvil, tableta u ordenador). También puedes descargar `index.html` y abrirlo sin conexión.

| Pantalla | Para qué |
|---|---|
| Calendarios | Elegir cuál se mira, subir uno (PDF del decreto, imagen, Excel o copia) y decidir cuál cuenta de cada año |
| Cuadrante | El año entero. Elige un subíndice para ver solo lo suyo. Toca un día para cambiarlo |
| Revisión | 27 comprobaciones: qué pide cada una, de dónde sale y la fecha de cada fallo |
| Contadores | Guardias, sábados, domingos, festivos y días negros por turno; cómo se compensa con los años anteriores; refuerzos por subíndice |
| Comparar | Todos los calendarios del mismo año, regla a regla, con la explicación al pasar por encima |
| Crear un año | Calendarios nuevos, o uno corregido cambiando lo mínimo. Avisa si falta el año anterior |
| Asistente | Contesta preguntas sobre el calendario abierto y prueba cambios antes de aplicarlos |

Todo funciona en el navegador, sin coste y sin enviar datos a ningún sitio. Los calendarios que subas, edites o generes se guardan en ese navegador; para pasarlos a otra persona, «Descargar», «Copia para esta aplicación». [Cómo lee los PDF y cuánto acierta](documentos/lectura.md).

## Calendarios de 2027
| Calendario | Normas incumplidas | Reparto a revisar | Días que cambian de turno |
|---|---|---|---|
| Aprobado (Decreto 2026-1770) | 2 | 14 | – |
| Cambios mínimos | 0 | 7 | 52 |
| **Recomendado** | **0** | **0** | 192 |

Análisis: [`documentos/informe-auditoria-2027.md`](documentos/informe-auditoria-2027.md). Reglas y fuentes: [`documentos/reglas.md`](documentos/reglas.md).

## Para quien lo mantenga
`./verificar` dice si todo está bien. `src/` tiene el código, `datos/` los calendarios, `validador/` un segundo auditor independiente y `scripts/construir.js` genera `index.html`. `vendor/` es pdf.js 3.11.174 de Mozilla (licencia Apache 2.0).

Propuesta de trabajo. No es un documento oficial del Consorcio.
