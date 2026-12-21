# Calendario de guardias CPBV

Aplicación para revisar, comparar y crear el calendario anual de guardias de bomberos con seis turnos, y una propuesta corregida para 2027.

**Usarla:** https://fd-fire.github.io/Calendario-CPBV/ (móvil, tableta u ordenador). También puedes descargar `index.html` y abrirlo sin conexión.

| Pantalla | Para qué |
|---|---|
| Calendarios | Elegir cuál se mira, subir uno (PDF del decreto, imagen, Excel o copia) y decidir cuál cuenta de cada año. En «Descargar», bajar varios a la vez |
| Calendario | El año entero, con la revisión al lado: qué pide cada regla, de dónde sale y la fecha de cada fallo. El botón «Revisión» se marca si hay algo, y ofrece arreglarlo |
| Análisis de datos | Eliges qué calendarios y en qué orden. Gráficos de quesitos y líneas de días negros, rojos y vacaciones, quién hace cada día especial y los contadores de cada uno |
| Reglas | Todas las normas, criterios y preferencias con su fuente. Las cifras (jornada, descansos, asuntos propios…) se pueden cambiar |
| Generador de calendarios | Uno o hasta diez años seguidos que encajan entre ellos. Sigue buscando si queda algún aviso y dice cuáles no se pueden evitar |
| Lo mío | En el móvil: tu próxima guardia, tu mes, tus refuerzos y vacaciones. Se puede instalar y funciona sin conexión |
| Asistente | Contesta preguntas sobre el calendario abierto y prueba cambios antes de aplicarlos. Lo que no sabe se lo pregunta a una IA gratuita, que también puede abrir calendarios o generar años (esto último, si aceptas) |

Tema claro y oscuro, a elegir.

Todo funciona en el navegador y sin coste. Solo las preguntas que el asistente no sabe contestar se mandan, con los datos del calendario abierto, a la IA gratuita de Cloudflare. Los calendarios que subas, edites o generes se guardan en ese navegador; para pasarlos a otra persona, «Descargar», «Copia para esta aplicación». [Cómo lee los PDF y cuánto acierta](documentos/lectura.md).

## Calendarios de 2027
| Calendario | Normas incumplidas | Reparto a revisar |
|---|---|---|
| Firmado (Decreto 2026-1770) | 2 | 15 |
| **Corregido** (nuestra propuesta) | **0** | **0** |

De los 365 días, en 173 trabaja el mismo turno en los dos y en 192 trabaja otro.

Análisis: [`documentos/informe-auditoria-2027.md`](documentos/informe-auditoria-2027.md). Reglas y fuentes: [`documentos/reglas.md`](documentos/reglas.md).

## Para quien lo mantenga
`./verificar` dice si todo está bien. `src/` tiene el código, `datos/` los calendarios, `validador/` un segundo auditor independiente y `scripts/construir.js` genera `index.html`. `vendor/` es pdf.js 3.11.174 de Mozilla (licencia Apache 2.0).

Propuesta de trabajo. No es un documento oficial del Consorcio.
