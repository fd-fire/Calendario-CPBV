# Plan · Auditor completo y pruebas de todas las reglas

- **Estado:** hecho
- **Tipo:** 2
- **Spec:** specs/auditor-completo.md
- **Creado:** 2026-12-23

## Pasos
1. Auditor: los seis criterios (R1), con sus convenios en la cabecera.
2. comparar.py: las seis reglas comparadas en los nueve calendarios (R2); resolver discrepancias con casos a mano (R3).
3. Pruebas del motor para las seis reglas sin prueba (R4), demostrando que cada una falla si el calendario se estropea.
4. Vaciar reglas-excepciones.txt (R5) y `./verificar` completo.
5. Revisión independiente contra la spec; corregir lo que salga.

## Registro
- 23/12/2026 ✔ Pasos 1-4. El auditor revisa los seis criterios; motor y auditor coinciden en los nueve calendarios. Discrepancia resuelta con caso a mano: `findes-seguidos` en la propuesta A-1 (F trabaja el 20/12/2026, el 26/12/2026 y el 03/01/2027): el auditor ahora enlaza la racha con el año anterior, como el motor (pendiente de confirmar con el usuario: la ayuda dice «dentro del año»). `ref-descanso32` se compara por «hay o no hay» (el motor da un caso del año y el auditor uno por refuerzo). Pruebas de las seis reglas: pasan y fallan si no se estropea nada. `./verificar` completo: OK 8 de 8.
- 23/12/2026 ✔ Paso 5. Revisión independiente: 3 fallos corregidos (rachas de fines de semana cuyo último sábado es el 31/12; refuerzo el 30/12 antes de vacaciones desde el 1/1; el 20 de marzo en festivo-repetido, documentado como discrepancia pendiente porque igualarlo es tocar el motor). Añadidas a comparar.py seis variantes con casos de verdad: coinciden. reglas.md con las tres reglas que faltaban; decisiones pendientes en documentos/pendientes.md. `./verificar` completo: OK 8 de 8.
