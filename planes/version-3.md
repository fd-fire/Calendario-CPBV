# Plan de la versión 3

Spec: `specs/version-3.md`. Tipo de tarea: 3.

| Paso | Qué | Cómo se comprueba |
|---|---|---|
| 1 | Reglas a dos años en el motor y en el auditor independiente | `comparar.py` con dos calendarios de 2028, uno estropeado a propósito |
| 2 | `planificar`: reparte los días negros de varios años a la vez y elige el puesto de vacaciones | Prueba de diez años seguidos sin repeticiones |
| 3 | `ajustarVacaciones` y `reparar`; seguir buscando si queda algún aviso; decir cuándo es inevitable | Generado de 2027 con los datos del firmado: cero avisos |
| 4 | Pantallas: varios años, qué queda y por qué, arreglar, contadores explicados | `tests/app.prueba.py` |
| 5 | Móvil: «Lo mío», navegación abajo, instalable y sin conexión | `tests/app.prueba.py` a 390 px |
| 6 | Revisión de un agente que no lo ha escrito, contra la spec | Lista de fallos corregida |

## Revisión independiente
Hecha por otro modelo, sin haber visto cómo se construyó. Ningún fallo grave, tres medios y ocho grupos de leves. Los medios, corregidos: decía «no se puede evitar» en casos en que sí se podía, el asistente generaba con frases que no lo pedían, y no avisaba de las vacaciones movidas en un año nuevo.

## Lo que se ha aprendido
- Repartir los días negros año a año acaba en un callejón: el tercero o el cuarto obliga a repetir. Hay que mirar varios años por delante.
- Con las vacaciones fijas hay años sin solución. Por eso se deja elegir el puesto.
- El firmado de 2027 deja un aviso inevitable en 2028. Partiendo del corregido no queda ninguno.
- Esta vez el código se escribió antes que las pruebas. Las pruebas nuevas encontraron un aviso que se escapaba; con el orden correcto habría salido antes.
