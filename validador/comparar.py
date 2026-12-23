#!/usr/bin/env python3
"""Comprueba que el motor (JavaScript) y el auditor independiente (Python) llegan a lo mismo en los cinco calendarios de 2027 y en dos de 2028 que miran dos años atrás."""
import json, os, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = os.path.join(R, 'datos'); PREV = os.path.join(D, 'cpbv-2026.json')
JS = "const M=require('./src/motor.js'),fs=require('fs'),l=f=>JSON.parse(fs.readFileSync(f)),c=l(process.argv[1]),a=M.auditar(c,process.argv.slice(2).map(l),c.reglas||{});console.log(JSON.stringify({r:Object.fromEntries(a.reglas.map(x=>[x.id,x.casos.length])),c:Object.fromEntries(M.TURNOS.map(t=>{const k=a.contadores.turnos[t];return[t,[k.titulares,k.sabados,k.domingos,k.rojos,k.vacDias]]}))}))"
IGUAL = ['cobertura', 'jornada', 'descanso12', 'maximo-mes', 'descanso-semanal', 'vac-sin-guardias', 'vac-periodos', 'negro-repetido', 'navidad-doble', 'vispera-vacaciones', 'ref-separacion', 'ritmo', 'crema', 'pareja', 'fallas-refuerzo', 'ref-negros', 'fallas-fuera', 'fallas-salida', 'bloque-descanso', 'bloque-orden', 'festivo-repetido', 'findes-seguidos', 'ref-temporada', 'ref-vacaciones', 'turno-corto']  # mismo número de casos
SI_NO = ['negros-acumulado', 'vac-iguales', 'rojos-acumulado', 'ref-descanso32']  # cada auditor cuenta los casos a su manera: se compara si hay o no (ref-descanso32: el motor da un caso del año; el auditor, uno por refuerzo)
mal = 0
MU = os.path.join(R, 'tests', 'muestras'); FIR = os.path.join(D, 'cpbv-2027-aprobado.json')
CASOS = [(f, os.path.join(D, f'cpbv-2027-{f}.json'), [PREV]) for f in ('aprobado', 'propuesta-b13', 'propuesta-a1', 'recomendado', 'minimos')] + [('tipo2026-2027', os.path.join(R, 'tests', 'muestras', 'tipo2026-2027.json'), [PREV]), ('a1-fallas-otro', os.path.join(R, 'tests', 'muestras', 'a1-fallas-otro.json'), [PREV])] + [(f, os.path.join(MU, f + '.json'), [FIR, PREV]) for f in ('generado-2028', 'estropeado-2028')]
for f, p, ANT in CASOS:
    # El estropeado solo sirve para la regla de dos años: al pisar días a mano deja a turnos con dos guardias seguidas, y ahí cada auditor cuenta a su manera (por turno o por persona).
    roto = f.startswith('estropeado'); igual = ['negro-repetido', 'navidad-doble', 'crema'] if roto else IGUAL
    j = json.loads(subprocess.run(['node', '-e', JS, p, *ANT], cwd=R, capture_output=True, text=True, check=True).stdout)
    y = json.loads(subprocess.run([sys.executable, os.path.join(R, 'validador', 'auditar.py'), p, *sum([[o, q] for o, q in zip(('--previo', '--previo2'), ANT)], []), '--json'], capture_output=True, text=True).stdout)
    v = {k: x['casos'] for k, x in y['reglas'].items()}
    d = [f'{k}: motor {j["r"].get(k, 0)}, auditor {v[k]}' for k in igual if j['r'].get(k, 0) != v[k]] + [f'{k}: motor {j["r"][k]}, auditor {v[k]}' for k in ([] if roto else SI_NO) if bool(j['r'][k]) != bool(v[k])]
    if f != 'propuesta-a1' and not roto and j['r']['fallas'] != v['fallas']: d.append(f'fallas: motor {j["r"]["fallas"]}, auditor {v["fallas"]}')  # A-1 no indicaba turnos de Fallas
    for t, k in j['c'].items():
        q = y['contadores'][t]; z = [q['titulares'], q['sabados'], q['domingos'], q['rojos'], q['vacaciones_dias']]
        if z != k: d.append(f'contadores {t}: motor {k}, auditor {z}')
    if roto and not (v['negro-repetido'] and v['crema']): d.append('la muestra estropeada debería incumplir la regla de dos años')
    print(('✔ ' if not d else '✘ ') + f, '; '.join(d)); mal += len(d)
sys.exit(1 if mal else 0)
