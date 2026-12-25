#!/usr/bin/env python3
"""Comprueba que el motor (JavaScript) y el auditor independiente (Python) llegan a lo mismo en los cinco calendarios de 2027 y en dos de 2028 que miran dos años atrás."""
import json, os, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = os.path.join(R, 'datos'); PREV = os.path.join(D, 'cpbv-2026.json')
JS = "const M=require('./src/motor.js'),fs=require('fs'),l=f=>JSON.parse(fs.readFileSync(f)),c=l(process.argv[1]),a=M.auditar(c,process.argv.slice(2).map(l),c.reglas||{});console.log(JSON.stringify({r:Object.fromEntries(a.reglas.map(x=>[x.id,x.casos.length])),c:Object.fromEntries(M.TURNOS.map(t=>{const k=a.contadores.turnos[t];return[t,[k.titulares,k.sabados,k.domingos,k.rojos,k.vacDias]]}))}))"
IGUAL = ['cobertura', 'jornada', 'descanso12', 'maximo-mes', 'descanso-semanal', 'vac-sin-guardias', 'vac-periodos', 'negro-repetido', 'navidad-doble', 'vispera-vacaciones', 'ref-separacion', 'ritmo', 'crema', 'pareja', 'fallas-refuerzo', 'ref-negros', 'fallas-fuera', 'fallas-salida', 'bloque-descanso', 'bloque-orden', 'festivo-repetido', 'findes-seguidos', 'ref-temporada', 'ref-vacaciones', 'turno-corto']  # mismo número de casos
SI_NO = ['negros-acumulado', 'vac-iguales', 'rojos-acumulado', 'ref-descanso32']  # cada auditor cuenta los casos a su manera: se compara si hay o no (ref-descanso32: el motor da un caso del año; el auditor, uno por refuerzo)
mal = 0
MU = os.path.join(R, 'tests', 'muestras'); FIR = os.path.join(D, 'cpbv-2027-decreto-1770.json')
CASOS = [(f, os.path.join(D, f'cpbv-2027-{f}.json'), [PREV]) for f in ('aprobado', 'decreto-1770', 'propuesta-b13', 'propuesta-a1', 'recomendado', 'minimos')] + [('tipo2026-2027', os.path.join(R, 'tests', 'muestras', 'tipo2026-2027.json'), [PREV]), ('a1-fallas-otro', os.path.join(R, 'tests', 'muestras', 'a1-fallas-otro.json'), [PREV])] + [(f, os.path.join(MU, f + '.json'), [FIR, PREV]) for f in ('generado-2028', 'estropeado-2028')]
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
# Variantes estropeadas a propósito para las reglas añadidas el 23/12/2026: que coincidan también cuando SÍ hay casos.
import copy, datetime, tempfile
L = lambda f: json.load(open(f, encoding='utf-8'))
REC, C26, APR, G28 = L(os.path.join(D, 'cpbv-2027-recomendado.json')), L(PREV), L(FIR), L(os.path.join(MU, 'generado-2028.json'))
ix = lambda f: (datetime.date.fromisoformat(f) - datetime.date(int(f[:4]), 1, 1)).days
def pon(c, f, t): i = ix(f); c['titular'] = c['titular'][:i] + t + c['titular'][i + 1:]
def v_temporada(c, a): c['refuerzo'][ix('2027-07-20')] = None
def v_vacaciones(c, a):
    v = next(v for v in c['vacaciones'] if v['turno'] != c['titular'][ix(v['fin']) + 1])
    d = (datetime.date.fromisoformat(v['fin']) + datetime.timedelta(days=1)).isoformat(); c['refuerzo'][ix(d)] = v['turno'].lower() + '11'
def v_festivo(c, a): pon(c, '2027-08-15', C26['titular'][ix('2026-08-15')])
def v_senalado(c, a): pon(c, '2027-03-20', C26['titular'][ix('2026-03-20')])  # el 20 de marzo cuenta como festivo delicado
def v_findes(c, a): [pon(c, f, 'B') for f in ('2027-10-16', '2027-10-23', '2027-10-30')]
def v_corto(c, a):
    n = lambda k, x: k['titular'].count(x); corto, corto26 = [min('ABCDEF', key=lambda x: n(k, x)) for k in (c, a[0])]
    i = a[0]['titular'].index(corto); a[0]['titular'] = a[0]['titular'][:i] + corto26 + a[0]['titular'][i + 1:]
