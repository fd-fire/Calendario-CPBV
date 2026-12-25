# Spec · Navidad como norma y series de varios años más limpias

- **Estado:** implementada
- **Creada:** 2026-12-25

## Problema
Al generar varios años seguidos casi siempre quedan 3 o 4 puntos de reparto a revisar, que «Arreglar» no quita, y la aplicación dice que «una búsqueda más larga suele resolverlo» aunque no sea verdad. Además, el usuario confirma que ningún turno puede hacer nunca dos días negros en la misma Navidad, y hoy eso es solo un aviso.

## Para quién
Quien genera calendarios de varios años en «Generador de calendarios» y quien revisa los firmados.

## Requisitos
- R1. «Ningún turno hace dos días negros en la misma Navidad» es norma en el motor y en el auditor independiente. Navidad: 24, 25 y 31 de diciembre de un año y 1 y 6 de enero del siguiente (periodo del 23/12 al 8/1).
- R2. El reparto planificado de días negros no la rompe nunca, tampoco entre diciembre de un año y enero del siguiente.
- R3. Al generar un año, el turno que el plan pone el 1 de enero del año siguiente llega a esa fecha con 72 h libres, para que el plan del año siguiente siga siendo posible.
- R4. La búsqueda no se alarga por avisos de días negros: los decide el plan y buscar más no los cambia.
- R5. Si queda un aviso de días negros, el mensaje dice la verdad: no se puede evitar; solo se podría quitar saltándose la regla de parejas; o viene del plan de varios años y buscar más no lo cambia.
- R6. Documentos, README y pruebas reflejan las cifras nuevas (firmado 2027: 4 normas incumplidas; decreto 1770: 3).
- R7. La regla de parejas se elige en «Reglas»: 2 años (de serie), 1 o desactivada, con explicación y ejemplo. La respetan la revisión, el plan, el generador, `negrosForzados` y el auditor independiente; un calendario generado guarda la suya.
- R8. Si para no romper la Navidad hace falta una guardia la víspera de unas vacaciones, repetir un día negro del año anterior o volver a los 2 o 3 días, se hace (son avisos); la Navidad doble solo queda si no hay ninguna otra forma sin romper otra norma, y entonces la aplicación lo explica sin prometer otra búsqueda.
- R9. La Navidad doble cuenta también a la persona que refuerza un día negro de Navidad si su turno hace otro (solo posible con refuerzos en días negros permitidos).

## Casos límite
- Si con unas vacaciones fijas no hay reparto posible sin romper la Navidad, el plan no se usa y decide el generador; si aun así la rompe, sale como fallo (no se oculta).
- Calendarios importados (no generados): el aviso de días negros conserva el consejo de siempre.

## Fuera de alcance
- Decidir qué valor de la regla de parejas se usa de serie: sigue en 2 años hasta que lo decida el usuario con su enlace sindical.
- Cambiar el peso de las parejas frente a los avisos de días negros en el plan.
- Añadir el 5 de enero como día negro: el usuario dice que no hace falta.

## Decisiones tomadas
- La Navidad pasa a norma por indicación del usuario (25/12/2026), no a «aviso fuerte».
- Se mide en series de cinco años antes y después, desde el firmado y desde el corregido.

## Preguntas abiertas
Ninguna.

## Hecho cuando
`./verificar` pasa, las pruebas del motor comprueban R1–R3 en diez años seguidos y un revisor independiente no encuentra fallos.
