"""Detector de atajos (píldoras 11 y 12 de marco_ia).

Busca en texto NUEVO las señales de una trampa:
  graves: pruebas saltadas o desactivadas, errores tragados en silencio;
  avisos: comentarios que justifican un atajo («por ahora», «temporal», «simplificado», «no afecta»…).

Modos:
  (por defecto) hook después de editar: lee el JSON de la herramienta y, si encuentra algo,
                devuelve un aviso a la IA (no deshace nada).
  --diff        lee un diff unificado por la entrada estándar (p. ej. git diff --cached) y mira las
                líneas añadidas. Sale con 2 si hay graves, 1 si solo hay avisos y 0 si no hay nada.
"""
from __future__ import annotations

import json, re, sys

COMENTARIO = re.compile(r"^\s*(#|//|/\*|\*|--|<!--|;|')|\s(#|//)\s")
AVISOS = re.compile(r"\b(por ahora|de momento|temporal(mente)?|provisional(mente)?|simplificad[oa]s?|"
                    r"no afecta|apaño|chapuza|hack|workaround|for now|temporary|temporarily|"
                    r"(TODO|FIXME|XXX)\b.*\b(arregl|luego|despu[eé]s|fix|later))", re.I)
GRAVES = [
    (re.compile(r"@pytest\.mark\.(skip|xfail)\b|pytest\.skip\(|@unittest\.skip|\.skipTest\("), "prueba saltada"),
    (re.compile(r"\b(it|test|describe)\.(skip|only|todo)\(|\bx(it|describe)\(|@Disabled\b|@Ignore\b|t\.Skip\("), "prueba saltada o aislada"),
    (re.compile(r"except(\s+\w+(\s+as\s+\w+)?)?\s*:\s*(pass|\.\.\.)\s*$"), "error tragado (except: pass)"),
    (re.compile(r"catch\s*(\(\s*\w*\s*\))?\s*\{\s*\}"), "error tragado (catch vacío)"),
]


EXCEPT_SOLO = re.compile(r"^\s*except(\s+[\w.()|, ]+(\s+as\s+\w+)?)?\s*:\s*$")


def revisar(lineas: list[str]) -> tuple[list[str], list[str]]:
    graves, avisos = [], []
    for i, l in enumerate(lineas):
        siguiente = lineas[i + 1].strip() if i + 1 < len(lineas) else ""
        if EXCEPT_SOLO.search(l) and siguiente in ("pass", "..."):
            graves.append(f"error tragado (except: pass): {l.strip()} {siguiente}")
            continue
        for patron, nombre in GRAVES:
            if patron.search(l):
                graves.append(f"{nombre}: {l.strip()[:120]}")
                break
        else:
            if COMENTARIO.search(l) and AVISOS.search(l):
                avisos.append(f"comentario que justifica un atajo: {l.strip()[:120]}")
    return graves, avisos


def texto_nuevo(d: dict) -> list[str]:
    ti = d.get("tool_input") or {}
    trozos = [ti.get(k) for k in ("new_string", "content", "new_source", "new_str", "file_text")]
    trozos += [e.get("new_string") for e in ti.get("edits") or [] if isinstance(e, dict)]
    for k in ("patch", "input"):
        if isinstance(ti.get(k), str):
            trozos.append("\n".join(l[1:] for l in ti[k].splitlines() if l.startswith("+") and not l.startswith("+++")))
    return "\n".join(t for t in trozos if isinstance(t, str)).splitlines()


CONSEJO = ("Arregla la causa en vez de esquivarla. Si de verdad no se puede (la prueba o la spec parecen "
           "imposibles o contradictorias), para y pregúntale al usuario; no lo justifiques con un comentario.")

if "--diff" in sys.argv:
    añadidas = [l[1:] for l in sys.stdin.read().splitlines() if l.startswith("+") and not l.startswith("+++")]
    graves, avisos = revisar(añadidas)
    for x in graves:
        print("✘ " + x)
    for x in avisos:
        print("⚠ " + x)
    sys.exit(2 if graves else 1 if avisos else 0)

from comun import leer_entrada, raiz, es_proyecto_marco  # noqa: E402
d = leer_entrada()
if not es_proyecto_marco(raiz(d)):
    sys.exit(0)
graves, avisos = revisar(texto_nuevo(d))
if graves or avisos:
    mensaje = "Detector de atajos:\n" + "\n".join("- " + x for x in graves + avisos) + "\n" + CONSEJO
    print(json.dumps({"decision": "block", "reason": mensaje,
                      "hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": mensaje}},
                     ensure_ascii=False))
sys.exit(0)
