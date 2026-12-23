#!/usr/bin/env python3
"""Cada regla del motor tiene que estar también en el auditor, en la ayuda y en una prueba.

AGENTS.md: «Una regla nueva entra en documentos/reglas.md, en el motor, en el auditor, en src/ayuda.js
y en una prueba». Esta comprobación vigila los tres sitios que se pueden comprobar por el código de la
regla (el que pasa el motor a add('código', …)). documentos/reglas.md describe las reglas sin código:
ese sitio se sigue revisando a mano.

Las ausencias que ya existían el 23/12/2026 están en reglas-excepciones.txt, pendientes de decidir.
Si se arregla una, hay que quitarla de la lista; si falta algo nuevo, la comprobación falla.
"""
import re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
codigos = re.findall(r"\badd\('([a-z0-9-]+)',\s*'(?:norma|equidad)'", (RAIZ / "src/motor.js").read_text(encoding="utf-8"))
if not codigos:
    sys.exit("No se encontraron reglas en src/motor.js (¿ha cambiado la forma de declararlas con add('código', …)?)")

def texto(rutas):
    return "\n".join(p.read_text(encoding="utf-8", errors="replace") for p in rutas if p.is_file())

SITIOS = {
    "auditor": texto(sorted((RAIZ / "validador").glob("*.py"))),
    "ayuda": texto([RAIZ / "src/ayuda.js"]),
    "prueba": texto(sorted(RAIZ.glob("tests/*.js")) + sorted(RAIZ.glob("tests/*.py"))),
}
excepciones = set()
for linea in (RAIZ / "comprobaciones/reglas-excepciones.txt").read_text(encoding="utf-8").splitlines():
    linea = linea.split("#")[0].split()
    if len(linea) >= 2:
        excepciones.add((linea[0], linea[1]))

faltan = [(c, s) for c in dict.fromkeys(codigos) for s, t in SITIOS.items()
          if not re.search(r"(?<![a-z0-9-])" + re.escape(c) + r"(?![a-z0-9-])", t) and (c, s) not in excepciones]
sobran = [(c, s) for c, s in sorted(excepciones)
          if c in codigos and re.search(r"(?<![a-z0-9-])" + re.escape(c) + r"(?![a-z0-9-])", SITIOS.get(s, ""))]
for c, s in faltan:
    print(f"La regla «{c}» no está en {s}: {'validador/' if s == 'auditor' else 'src/ayuda.js' if s == 'ayuda' else 'tests/'}")
for c, s in sobran:
    print(f"La regla «{c}» ya está en {s}: quítala de comprobaciones/reglas-excepciones.txt")
print(f"{len(set(codigos))} reglas revisadas en auditor, ayuda y pruebas ({len(excepciones)} ausencias conocidas pendientes).")
sys.exit(1 if faltan or sobran else 0)
