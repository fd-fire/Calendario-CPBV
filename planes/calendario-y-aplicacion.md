# Plan · Calendario 2027 corregido y aplicación

- **Estado:** hecho
- **Tipo:** 3 (larga)
- **Spec:** `specs/calendario-y-aplicacion.md`
- **Creado:** 2026-12-21

## Pasos
- [x] 1. Transcribir 2026, 2027 y las dos propuestas · Comprobación: pruebas de transcripción y contraste con las imágenes · ✔ 2026-12-21
- [x] 2. Leer el acuerdo en el BOP y fijar reglas con su fuente · Comprobación: `documentos/reglas.md` · ✔ 2026-12-21
- [x] 3. Motor: auditoría y generador · Comprobación: `node --test tests/motor.test.js` · ✔ 2026-12-21
- [x] 4. Auditor independiente en Python · Comprobación: `python3 validador/comparar.py` · ✔ 2026-12-21
- [x] 5. Calendarios recomendado y de cambios mínimos · Comprobación: `./verificar --largo` · ✔ 2026-12-21
- [x] 6. Aplicación · Comprobación: `python3 tests/app.prueba.py` · ✔ 2026-12-21

## Registro
- 2026-12-21: la revisión independiente encontró cinco puntos que el motor no veía (refuerzo pegado a Fallas, separación con diciembre del año anterior, días de verano sin refuerzo, refuerzos junto a vacaciones y fines de semana seguidos). Son ahora reglas con su prueba, y se regeneraron los dos calendarios.
- 2026-12-21: la revisión final contra la spec encontró seis puntos más (dos cifras del informe, dos refuerzos seguidos, enlace del descanso con el año anterior, guardias por turno y validación al abrir copias). Prueba en rojo, arreglo y prueba en verde. Los calendarios no cambian.
- El plan no esperó aprobación previa: la petición era hacer el trabajo entero. Las decisiones abiertas están en la spec con (*).
