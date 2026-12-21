# Spec · Calendario 2027 corregido y aplicación de calendarios

- **Estado:** acordada con la petición del 21/12/2026; las decisiones marcadas (*) se pueden cambiar
- **Creada:** 2026-12-21

## Problema
El calendario de guardias de 2027 se ha aprobado sin acuerdo sindical y con errores. Hacerlo a mano en Excel lleva a incumplir reglas sin darse cuenta. Se quiere un calendario de 2027 corregido y una herramienta para que los oficiales los hagan solos y sin errores.

## Para quién
Oficiales que elaboran el cuadrante (ordenador). Compañeros y sindicatos que lo consultan (también en móvil y tableta).

## Requisitos
- R1. Los calendarios oficiales de 2026 y 2027 y las dos propuestas están transcritos sin errores (365 titulares y 285 refuerzos cada uno).
- R2. Auditoría automática de todas las reglas de `documentos/reglas.md`, con los casos concretos y su fecha.
- R3. Calendario 2027 recomendado: cumple todas las normas y todos los criterios de equidad, contando lo trabajado en 2026.
- R4. Calendario 2027 de cambios mínimos: cumple todas las normas, y además corrige la Navidad doble y las vísperas de vacaciones, tocando lo menos posible el aprobado.
- R5. Se conservan las vacaciones publicadas salvo ajustes de un día (*).
- R6. Aplicación web de un solo fichero, sin servidor: ver el año, contadores por turno y por subíndice, gráficas, semáforo de reglas con lo que falta, comparación entre calendarios.
- R7. Generador automático dentro de la aplicación, para 2027 y años siguientes, con vacaciones, festivos, días negros, jornada y pesos configurables.
- R8. Edición a mano (tocar un día y cambiar el turno o el refuerzo), con revisión inmediata y deshacer.
- R9. Exportar: Excel con el formato del cuadrante, impresión en PDF, JSON y calendario personal (.ics) por subíndice.
- R10. Un auditor escrito aparte, en otro lenguaje, llega a las mismas conclusiones que el motor.

## Casos límite
- Año bisiesto: 366 días dan 61 guardias por turno. El acuerdo añade una guardia ese año, así que el objetivo se puede cambiar.
- Jornada de 35 h: el generador no inventa un calendario imposible, explica por qué no cabe.
- Sin año anterior: se audita y se genera igual, sin las reglas de rotación.
- Enlace entre años: la última guardia de diciembre cuenta para el descanso, la Navidad y la víspera de vacaciones de enero.

## Fuera de alcance
Cuadrantes de forestales, jefes de parque, sala, oficiales de apoyo y oficinas. Asignación de personas con nombre. Nóminas. Decidir cuestiones jurídicas.

## Decisiones tomadas
- (*) Contador de días negros: F hizo dos en 2026 y E ninguno, así que en 2027 E hace dos (separados) y F ninguno. Alternativa: uno por turno, sin arrastre.
- **Cambiado en la versión 2** (`specs/version-2.md`): los refuerzos siguen la temporada forestal, de mayo a septiembre. Antes: (*) Cada persona tiene al menos un refuerzo por cuatrimestre (lo pide el acuerdo y UGT) y hay refuerzo todos los días de junio a septiembre (así lo hacen los dos cuadrantes oficiales). A cambio, mayo y los meses de invierno tienen más días sin refuerzo. Alternativa: repartir igual todo el año.
- El turno con 60 guardias ordinarias y 4 refuerzos es E, como en el aprobado (en 2026 fue A).
- No se guardan en el repo los PDF originales, porque llevan nombres de personas. Se cita el expediente.

## Preguntas abiertas
Ninguna que bloquee. Quedan a decisión del servicio las marcadas con (*) y si el repositorio y la web se hacen públicos.

## Hecho cuando
`./verificar` pasa y un revisor independiente confirma R1 a R10.
