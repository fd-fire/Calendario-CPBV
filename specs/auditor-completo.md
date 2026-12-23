# Spec · Auditor completo y pruebas de todas las reglas

- **Estado:** acordada (23/12/2026, el usuario: «si has encontrado esos fallos o mejoras, mejor apañarlas bien»)
- **Tipo:** 2

## Problema
La auditoría de marco_ia (23/12/2026) encontró que la norma «una regla nueva entra en reglas.md, en el motor, en el auditor, en la ayuda y en una prueba» no se cumplía del todo: seis criterios de reparto los revisa solo el motor, sin la segunda opinión del auditor, y seis reglas no tienen una prueba que demuestre que el motor detecta su fallo. Las normas (lo que hace que un calendario esté mal) sí las revisan los dos.

## Requisitos
- R1. El auditor (`validador/auditar.py`) revisa, escritos a partir de `documentos/reglas.md` y de la ayuda, **sin mirar el código del motor**: `festivo-repetido`, `findes-seguidos`, `ref-descanso32`, `ref-temporada`, `ref-vacaciones` y `turno-corto`. Cada convenio que no fije reglas.md se escribe en la cabecera del auditor, como los demás.
- R2. `validador/comparar.py` compara esas seis reglas entre el motor y el auditor en los nueve calendarios de prueba (mismo número de casos, o «hay / no hay» si cada uno cuenta a su manera, explicando por qué).
- R3. Si el motor y el auditor discrepan, se decide con reglas.md y un caso contado a mano; no se ajusta uno para que coincida con el otro sin ese caso.
- R4. `tests/motor.test.js` tiene una prueba por cada regla sin prueba propia (`festivo-repetido`, `ref-descanso32`, `ref-rojos`, `rojos-acumulado`, `turno-corto`, `finde`): se estropea a propósito un calendario correcto y el motor tiene que detectarlo. El calendario sin estropear sigue sin avisos.
- R5. `comprobaciones/reglas-excepciones.txt` queda vacío de ausencias (o con el motivo escrito de las que se decida no cubrir).

## Fuera de alcance
- No se toca nada que cambie la web: `index.html`, `src/`, `datos/`, `sw.js`. Si para cumplir algo hiciera falta, se para y se pregunta.
- No se cambian los calendarios ni las reglas del motor.

## Hecho cuando
- `./verificar` completo pasa (salvo la prueba del navegador, que es la tarea siguiente), sin excepciones pendientes en las reglas.
- Revisión independiente sin fallos que corregir.
- `git diff` no toca `index.html`, `src/`, `datos/` ni `sw.js`.
