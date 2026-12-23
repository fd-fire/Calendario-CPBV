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
