# Calendario de guardias CPBV

Aplicación para revisar, comparar y generar el calendario anual de guardias de bomberos con seis turnos, y calendario 2027 corregido.

**Usarla:** https://fd-fire.github.io/Calendario-CPBV/ (móvil, tableta u ordenador). También puedes descargar `index.html` y abrirlo sin conexión.

| Pantalla | Para qué |
|---|---|
| Calendario | Cuadrante del año. Elige un subíndice para ver solo lo suyo. Toca un día para cambiarlo. Exporta a Excel, PDF o al calendario del móvil |
| Revisión | 26 comprobaciones, con la fecha de cada fallo |
| Contadores | Guardias, sábados, domingos, festivos y días negros por turno, sumando años anteriores; refuerzos por subíndice; lo que falta por colocar |
| Comparar | Todos los calendarios del mismo año, regla a regla, y la lista de días que cambian |
| Generar | Crea calendarios nuevos para cualquier año, o corrige uno cambiando lo mínimo |

Los calendarios que edites o generes se guardan en tu navegador. Para pasarlos a otra persona, usa «Guardar copia» y «Abrir copia».

## Calendarios de 2027
| Calendario | Normas incumplidas | Reparto a revisar | Días que cambian de turno |
|---|---|---|---|
| Aprobado (Decreto 2026-1770) | 2 | 13 | – |
| Cambios mínimos | 0 | 6 | 50 |
| **Recomendado** | **0** | **0** | 184 |

Análisis: [`documentos/informe-auditoria-2027.md`](documentos/informe-auditoria-2027.md). Reglas y fuentes: [`documentos/reglas.md`](documentos/reglas.md).

## Para quien lo mantenga
`./verificar` dice si todo está bien. `src/` tiene el código, `datos/` los calendarios, `validador/` un segundo auditor independiente y `scripts/construir.js` genera `index.html`.

Propuesta de trabajo. No es un documento oficial del Consorcio.