def v_refuerzo_navidad(c, a):  # con refuerzos permitidos en días negros: d11 refuerza Navidad y su turno (D) hace Nochevieja
    c['reglas'] = {**(c.get('reglas') or {}), 'refNegros': 1}; c['refuerzo'][ix('2027-12-25')] = 'd11'
def v_cambio_anyo(c, a): a[0]['refuerzo'][ix('2027-12-30')] = 'e11'  # E empieza vacaciones el 01/01/2028
VARIANTES = [('rec-sin-refuerzo-en-julio', REC, [C26], v_temporada, ['ref-temporada']),
             ('rec-refuerzo-pegado-a-vacaciones', REC, [C26], v_vacaciones, ['ref-vacaciones']),
             ('rec-asuncion-repetida', REC, [C26], v_festivo, ['festivo-repetido']),
             ('rec-20-de-marzo-repetido', REC, [C26], v_senalado, ['festivo-repetido']),
             ('rec-tres-findes-de-B', REC, [C26], v_findes, ['findes-seguidos']),
             ('rec-mismo-turno-corto', REC, [C26], v_corto, ['turno-corto']),
             ('2028-refuerzo-30-12-antes-de-vacaciones', G28, [APR, C26], v_cambio_anyo, ['ref-vacaciones']),
             ('rec-refuerzo-en-navidad', REC, [C26], v_refuerzo_navidad, ['navidad-doble'])]
tmp = tempfile.mkdtemp()
for f, base, ants, rompe, ids in VARIANTES:
    c, a = copy.deepcopy(base), copy.deepcopy(ants); rompe(c, a)
    rutas = []
    for k, x in enumerate([c] + a):
        q = os.path.join(tmp, f'{f}-{k}.json'); json.dump(x, open(q, 'w', encoding='utf-8')); rutas.append(q)
    j = json.loads(subprocess.run(['node', '-e', JS, *rutas], cwd=R, capture_output=True, text=True, check=True).stdout)
    y = json.loads(subprocess.run([sys.executable, os.path.join(R, 'validador', 'auditar.py'), rutas[0], *sum([[o, q] for o, q in zip(('--previo', '--previo2'), rutas[1:])], []), '--json'], capture_output=True, text=True).stdout)
    d = [f'{k}: motor {j["r"].get(k, 0)}, auditor {y["reglas"][k]["casos"]}' for k in ids if j['r'].get(k, 0) != y['reglas'][k]['casos']]
    d += [f'{k}: no lo detecta ninguno (la variante no estropea lo que dice)' for k in ids if not d and not y['reglas'][k]['casos']]
    print(('✔ ' if not d else '✘ ') + f, '; '.join(d)); mal += len(d)
# Regla de parejas configurable (reglas.parejasAnyos): A hizo Nochebuena de 2026 y en esta variante hace Navidad de 2028.
# La muestra ya trae un caso con 2027. Con 2 años se suma el de 2026 (2 casos); con 1 año queda el de 2027; desactivada, ninguno.
for n, espera in ((2, 2), (1, 1), (0, 0)):
    c, a = copy.deepcopy(G28), [copy.deepcopy(APR), copy.deepcopy(C26)]; pon(c, '2028-12-25', 'A'); c['reglas'] = {**(c.get('reglas') or {}), 'parejasAnyos': n}
    rutas = []
    for k, x in enumerate([c] + a):
        q = os.path.join(tmp, f'parejas{n}-{k}.json'); json.dump(x, open(q, 'w', encoding='utf-8')); rutas.append(q)
    j = json.loads(subprocess.run(['node', '-e', JS, *rutas], cwd=R, capture_output=True, text=True, check=True).stdout)
    y = json.loads(subprocess.run([sys.executable, os.path.join(R, 'validador', 'auditar.py'), rutas[0], '--previo', rutas[1], '--previo2', rutas[2], '--json'], capture_output=True, text=True).stdout)
    m, v = j['r'].get('pareja', 0), y['reglas']['pareja']['casos']; bien = m == v == espera
    print(('✔ ' if bien else '✘ ') + f'parejas a {n} años', '' if bien else f'motor {m}, auditor {v}, se esperaba {espera}'); mal += 0 if bien else 1
sys.exit(1 if mal else 0)
