#!/usr/bin/env python3
"""Comprueba que el motor (JavaScript) y el auditor independiente (Python) llegan a lo mismo en los cinco calendarios de 2027."""
import json, os, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = os.path.join(R, 'datos'); PREV = os.path.join(D, 'cpbv-2026.json')
JS = "const M=require('./src/motor.js'),fs=require('fs'),l=f=>JSON.parse(fs.readFileSync(f)),a=M.auditar(l(process.argv[1]),[l(process.argv[2])]);console.log(JSON.stringify({r:Object.fromEntries(a.reglas.map(x=>[x.id,x.casos.length])),c:Object.fromEntries(M.TURNOS.map(t=>{const k=a.contadores.turnos[t];return[t,[k.titulares,k.sabados,k.domingos,k.rojos,k.vacDias]]}))}))"
IGUAL = ['cobertura', 'jornada', 'descanso12', 'maximo-mes', 'descanso-semanal', 'vac-sin-guardias', 'vac-periodos', 'negro-repetido', 'navidad-doble', 'vispera-vacaciones', 'ref-separacion', 'ritmo', 'crema']  # mismo número de casos
SI_NO = ['negros-acumulado', 'vac-iguales', 'rojos-acumulado']  # cada auditor cuenta los casos a su manera: se compara si hay o no
mal = 0
for f in ('aprobado', 'propuesta-b13', 'propuesta-a1', 'recomendado', 'minimos'):
    p = os.path.join(D, f'cpbv-2027-{f}.json')
    j = json.loads(subprocess.run(['node', '-e', JS, p, PREV], cwd=R, capture_output=True, text=True, check=True).stdout)
    y = json.loads(subprocess.run([sys.executable, os.path.join(R, 'validador', 'auditar.py'), p, '--previo', PREV, '--json'], capture_output=True, text=True).stdout)
    v = {k: x['casos'] for k, x in y['reglas'].items()}
    d = [f'{k}: motor {j["r"][k]}, auditor {v[k]}' for k in IGUAL if j['r'][k] != v[k]] + [f'{k}: motor {j["r"][k]}, auditor {v[k]}' for k in SI_NO if bool(j['r'][k]) != bool(v[k])]
    if f != 'propuesta-a1' and j['r']['fallas'] != v['fallas']: d.append(f'fallas: motor {j["r"]["fallas"]}, auditor {v["fallas"]}')  # A-1 no indicaba turnos de Fallas
    for t, k in j['c'].items():
        q = y['contadores'][t]; z = [q['titulares'], q['sabados'], q['domingos'], q['rojos'], q['vacaciones_dias']]
        if z != k: d.append(f'contadores {t}: motor {k}, auditor {z}')
    print(('✔ ' if not d else '✘ ') + f, '; '.join(d)); mal += len(d)
sys.exit(1 if mal else 0)
