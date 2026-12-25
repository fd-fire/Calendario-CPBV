# Calendario de guardias CPBV

Aplicación para revisar, comparar y crear el calendario anual de guardias de bomberos con seis turnos. En el repositorio está también una propuesta corregida para 2027.

**Usarla:** https://fd-fire.github.io/Calendario-CPBV/ (móvil, tableta u ordenador). También puedes descargar `index.html` y abrirlo sin conexión.

**Tutoriales en vídeo, con subtítulos:** [en el ordenador](tutoriales/tutorial-ordenador.mp4) (4 min) y [en el móvil](tutoriales/tutorial-movil.mp4) (1 min 40 s). Código QR para compartirla: [cartel](tutoriales/qr-cartel.png) o [solo el QR](tutoriales/qr.png).

Lleva de base los calendarios firmados de 2026 y 2027.

| Pantalla | Para qué |
|---|---|
| Calendarios | Elegir cuál se mira, subir uno (PDF del servicio, imagen, Excel o copia; lee las dos plantillas, la de dos filas de vacaciones y la de una), decidir cuál cuenta de cada año y eliminar los tuyos que ya no quieras (los de base no se pueden borrar). En «Descargar», bajar varios a la vez |
| Calendario | El año entero, con la revisión al lado: qué pide cada regla, de dónde sale y la fecha de cada fallo. El botón «Revisión» se marca si hay algo, y ofrece arreglarlo |
| Análisis de datos | Eliges qué calendarios y en qué orden. Gráficos de quesitos y barras de días negros, rojos y vacaciones, quién hace cada día especial y los contadores de cada uno |
| Reglas | Todas las normas, criterios y preferencias con su fuente. Las cifras (jornada, descansos, asuntos propios…) se pueden cambiar |
| Generador de calendarios | Uno o hasta diez años seguidos que encajan entre ellos. Sigue buscando mientras queden avisos que se puedan quitar, y dice cuáles no se pueden evitar y por qué |
| Lo mío | En el móvil: tu próxima guardia, tu mes, tus refuerzos y vacaciones. Se puede instalar y funciona sin conexión |
| Asistente | Contesta preguntas sobre el calendario abierto y prueba cambios antes de aplicarlos. Lo que no sabe se lo pregunta a una IA gratuita, que también puede abrir calendarios o generar años (esto último, si aceptas) |

Tema claro y oscuro, a elegir.

Todo funciona en el navegador y sin coste. Solo las preguntas que el asistente no sabe contestar se mandan, con los datos del calendario abierto, a la IA gratuita de Cloudflare. Los calendarios que subas, edites o generes se guardan en ese navegador; para pasarlos a otra persona, «Descargar», «Copia para esta aplicación». [Cómo lee los PDF y cuánto acierta](documentos/lectura.md).

## Calendarios de 2027
| Calendario | Normas incumplidas | Reparto a revisar |
|---|---|---|
| **Firmado** (IDT.2027.01, 23/12/2026) | 4 | 13 |
| Primer firmado (Decreto 2026-1770, anterior) | 3 | 13 |
| **Corregido** (nuestra propuesta) | **0** | **0** |

El corregido se hizo a partir del primer firmado: de los 365 días, en 173 trabaja el mismo turno en los dos y en 192 trabaja otro. Las incongruencias del firmado nuevo están en [`documentos/firmado-idt-2027.md`](documentos/firmado-idt-2027.md).

Análisis: [`documentos/informe-auditoria-2027.md`](documentos/informe-auditoria-2027.md). Reglas y fuentes: [`documentos/reglas.md`](documentos/reglas.md).

## Para quien lo mantenga
`./verificar` dice si todo está bien. `src/` tiene el código, `datos/` los calendarios, `validador/` un segundo auditor independiente y `scripts/construir.js` genera `index.html`. `vendor/` es pdf.js 3.11.174 de Mozilla (licencia Apache 2.0).

Propuesta de trabajo. No es un documento oficial del Consorcio.
