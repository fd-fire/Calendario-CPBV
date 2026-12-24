# Pendientes y discrepancias

Cosas que se han dejado como hace el servicio, pero que se pueden cambiar si se decide.

## Noche de Fallas: ¿tres turnos o todos los libres? (22/12/2026)
- El usuario entiende que a Fallas van todos los turnos libres, también el que sale de guardia el 19 por la mañana: solo no van los que trabajan el 19 y el 20 (y esos días no hay refuerzos).
- El decreto de 2027 manda E, B y D. El 19 trabaja A y el 20 trabaja C, así que F también estaba libre, pero no va: es el turno que sale de guardia el 19 a las 8:00. Las propuestas recibidas hacen lo mismo con el turno que sale de guardia.
- Se ha dejado como el decreto y el servicio: van los tres libres que no salen de guardia (`fallas-salida`).
- Si se cambia a «todos los libres»: en el corregido de 2027 una persona de B (b11) y en 2031 una de E (e43) se quedarían sin las 32 h de descanso semanal, y habría que mover un refuerzo. De 2028 a 2030 cabría sin tocar nada.
- Con la regla del servicio, quién va a Fallas lo fija quién trabaja el 18, el 19 y el 20. De 2027 a 2031 van: A 1 vez, B 2, C 4, D 4, E 2 y F 2. Si se quiere repartir mejor, habría que planificar esos tres días varios años por delante, como se hace con los días negros.

## Días negros con refuerzo
- Por defecto no hay refuerzos en días negros, como en los cuadrantes del servicio. En Reglas se puede dejar de exigir; aun así, el generador no los pone.

## Decisiones de la revisión del auditor (23/12/2026)
- **Tres fines de semana seguidos y el cambio de año.** Decidido (usuario, 23/12/2026): cuentan aunque la racha empiece el año anterior, como ya hacían el motor y ahora el auditor (en la propuesta A-1, F trabaja el 20/12/2026, el 26/12/2026 y el 03/01/2027). **Pendiente menor:** la ayuda de la web dice «dentro del año»; habría que quitar esas palabras de `src/ayuda.js`. No se hace por ahora para no tocar la web: aprovechar el próximo cambio de la aplicación.
- **El 20 de marzo en `festivo-repetido`.** Decidido (usuario, 23/12/2026): cuenta, por ser un día delicado, como ya hacía el motor. El auditor se ha igualado. Su repetición la vigila además la regla de la cremà.
- **Vacaciones hasta el 31/12 y refuerzo el 1 o 2/1 del año siguiente.** Ni el motor ni el auditor lo miran (sí el caso contrario: refuerzo el 30/12 y vacaciones desde el 1/1). El usuario lo ve muy raro y, si pasara, se corrige a mano. Solo apuntado.

## Firmado IDT.2027.01 de base (23/12/2026)
- El generador escribe la noche de Fallas sin horario (cuenta de 20:00 a 5:00). Si el servicio mantiene la de 19:00 a 7:00 del IDT, un generado podría dejar a alguien con 11 h entre un refuerzo del 18 y la noche de Fallas sin avisar. Pendiente de decidir qué horario usar para los años siguientes.
- Repartir 2028 y 2029 a partir del IDT lleva la búsqueda rápida más a menudo a su tope de tiempo (7 minutos por año), y alguna vez queda un aviso sin la explicación de «no se puede evitar». La prueba de la serie reparte desde el primer firmado (decreto 1770), como cuando se escribió.
- La norma «sin refuerzos el 19 ni el 20» se mantiene por la indicación del 22/12/2026, aunque el IDT pone uno el 20 (f33).
- Quien tenga en su navegador una «Copia de Firmado 2027» hecha antes del 23/12/2026 tiene una copia del decreto 1770, no del IDT.

## Jornada de 35 h (Decreto 42/2019) y guardias MD — estudiado, sin implantar (24/12/2026)
Se deja apuntado por si llega a aplicarse, para hacerlo según cómo lo implanten.
- **Qué es.** El Decreto 42/2019 de la Generalitat fija 35 h semanales de jornada general (art. 4.1) y 37,5 h para los puestos de especial dedicación (art. 4.2). El art. 7 del acuerdo del CPBV remite a él para la jornada. Nuestras 1.632,5 h salen de la de 37,5 h. Falta saber cuál nos toca: el usuario lo consulta con su enlace sindical.
- **Por qué no cabe con seis turnos.** Con 35 h salen unas 1.523,7 h (en proporción; con la fórmula del art. 6 del decreto, 1.827 − 42 × 7 − 10 = 1.523 h), es decir, 59 guardias de cuadrante por persona. El ritmo de seis turnos exige 60 o 61 sin contar refuerzos. No se arregla moviendo días ni bajando horas: el generador se para y lo explica. El Consorcio no va a hacer un séptimo turno.
- **Cómo se modelaría si se aplica (plan, sin hacer).**
  - **Guardias MD.** Las del acuerdo: art. 9, mayor dedicación voluntaria y pagada aparte, que según nuestras notas del art. 7 son +1 en 2027 y +1 más desde 2028. Las 1 o 2 guardias de turno que pasan de 59 se marcarían como MD.
  - **Fila «MD» en el cuadrante, bajo Refuerzo.** Diría qué persona del turno tiene ese día su guardia como MD; si no se apunta, se cubre con cambio de guardia o con horas extra.
  - **Reparto de las MD.** Como mucho una por turno y día, separadas, equitativas en fines de semana y festivos, y sin repetir los días del año anterior.
  - **Revisión.** Un interruptor «¿Revisar 35 h?» en cada calendario, apagado de serie. Con él: obligatorias ≤ 59 y MD ≤ las del acuerdo. El aviso amarillo de «¿Tengo que hacer algo?» explicaría el arreglo.
  - **Generador.** Una opción «35 h con MD».
- **Choques conocidos.**
  - En 2027 solo hay 1 MD y los turnos de 61 guardias necesitarían 2.
  - Con 35 h no queda sitio para refuerzos por subíndice (hoy son 285, y los de todos los días de verano), que tendrían que salir de horas extra o de más MD.
  - La MD es voluntaria: el calendario solo planifica dónde caería.
- **Por confirmar cuando llegue.** Si la MD es lo mismo que la jornada ampliada voluntaria del art. 7; si las MD van con fecha fija o a elección; qué pasa con los refuerzos de verano.
- **El resto del Decreto 42/2019**, por si se aplicara. Coinciden ya: 12 h entre jornadas y vacaciones en tandas de 7 días. Además trae:
  - descanso semanal de 48 h, o 36 h como mínimo negociándolo; desde el 24/12/2026 usamos 36 h (antes 32 h, regla del servicio sin cifra en el acuerdo);
  - un fin de semana libre al mes en servicios a turnos;
  - cuadrante aprobado antes del 1 de diciembre del año anterior;
  - dos días de compensación por trabajar el 24/12, el 31/12 o el 18 de marzo.
- Descanso semanal: el generador pide dos días libres seguidos en cada semana, lo que cubre 32 y 36 h. Si alguien pone 48 h en «Reglas», la revisión lo comprueba pero el generador no se adapta (revisión independiente, 24/12/2026).
