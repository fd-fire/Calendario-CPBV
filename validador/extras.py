#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Indicadores que reglas.md no contempla (rachas, fines de semana, puentes, verano...).
Uso: python3 validador/extras.py datos/A.json datos/B.json ... --previo datos/cpbv-2026.json
"""
import json, sys, os
from collections import Counter, defaultdict
from datetime import date, timedelta
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from auditar import Cal, TURNOS, personas

D = timedelta(days=1)

def fila(nombre, vals, extra=""):
    print(f"  {nombre:46s} " + " ".join(f"{str(v):>6s}" for v in vals) + ("   " + extra if extra else ""))

def analiza(cal, prev, base=None):
    P = personas()
    print(f"\n=================== {cal.raw['id']} ===================")
    print(f"  {'':46s} " + " ".join(f"{t:>6s}" for t in TURNOS))
    tit = {t: cal.dias_titular(t) for t in TURNOS}
    ptit = {t: prev.dias_titular(t) for t in TURNOS}
    G = {p: [d for d, _ in cal.guardias(p)] for p in P}
    Gp = {p: [d for d, _ in prev.guardias(p)] for p in P}
    refs = {p: cal.dias_refuerzo(p) for p in P}

    if base:
        dif = sum(1 for a, b in zip(cal.titular, base.titular) if a != b)
        difr = sum(1 for a, b in zip(cal.refuerzo, base.refuerzo) if a != b)
        fila("guardias titulares que cambian vs aprobado", [sum(1 for i,(a,b) in enumerate(zip(cal.titular, base.titular)) if a!=b and (a==t or b==t)) for t in TURNOS], f"días con titular distinto: {dif}; días con refuerzo distinto: {difr}")
        pc = sum(1 for p in P if set(cal.dias_refuerzo(p)) != set(base.dias_refuerzo(p)))
        print(f"  personas a las que les cambia algún refuerzo: {pc} de 90")

    # ritmo titular
    for g in (3, 4, 5, 6, 7, 8):
        fila(f"saltos entre titulares de {g} días" + ("+" if g == 8 else ""), [sum(1 for a, b in zip((ptit[t][-1:] + tit[t]), (ptit[t][-1:] + tit[t])[1:]) if ((b - a).days == g if g < 8 else (b - a).days >= 8 and not any(x <= b and y >= a for x, y in cal.vac[t]))) for t in TURNOS])
    fila("mayor racha sin guardia fuera de vacaciones (d)", [max((b - a).days - 1 for a, b in zip(tit[t], tit[t][1:]) if not any(x > a and y < b for x, y in cal.vac[t])) for t in TURNOS])

    # descansos de 24 h por persona (guardias d y d+2)
    def d24(p):
        g = Gp[p][-1:] + G[p]
        return [(a, b) for a, b in zip(g, g[1:]) if (b - a).days == 2]
    fila("descansos de solo 24 h (suma 15 personas)", [sum(len(d24(t.lower() + s[1:])) for s in [p for p in P if p[0] == t.lower()]) for t in TURNOS])
    fila("  personas con algún descanso de 24 h", [sum(1 for p in P if p[0] == t.lower() and d24(p)) for t in TURNOS])
    fila("  máx. descansos de 24 h en una persona", [max(len(d24(p)) for p in P if p[0] == t.lower()) for t in TURNOS])
    def tres5(p):
        g = Gp[p][-2:] + G[p]
        return sum(1 for a, b, c in zip(g, g[1:], g[2:]) if (c - a).days <= 4)
    def tres6(p):
        g = Gp[p][-2:] + G[p]
        return sum(1 for a, b, c in zip(g, g[1:], g[2:]) if (c - a).days <= 5)
    def cuatro8(p):
        g = Gp[p][-3:] + G[p]
        return sum(1 for a, b, c, d in zip(g, g[1:], g[2:], g[3:]) if (d - a).days <= 7)
    fila("3 guardias en 5 días (casos, suma personas)", [sum(tres5(p) for p in P if p[0] == t.lower()) for t in TURNOS])
    fila("3 guardias en 6 días (casos, suma personas)", [sum(tres6(p) for p in P if p[0] == t.lower()) for t in TURNOS])
    fila("4 guardias en 8 días (casos, suma personas)", [sum(cuatro8(p) for p in P if p[0] == t.lower()) for t in TURNOS])
    # carga mensual
    fila("máx. guardias de una persona en un mes", [max(max(Counter(d.month for d in G[p]).values()) for p in P if p[0] == t.lower()) for t in TURNOS])
    fila("personas con algún mes de 8 o 9 guardias", [sum(1 for p in P if p[0] == t.lower() and max(Counter(d.month for d in G[p]).values()) >= 8) for t in TURNOS])
    # 7 días: máximo guardias en ventana 7 / 14 días
    def maxvent(p, n):
        g = Gp[p][-6:] + G[p]
        return max(sum(1 for x in g if a <= x < a + n * D) for a in g)
    fila("máx. guardias de una persona en 7 días", [max(maxvent(p, 7) for p in P if p[0] == t.lower()) for t in TURNOS])
    fila("máx. guardias de una persona en 14 días", [max(maxvent(p, 14) for p in P if p[0] == t.lower()) for t in TURNOS])

    # fines de semana (titulares)
    sabs = [cal.d0 + i * D for i in range(cal.ndias) if (cal.d0 + i * D).weekday() == 5]
    def finde(t):
        s = set(tit[t])
        toc = [(x in s) or (x + D in s) for x in sabs]            # guardia sábado o domingo
        amp = [(x - D in s) or (x in s) or (x + D in s) for x in sabs]  # viernes, sábado o domingo
        def rachas(v):
            r = []; n = 0
            for b in v:
                if b: n += 1
                else:
                    if n: r.append(n)
                    n = 0
            if n: r.append(n)
            return r
        r = rachas(toc)
        return sum(toc), sum(1 for x in r if x >= 2), sum(x - 1 for x in r if x >= 2), max(r), len(sabs) - sum(amp), sum(1 for x in sabs if x in s and (x + D) in s)
    F = {t: finde(t) for t in TURNOS}
    fila("fines de semana con guardia sáb o dom", [F[t][0] for t in TURNOS], f"de {len(sabs)}")
    fila("  rachas de 2+ fines de semana seguidos", [F[t][1] for t in TURNOS])
    fila("  veces que repite finde respecto al anterior", [F[t][2] for t in TURNOS])
    fila("  racha más larga de findes seguidos", [F[t][3] for t in TURNOS])
    fila("  findes limpios (ni vie, ni sáb, ni dom)", [F[t][4] for t in TURNOS])
    fila("viernes de guardia (sale sábado 8:00)", [sum(1 for d in tit[t] if d.weekday() == 4) for t in TURNOS])
    fila("lunes..dom", ["" for t in TURNOS])
    for wd, n in enumerate(["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]):
        fila(f"   titulares en {n}", [sum(1 for d in tit[t] if d.weekday() == wd) for t in TURNOS])
    fila("rojos solo 2027 (titulares)", [sum(1 for d in tit[t] if cal.es_rojo(d)) for t in TURNOS])
    fila("festivos entre semana 2027 (titulares)", [sum(1 for d in tit[t] if d.weekday() < 5 and (d in cal.festivos or d in cal.negros or d in cal.senalados)) for t in TURNOS])
    # rojos por persona incl. refuerzos
    rp = {p: sum(1 for d in G[p] if cal.es_rojo(d)) + sum(1 for d in Gp[p] if prev.es_rojo(d)) for p in P}
    fila("rojos acum. por persona con refuerzos: mín", [min(rp[p] for p in P if p[0] == t.lower()) for t in TURNOS])
    fila("rojos acum. por persona con refuerzos: máx", [max(rp[p] for p in P if p[0] == t.lower()) for t in TURNOS], f"global {min(rp.values())}-{max(rp.values())}")
    rp27 = {p: sum(1 for d in G[p] if cal.es_rojo(d)) for p in P}
    fila("rojos 2027 por persona con refuerzos: mín-máx", [f"{min(rp27[p] for p in P if p[0] == t.lower())}-{max(rp27[p] for p in P if p[0] == t.lower())}" for t in TURNOS])

    # puentes
    y = cal.anyo
    puentes = {
        "Reyes (1-6 ene)": (date(y, 1, 1), date(y, 1, 6)),
        "Fallas (15-20 mar)": (date(y, 3, 15), date(y, 3, 20)),
        "S. Santa-Pascua (25 mar-5 abr)": (date(y, 3, 25), date(y, 4, 5)),
        "1 mayo (30 abr-2 may)": (date(y, 4, 30), date(y, 5, 2)),
        "San Juan (23-24 jun)": (date(y, 6, 23), date(y, 6, 24)),
        "15 ago (13-15 ago)": (date(y, 8, 13), date(y, 8, 15)),
        "9-12 oct (8-12 oct)": (date(y, 10, 8), date(y, 10, 12)),
        "Todos Santos (29 oct-1 nov)": (date(y, 10, 29), date(y, 11, 1)),
        "Constitución (3-8 dic)": (date(y, 12, 3), date(y, 12, 8)),
        "Navidad (24 dic-31 dic)": (date(y, 12, 24), date(y, 12, 31)),
    }
    tot = Counter()
    for n, (a, b) in puentes.items():
        v = [sum(1 for d in tit[t] if a <= d <= b) for t in TURNOS]
        for t, x in zip(TURNOS, v): tot[t] += x
        fila("puente " + n, v)
    fila("TOTAL guardias en puentes", [tot[t] for t in TURNOS])

    # verano
    fila("titulares jul+ago", [sum(1 for d in tit[t] if d.month in (7, 8)) for t in TURNOS])
    fila("titulares 15 jun-15 sep", [sum(1 for d in tit[t] if date(y, 6, 15) <= d <= date(y, 9, 15)) for t in TURNOS])
    fila("sáb+dom de guardia en jun-sep", [sum(1 for d in tit[t] if d.month in (6, 7, 8, 9) and d.weekday() >= 5) for t in TURNOS])
    fila("refuerzos del turno en jul+ago", [sum(1 for p in P if p[0] == t.lower() for d in refs[p] if d.month in (7, 8)) for t in TURNOS])
    fila("guardias totales persona jul+ago: mín-máx", [f"{min(sum(1 for d in G[p] if d.month in (7,8)) for p in P if p[0]==t.lower())}-{max(sum(1 for d in G[p] if d.month in (7,8)) for p in P if p[0]==t.lower())}" for t in TURNOS])

    # vacaciones: descanso real alrededor
    print("  vacaciones (turno: periodo [días] -> libres reales de titular, con días antes/después; * = sale de guardia la víspera; + = entra al día siguiente del fin)")
    tot_real = {}
    for t in TURNOS:
        s = []
        todo = sorted(ptit[t][-3:] + tit[t])
        real = 0
        for a, b in cal.vac[t]:
            antes = max([d for d in todo if d < a], default=None)
            desp = min([d for d in todo if d > b], default=None)
            ga = (a - antes).days - 1 if antes else None
            gd = (desp - b).days - 1 if desp else None
            libres = ((desp - antes).days - 1) if (antes and desp) else None
            real += libres or 0
            s.append(f"{a.strftime('%d/%m')}-{b.strftime('%d/%m')}[{(b-a).days+1}]->{libres} (ant {ga}, desp {gd})")
        tot_real[t] = real
        print(f"     {t}: " + "; ".join(s))
    fila("suma de días libres reales en torno a vacaciones", [tot_real[t] for t in TURNOS])
    # refuerzos pegados a vacaciones (persona)
    def pegado(p, k):
        t = p[0].upper(); n = 0
        for a, b in cal.vac[t]:
            for d in refs[p]:
                if 0 < (a - d).days <= k or 0 < (d - b).days <= k: n += 1
        return n
    fila("refuerzos a 2 días o menos de unas vacaciones", [sum(pegado(p, 2) for p in P if p[0] == t.lower()) for t in TURNOS])
    fila("guardia (tit) al día siguiente del fin de vac.", [sum(1 for a, b in cal.vac[t] if b + D in set(tit[t])) for t in TURNOS])
    fila("días de vacaciones que son rojos", [sum(1 for a, b in cal.vac[t] for i in range((b - a).days + 1) if cal.es_rojo(a + i * D)) for t in TURNOS])
    fila("guardias 'ahorradas' en vacaciones (ritmo de 6)", [round(sum((b - a).days + 1 for a, b in cal.vac[t]) / 6, 1) for t in TURNOS])

    # refuerzos
    fila("refuerzos del turno en sáb/dom", [sum(1 for p in P if p[0] == t.lower() for d in refs[p] if d.weekday() >= 5) for t in TURNOS])
    fila("separación mínima entre refuerzos (persona, d)", [min([ (b-a).days for p in P if p[0]==t.lower() for a,b in zip(refs[p], refs[p][1:])] or [0]) for t in TURNOS])
    fila("refuerzo con solo 24 h a una titular (antes o desp)", [sum(1 for p in P if p[0] == t.lower() for d in refs[p] if (d - 2 * D) in set(tit[t]) or (d + 2 * D) in set(tit[t])) for t in TURNOS])
    fila("refuerzo entre dos titulares a 24 h (T-R-T en 5 d)", [sum(1 for p in P if p[0] == t.lower() for d in refs[p] if (d - 2 * D) in set(tit[t]) and (d + 2 * D) in set(tit[t])) for t in TURNOS])
    sr = [cal.dia(i) for i in range(cal.ndias) if cal.refuerzo[i] is None]
    print("  días SIN refuerzo por mes:", dict(sorted(Counter(d.month for d in sr).items())), "| en rojo:", sum(1 for d in sr if cal.es_rojo(d)), "| jun-sep:", sum(1 for d in sr if 6 <= d.month <= 9))
    print("  días sin refuerzo con un turno de vacaciones:", sum(1 for d in sr if any(cal.en_vacaciones(t, d) for t in TURNOS)))
    print("  negros 2027:", {d.strftime('%d/%m'): cal.tit(d) + (('+' + cal.ref(d)) if cal.ref(d) else '') for d in sorted(cal.negros)}, "| 20/03:", cal.tit(date(y,3,20)))
    f = cal.fallas
    fd = date.fromisoformat(f["f"])
    print(f"  Fallas: turnos {f.get('turnos')}; titular 18/03={cal.tit(fd-D)}, 19/03={cal.tit(fd)}, 20/03={cal.tit(fd+D)}, 21/03={cal.tit(fd+2*D)}; refuerzo 18={cal.ref(fd-D)}, 19={cal.ref(fd)}, 20={cal.ref(fd+D)}; de vacaciones el 19: {[t for t in TURNOS if cal.en_vacaciones(t, fd)]}")
    print("  últimos 8 días de diciembre:", cal.titular[-8:], "| refuerzos:", cal.refuerzo[-8:])
    # rachas del orden
    print("  vacaciones:", "; ".join(f"{t}:" + ",".join(f"{a.strftime('%d/%m')}-{b.strftime('%d/%m')}" for a, b in cal.vac[t]) for t in TURNOS))

if __name__ == "__main__":
    args = sys.argv[1:]
    prev = None
    if "--previo" in args:
        i = args.index("--previo"); prev = Cal(json.load(open(args[i + 1], encoding="utf-8"))); del args[i:i + 2]
    cals = [Cal(json.load(open(a, encoding="utf-8"))) for a in args]
    for c in cals:
        analiza(c, prev, cals[0] if c is not cals[0] else None)
