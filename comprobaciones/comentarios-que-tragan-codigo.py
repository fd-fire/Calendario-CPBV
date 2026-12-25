#!/usr/bin/env python3
"""Busca un comentario // a mitad de línea que se trague código detrás (ya pasó tres veces: el código de una línea larga queda dentro del comentario).
Avisa si el texto del comentario parece código: palabras como if, for, const, return tras ; o llaves, o un => ."""
import re, sys, glob, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CODIGO = re.compile(r'[;{}]\s*(if|for|const|let|return|else|while)\b|\)\s*=>\s*\{|\}\s*\)\s*;')
mal = []
for f in sorted(glob.glob(os.path.join(R, 'src', '*.js'))):
    if f.endswith('modelo-lectura.js'): continue
    for n, l in enumerate(open(f, encoding='utf-8'), 1):
        cad = None; i = 0
        while i < len(l) - 1:
            ch = l[i]
            if cad:
                if ch == '\\': i += 2; continue
                if ch == cad: cad = None
            elif ch in '\'"`': cad = ch
            elif l[i:i+2] == '//' and (i == 0 or l[i-1] not in ':\\'):
                if CODIGO.search(l[i+2:]): mal.append(f'{os.path.relpath(f, R)}:{n}: {l[i:i+90].strip()}')
                break
            i += 1
for m in mal: print('✘', m)
sys.exit(1 if mal else 0)
