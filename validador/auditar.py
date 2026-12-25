#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Auditor independiente de calendarios de guardias (CPBV).

Uso:
    python3 validador/auditar.py datos/X.json --previo datos/cpbv-2026.json [--json]

Parte solo de documentos/reglas.md y de los datos. No usa el motor.
Trabaja persona a persona (turno + subíndice) con horas reales: cada guardia
empieza a las 8:00 del día y termina a las 8:00 del día siguiente.

Convenios (los que no fija reglas.md se han decidido aquí y se pueden discutir):
  - Una persona = un subíndice. Hace las guardias titulares de su turno y los
    refuerzos de su subíndice. Con --previo se enlaza con la misma persona del
    año anterior (última guardia, refuerzos, Navidad).
  - Una guardia «cae» en el día en que empieza (mes, día rojo, día negro).
  - rojos = sábados + domingos + festivos + negros + señalados.
  - descanso12: menos de 12 h entre el fin de una guardia y el inicio de la
    siguiente de la misma persona.
  - descanso-semanal: en cada ventana de 7 días (de 8:00 a 8:00) tiene que haber
    36 h libres seguidas (SEMANAL_H). Las ventanas que fallan y se solapan se agrupan en un
    solo caso (episodio) por persona.
  - maximo-mes: más de 9 guardias de una persona en un mes natural.
  - jornada: cada persona 64 guardias en cuadrante; cada turno 60 o 61 titulares.
  - vac-periodos: mismo número de periodos por turno y mínimo 7 días naturales.
  - fallas: turnos asignados (el horario no es norma: el acuerdo paga 9 h, se trabajen las que se trabajen); no puede ir el turno que hace guardia ese día
    ni el que entra al día siguiente, ni uno que esté de vacaciones.
  - fallas-refuerzo: sin refuerzos el 19 ni el 20 de marzo.
  - ref-negros: sin refuerzos en días negros, salvo reglas.refNegros.
  - fallas-salida: no va el turno que sale de guardia esa mañana (como el decreto de 2027).
  - fallas-fuera (tipo 2026): el turno que está fuera del bloque no va.
  - negro-repetido / navidad-doble: persona a persona (titular o refuerzo), mirando los dos años previos. Si
    afecta a las 15 personas del turno se cuenta un solo caso del turno.
    Navidad = 24, 25 y 31 de diciembre de un año y 1 y 6 de enero del siguiente.
  - negros-acumulado / rojos-acumulado: titulares por turno, año previo + este;
    avisa si máximo - mínimo > 1 (negros) o > 2 (rojos). Casos = turnos que
    superan el mínimo en más de la tolerancia.
  - vispera-vacaciones: guardia que empieza el día anterior al inicio de las
    vacaciones (se sale a las 8:00 del primer día de vacaciones).
  - vac-iguales: mismos días de vacaciones por turno.
  - ref-cuatrimestre: cada persona con 3 o más refuerzos debe tener al menos uno
    y como mucho dos en cada cuatrimestre (ene-abr, may-ago, sep-dic).
  - ref-separacion: menos de 60 días entre dos refuerzos de la misma persona
    (incluye el último del año previo).
  - ref-rojos: refuerzos en día rojo por persona; casos = personas fuera de
    {suelo(media), techo(media)}.
  - ritmo: menos de 72 h de descanso entre el fin de una guardia titular y el
    inicio de la siguiente del mismo turno (es decir, titulares a 3 días o menos).
  - crema: la cremà (19 de marzo) y el día siguiente (20). El turno que fue
    titular uno de esos dos días en los dos años previos no trabaja ninguno de los dos
    este año. Un caso por turno que repite de titular; además, un caso por
    persona de uno de esos turnos que tenga refuerzo el 19 o el 20 de este año.
    La víspera (18) no cuenta. Sin año previo no se puede comprobar.
  Añadidos el 23/12/2026 (auditoría de marco_ia), escritos desde reglas.md y la ayuda:
  - festivo-repetido: festivos que no son días negros. El turno titular de un festivo no lo es de un festivo
    con el mismo nombre en los dos años previos (los móviles, como Semana Santa, se comparan por nombre).
    Un caso por festivo de este año que repite turno. Cuentan también los días señalados (el 20 de marzo): no es
    festivo, pero es un día delicado y se trata como tal, igual que en el motor (decisión del usuario, 23/12/2026).
    Su repetición la vigila además crema.
  - turno-corto: si un calendario no es válido (turnos con distinto número de titulares que 60 y 61), el
    auditor toma como corto el que tiene uno menos que el máximo y el motor el que menos tiene; con
    calendarios válidos es lo mismo. La jornada ya falla en ese caso.
  - findes-seguidos: un turno «trabaja» un fin de semana si es titular el sábado o el domingo (los refuerzos
    son de personas, no de turnos). Con --previo, la racha empieza a contar en el año anterior: tres fines de
    semana seguidos cansan igual aunque cambie el año (caso de la propuesta A-1: F trabaja el 20/12, el 26/12 y
    el 03/01). Un caso por cada racha de tres o más cuyo último sábado cae en este año (si el 31/12 es sábado,
    ese fin de semana es de este año, como una guardia cae en el día en que empieza). Confirmado por el usuario el
    23/12/2026; la frase «dentro del año» de la ayuda queda pendiente (documentos/pendientes.md).
  - ref-temporada: un caso por cada día del 1 de mayo al 30 de septiembre sin refuerzo.
  - ref-vacaciones: un caso por refuerzo de una persona a dos días o menos antes del primer día o después del
    último de unas vacaciones de su turno (dentro de ellas ya es vac-sin-guardias). Con --previo cuentan también
    los refuerzos del 30 y 31/12 del año anterior antes de vacaciones que empiezan el 1 o 2/1 (pasa: F en 2027 y
    E en 2028 empiezan el 1/1). El caso contrario (vacaciones hasta el 31/12 y refuerzo el 1 o 2/1 del año
    siguiente) no lo mira ni el motor ni el auditor: está en documentos/pendientes.md.
  - ref-descanso32: para cada refuerzo, horas libres desde el fin de la guardia anterior de la misma persona
    (titular o refuerzo, incluida la última del año previo) y hasta el inicio de la siguiente. Lo bueno es SEMANAL_H h
    o más a cada lado (con guardias de 24 h, dos días libres). Solo se avisa si a más del 60 % de los
    refuerzos les falta a algún lado; entonces los casos son esos refuerzos.
  - turno-corto: el turno con una guardia titular menos que el resto no repite el del año previo. Un caso por
    turno que es corto este año y también lo fue el anterior.
"""
import argparse
import json
import math
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta

TURNOS = "ABCDEF"
SUBS = [f"{i}{j}" for i in range(1, 6) for j in range(1, 4)]
NORMAS = ["cobertura", "jornada", "descanso12", "maximo-mes", "descanso-semanal",
          "vac-sin-guardias", "vac-periodos", "fallas", "fallas-refuerzo", "ref-negros",
          "navidad-doble"]  # norma desde el 25/12/2026 (antes, criterio de reparto)
EQUIDAD = ["negro-repetido", "negros-acumulado", "vispera-vacaciones",
           "vac-iguales", "ref-cuatrimestre", "ref-separacion", "ref-rojos",
           "rojos-acumulado", "ritmo", "crema", "fallas-fuera", "fallas-salida", "bloque-descanso", "bloque-orden",
           "festivo-repetido", "findes-seguidos", "ref-temporada", "ref-vacaciones", "ref-descanso32", "turno-corto"]
PREFERENCIAS = ["pareja"]  # se informan, no cuentan como aviso
IDS = NORMAS + EQUIDAD + PREFERENCIAS
H = timedelta(hours=1)
SEMANAL_H = 36  # descanso semanal: 36 h desde el 24/12/2026 (antes 32 h, regla del servicio)
DIAS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]


def d2s(d):
    return d.isoformat()


def s2d(s):
    return date.fromisoformat(s)


class Cal:
    """Un calendario cargado, con sus guardias por persona."""

    def __init__(self, raw):
        self.raw = raw
        self.anyo = raw["anyo"]
        self.d0 = date(self.anyo, 1, 1)
        self.ndias = (date(self.anyo + 1, 1, 1) - self.d0).days
        self.titular = raw.get("titular", "")
        self.refuerzo = [(r.lower() if isinstance(r, str) else r) for r in raw.get("refuerzo", [])]
        self.vac = defaultdict(list)
        for v in raw.get("vacaciones", []):
            self.vac[v["turno"]].append((s2d(v["ini"]), s2d(v["fin"])))
        for t in self.vac:
            self.vac[t].sort()
        self.festivos = {s2d(x["f"]) for x in raw.get("festivos", [])}
        self.negros = {s2d(x["f"]): x.get("n", "") for x in raw.get("negros", [])}
        self.senalados = {s2d(x["f"]) for x in raw.get("senalados", [])}
        self.fallas = raw.get("fallas") or {}
        self.reglas = raw.get("reglas") or {}

    def dia(self, i):
        return self.d0 + timedelta(days=i)

    def dias(self):
        return [self.dia(i) for i in range(self.ndias)]

    def es_rojo(self, d):
        return d.weekday() >= 5 or d in self.festivos or d in self.negros or d in self.senalados

    def tit(self, d):
        i = (d - self.d0).days
        if 0 <= i < len(self.titular):
            return self.titular[i]
        return None

    def ref(self, d):
        i = (d - self.d0).days
        if 0 <= i < len(self.refuerzo):
            return self.refuerzo[i]
        return None

    def dias_titular(self, turno):
        return [self.dia(i) for i, c in enumerate(self.titular[:self.ndias]) if c == turno]

    def dias_refuerzo(self, persona):
        p = persona.lower()
        return [self.dia(i) for i, r in enumerate(self.refuerzo[:self.ndias]) if r == p]

    def guardias(self, persona):
        """Lista ordenada de (dia, tipo) de la persona. tipo: 'T' o 'R'."""
        g = [(d, "T") for d in self.dias_titular(persona[0].upper())]
        g += [(d, "R") for d in self.dias_refuerzo(persona)]
        g.sort()
        return g

    def en_vacaciones(self, turno, d):
        return any(a <= d <= b for a, b in self.vac.get(turno, []))


def noche_fallas(cal):
    """(desde, hasta) de la noche de Fallas, o None. Hora de inicio en fallas.inicio (20 si no está) y duración en fallas.horas (9 si no está)."""
    f = cal.fallas or {}
    if not f.get("f") or not f.get("turnos"):
        return None
    h0 = f.get("inicio") if f.get("inicio") is not None else 20
    dur = f.get("horas") or 9
    desde = datetime.combine(s2d(f["f"]), datetime.min.time()) + h0 * H
    return desde, desde + dur * H


def inicio(d):
    return datetime(d.year, d.month, d.day, 8)


def fin(d):
    return inicio(d) + 24 * H


def personas():
    return [t.lower() + s for t in TURNOS for s in SUBS]


def agrupa_por_turno(casos_persona):
    """casos_persona: dict clave -> {persona: texto}. Si la clave afecta a las 15
    personas de un turno, deja un solo caso de turno."""
    out = []
    for clave, pers in casos_persona.items():
        por_turno = defaultdict(list)
        for p in pers:
            por_turno[p[0]].append(p)
        for t, lista in sorted(por_turno.items()):
            if len(lista) == 15:
                out.append(f"turno {t.upper()}: {pers[lista[0]]}")
            else:
                for p in sorted(lista):
                    out.append(f"{p}: {pers[p]}")
    return out


def reglas_bloques(cal, R):
    bq = bloques(cal)
    if not bq:
        return
    ini, orden = bq
    # Quién trabaja cada día de los bloques, según el servicio: el primer bloque empieza con los cinco turnos que no
    # están fuera en el orden contrario al de los bloques (el sexto del orden, luego el quinto...); desde ahí, cada día
    # el que más tiempo lleva sin guardia, sin contar el turno que está fuera ni el que está de vacaciones.
    ultimo = {orden[5]: -5, orden[4]: -4, orden[3]: -3, orden[2]: -2, orden[1]: -1, orden[0]: -9}
    for k in range(24):
        fuera = orden[k % 6]
        for x in range(14):
            d = ini + timedelta(days=14 * k + x)
            libres = [t for t in TURNOS if t != fuera and not cal.en_vacaciones(t, d)]
            toca = min(libres, key=lambda t: (ultimo[t], TURNOS.index(t)))
            ultimo[toca] = 14 * k + x
            if cal.tit(d) != toca:
                R["bloque-orden"].append(f"{d2s(d)}: trabaja el {cal.tit(d)} y por el orden de los bloques tocaría el {toca}")
            if not cal.en_vacaciones(fuera, d):
                if cal.tit(d) == fuera:
                    R["bloque-descanso"].append(f"{d2s(d)}: el turno {fuera} tiene guardia en sus días de descanso")
                r = cal.ref(d)
                if r and r[0].upper() == fuera:
                    R["bloque-descanso"].append(f"{d2s(d)}: {r} refuerza en los días de descanso de su turno")


def bloques(cal):
    """Calendario del tipo de 2026: 24 periodos de vacaciones de 8 días, uno por bloque de 14 días que empieza en jueves,
    con los turnos en un orden que se repite cada 6 bloques. Las vacaciones son el final del bloque, o algo antes si así
    dejan libres el 19 y el 20 de marzo. Devuelve (inicio del primer bloque, orden) o None."""
    v = sorted((a, b, t) for t in cal.vac for a, b in cal.vac[t])
    if len(v) != 24 or any((b - a).days != 7 for a, b, _ in v):
        return None
    orden = [t for _, _, t in v[:6]]
    if len(set(orden)) != 6:
        return None
    ini = v[0][0] - timedelta(days=6)
    if ini.weekday() != 3:
        return None
    for k, (a, b, t) in enumerate(v):
        b0 = ini + timedelta(days=14 * k)
        if t != orden[k % 6] or not (b0 - timedelta(days=2) <= a and b <= b0 + timedelta(days=13)):
            return None
    return ini, orden


def auditar(cal, prev=None, prev2=None, antiguos=()):
    R = {i: [] for i in IDS}
    P = personas()
    dias = cal.dias()

    # ---------- cobertura ----------
    if len(cal.titular) != cal.ndias:
        R["cobertura"].append(f"la cadena titular tiene {len(cal.titular)} días y el año {cal.ndias}")
    if len(cal.refuerzo) != cal.ndias:
        R["cobertura"].append(f"la lista de refuerzos tiene {len(cal.refuerzo)} días y el año {cal.ndias}")
    validos = set(P)
    for d in dias:
        t = cal.tit(d)
        r = cal.ref(d)
        if t not in TURNOS or t is None:
            R["cobertura"].append(f"{d2s(d)}: sin turno titular válido ({t!r})")
        if r is not None:
            if r not in validos:
                R["cobertura"].append(f"{d2s(d)}: refuerzo no válido ({r!r})")
            elif t and r[0].upper() == t:
                R["cobertura"].append(f"{d2s(d)}: el refuerzo {r} es del mismo turno que está de guardia ({t})")
    sin_ref = [d for d in dias if cal.ref(d) is None]

    # guardias por persona (con enlace al año previo)
    G = {p: cal.guardias(p) for p in P}
    Gp = {p: (prev.guardias(p) if prev else []) for p in P}

    # ---------- jornada ----------
    for t in TURNOS:
        n = len(cal.dias_titular(t))
        if n not in (60, 61):
            R["jornada"].append(f"turno {t}: {n} guardias titulares (deben ser 60 o 61)")
    for p in P:
        n = len(G[p])
        if n != 64:
            nt = sum(1 for _, k in G[p] if k == "T")
            R["jornada"].append(f"{p}: {n} guardias en cuadrante ({nt} titulares + {n - nt} refuerzos), "
                                f"{n * 24} h; deben ser 64 ({64 * 24} h)")

    # ---------- descanso12 ----------
    for p in P:
        g = ([x for x in Gp[p]][-1:] if Gp[p] else []) + G[p]
        for (a, ka), (b, kb) in zip(g, g[1:]):
            desc = (inicio(b) - fin(a)) / H
            if desc < 12:
                R["descanso12"].append(f"{p}: {d2s(a)} ({ka}) y {d2s(b)} ({kb}), {desc:.0f} h de descanso entre guardias")

    # La noche de Fallas es trabajo: tampoco puede quedar a menos de 12 h de una guardia de la misma persona.
    nf = noche_fallas(cal)
    if nf:
        desde, hasta = nf
        for p in P:
            if p[0].upper() not in (cal.fallas.get("turnos") or []):
                continue
            for d, k in G[p]:
                if d != desde.date() and inicio(d) < hasta and fin(d) > desde:  # se solapan (la guardia del mismo 19 ya la cuenta «fallas»)
                    R["descanso12"].append(f"{p}: {d2s(d)} ({k}) y la noche de Fallas se solapan, 0 h de descanso")
                elif timedelta(0) <= desde - fin(d) < 12 * H:
                    R["descanso12"].append(f"{p}: {d2s(d)} ({k}) y la noche de Fallas, {(desde - fin(d)) / H:.0f} h de descanso")
                elif timedelta(0) <= inicio(d) - hasta < 12 * H:
                    R["descanso12"].append(f"{p}: la noche de Fallas y {d2s(d)} ({k}), {(inicio(d) - hasta) / H:.0f} h de descanso")

    # ---------- maximo-mes ----------
    for p in P:
        c = Counter(d.month for d, _ in G[p])
        for m, n in sorted(c.items()):
            if n > 9:
                R["maximo-mes"].append(f"{p}: {n} guardias en {cal.anyo}-{m:02d}")

    # ---------- descanso-semanal ----------
    # La noche de Fallas es trabajo para cada persona de los turnos que van, con el horario del calendario
    # (20:00 a 5:00 si no lo dice, como la nota del decreto 1770; el IDT.2027.01 dice de 19:00 a 7:00).
    fx = cal.fallas or {}
    nf = noche_fallas(cal)
    for p in P:
        ocupado = {d for d, _ in G[p]} | {d for d, _ in Gp[p]}
        tramos = sorted([(inicio(d), fin(d)) for d in ocupado] +
                        ([nf] if nf and p[0].upper() in (fx.get("turnos") or []) else []))
        primer = cal.d0 - timedelta(days=6) if prev else cal.d0
        ultimo = cal.dia(cal.ndias - 7)
        fallos = []
        w = primer
        # Cualquier ventana de 7 días, empiece a la hora que empiece. Los tramos acaban en hora o media hora,
        # así que basta con probar cada media hora; se hace solo donde hay algún tramo que no empieza a las 8:00.
        raros = [a for a, b in tramos if (a - inicio(a.date() if a.hour >= 8 else a.date() - timedelta(days=1))) % (24 * H) != timedelta(0)]
        def hueco(t0):
            t1 = t0 + 7 * 24 * H
            cur, mejor = t0, timedelta(0)
            for a, b in tramos:
                if b <= t0 or a >= t1:
                    continue
                mejor = max(mejor, max(a, cur) - cur)
                cur = max(cur, b)
            return max(mejor, t1 - min(cur, t1))
        while w <= ultimo:
            t0 = inicio(w)
            pruebas = [t0]
            if any(t0 - 7 * 24 * H <= r <= t0 + 8 * 24 * H for r in raros):
                pruebas = [t0 + k * timedelta(minutes=30) for k in range(48)]
            mejor = min(hueco(t) for t in pruebas)
            if mejor < SEMANAL_H * H:
                fallos.append((w, mejor / H))
            w += timedelta(days=1)
        # agrupar ventanas solapadas en episodios
        ep = []
        for w, h in fallos:
            if ep and (w - ep[-1][1]).days <= 6:
                ep[-1][1] = w
                ep[-1][2] += 1
            else:
                ep.append([w, w, 1])
        for a, b, n in ep:
            fin_ep = b + timedelta(days=6)
            gs = sorted(d for d in ocupado if a <= d <= fin_ep)
            R["descanso-semanal"].append(
                f"{p}: del {d2s(a)} al {d2s(fin_ep)} no hay {SEMANAL_H} h libres seguidas en {n} ventana(s) de 7 días; "
                f"guardias: {', '.join(x.strftime('%d/%m') for x in gs)}")

    # ---------- vacaciones ----------
    for p in P:
        t = p[0].upper()
        for d, k in G[p]:
            if cal.en_vacaciones(t, d):
                R["vac-sin-guardias"].append(f"{p}: guardia {'titular' if k == 'T' else 'de refuerzo'} el {d2s(d)}, dentro de sus vacaciones")
    R["vac-sin-guardias"] = _colapsa(R["vac-sin-guardias"])

    nper = {t: len(cal.vac.get(t, [])) for t in TURNOS}
    moda_per = Counter(nper.values()).most_common(1)[0][0]
    for t in TURNOS:
        if nper[t] != moda_per:
            R["vac-periodos"].append(f"turno {t}: {nper[t]} periodos de vacaciones (los demás, {moda_per})")
        for a, b in cal.vac.get(t, []):
            n = (b - a).days + 1
            if n < 7:
                R["vac-periodos"].append(f"turno {t}: periodo {d2s(a)} a {d2s(b)} de {n} días (mínimo 7)")
        vv = cal.vac.get(t, [])
        for (a1, b1), (a2, b2) in zip(vv, vv[1:]):
            if a2 <= b1:
                R["vac-periodos"].append(f"turno {t}: periodos solapados {d2s(a1)}..{d2s(b1)} y {d2s(a2)}..{d2s(b2)}")

    vdias = {t: sum((b - a).days + 1 for a, b in cal.vac.get(t, [])) for t in TURNOS}
    moda_v = Counter(vdias.values()).most_common(1)[0][0]
    for t in TURNOS:
        if vdias[t] != moda_v:
            R["vac-iguales"].append(f"turno {t}: {vdias[t]} días de vacaciones (lo más común, {moda_v})")

    # víspera de vacaciones
    for p in P:
        t = p[0].upper()
        todas = Gp[p][-1:] + G[p]
        for a, b in cal.vac.get(t, []):
            ant = a - timedelta(days=1)
            for d, k in todas:
                if d == ant:
                    R["vispera-vacaciones"].append(
                        f"{p}: guardia {'titular' if k == 'T' else 'de refuerzo'} el {d2s(d)}; sale a las 8:00 del {d2s(a)}, primer día de vacaciones")
    R["vispera-vacaciones"] = _colapsa(R["vispera-vacaciones"])

    # ---------- fallas ----------
    # Días negros sin refuerzo, salvo que el calendario se haga con la opción de permitirlos (reglas.refNegros).
    if not cal.reglas.get("refNegros"):
        for d in sorted(cal.negros):
            if (d.month, d.day) != (3, 19) and cal.ref(d):
                R["ref-negros"].append(f"{d2s(d)}: refuerzo de {cal.ref(d)} en día negro")
    # El 19 y el 20 de marzo no hay refuerzos (así vienen los cuadrantes del servicio).
    for d in (date(cal.anyo, 3, 19), date(cal.anyo, 3, 20)):
        if cal.ref(d):
            R["fallas-refuerzo"].append(f"{d2s(d)}: refuerzo de {cal.ref(d)}")
    f = cal.fallas
    if not f or not f.get("f"):
        R["fallas"].append("no hay noche de Fallas definida")
    else:
        fd = s2d(f["f"])
        ts = f.get("turnos")
        if not ts:
            R["fallas"].append(f"{d2s(fd)}: no hay turnos asignados a la noche de Fallas")
        else:
            sig = fd + timedelta(days=1)
            for t in ts:
                if cal.tit(fd) == t:
                    R["fallas"].append(f"{d2s(fd)}: el turno {t} va a Fallas y está de guardia ese mismo día")
                if cal.tit(sig) == t:
                    R["fallas"].append(f"{d2s(fd)}: el turno {t} va a Fallas y entra de guardia al día siguiente ({d2s(sig)})")
                if cal.en_vacaciones(t, fd):
                    R["fallas"].append(f"{d2s(fd)}: el turno {t} va a Fallas y está de vacaciones")
            bq = bloques(cal)
            if bq:
                k = (fd - bq[0]).days // 14
                if 0 <= k < 24 and bq[1][k % 6] in ts:
                    R["fallas-fuera"].append(f"{d2s(fd)}: el turno {bq[1][k % 6]} está fuera de los turnos de ese bloque (descanso o vacaciones) y va a Fallas")
            # Como el servicio: no va el turno que sale de guardia el 19 a las 8:00.
            trabajan = {cal.tit(fd - timedelta(days=1)), cal.tit(fd), cal.tit(fd + timedelta(days=1))}
            for t in ts:
                if cal.tit(fd - timedelta(days=1)) == t:
                    R["fallas-salida"].append(f"{d2s(fd)}: el turno {t} sale de guardia a las 8:00 y va esa noche a Fallas")
            # Y van todos los que no trabajan el 18, el 19 ni el 20 (en el tipo de 2026 los bloques lo impiden: no se mira).
            if not bloques(cal):
                for t in TURNOS:
                    if t not in trabajan and t not in ts and not any(a <= fd <= b for a, b in cal.vac.get(t, [])):
                        R["fallas-salida"].append(f"{d2s(fd)}: el turno {t} no trabaja el 18, el 19 ni el 20 y no va a Fallas")

    # ---------- negros ----------
    def negros_persona(c, p):
        return {d: k for d, k in c.guardias(p) if d in c.negros}

    # Dos años: el anterior y el de antes.
    for ant in [c for c in (prev, prev2) if c]:
        rep = defaultdict(dict)
        for p in P:
            a = negros_persona(ant, p)
            b = negros_persona(cal, p)
            for d in b:
                dp = date(ant.anyo, d.month, d.day)
                if dp in a:
                    rep[d][p] = f"hace {cal.negros[d]} ({d.strftime('%d/%m')}) en {ant.anyo} y en {cal.anyo}"
        R["negro-repetido"] += agrupa_por_turno(dict(sorted(rep.items())))

    # Navidad: dic (24, 25, 31) de un año + ene (1, 6) del siguiente
    navs = []
    if prev:
        navs.append((f"Navidad {prev.anyo}-{cal.anyo}",
                     [(prev, d) for d in sorted(prev.negros) if d.month == 12] +
                     [(cal, d) for d in sorted(cal.negros) if d.month == 1]))
    navs.append((f"Navidad {cal.anyo}-{cal.anyo + 1} (solo diciembre)",
                 [(cal, d) for d in sorted(cal.negros) if d.month == 12]))
    for nombre, lista in navs:
        doble = {}
        for p in P:
            hechos = []
            for c, d in lista:
                if c.tit(d) == p[0].upper() or c.ref(d) == p:
                    hechos.append(d)
            # Dos de diciembre del año previo son cosa del año previo, no de este.
            if len(hechos) >= 2 and any(d.year == cal.anyo for d in hechos):
                doble[p] = f"{nombre}: " + " y ".join(d2s(x) for x in hechos)
        R["navidad-doble"] += agrupa_por_turno({nombre: doble})

    # ---------- contadores ----------
    def contadores(c):
        out = {}
        for t in TURNOS:
            dt = c.dias_titular(t)
            out[t] = {
                "titulares": len(dt),
                "sabados": sum(1 for d in dt if d.weekday() == 5),
                "domingos": sum(1 for d in dt if d.weekday() == 6),
                "rojos": sum(1 for d in dt if c.es_rojo(d)),
                "negros": sum(1 for d in dt if d in c.negros),
                "refuerzos": sum(1 for r in c.refuerzo[:c.ndias] if r and r[0].upper() == t),
                "vacaciones_dias": sum((b - a).days + 1 for a, b in c.vac.get(t, [])),
            }
        return out

    cont = contadores(cal)
    contp = contadores(prev) if prev else None
    contp2 = contadores(prev2) if prev2 else None
    # Los acumulados suman todos los años cargados: el anterior, el de antes y los más antiguos que se den.
    contv = [contadores(c) for c in antiguos]
    acum = {t: {k: cont[t][k] + (contp[t][k] if contp else 0) + (contp2[t][k] if contp2 else 0) + sum(q[t][k] for q in contv) for k in cont[t]} for t in TURNOS}

    for rid, clave, tol in (("negros-acumulado", "negros", 1), ("rojos-acumulado", "rojos", 2)):
        vals = {t: acum[t][clave] for t in TURNOS}
        mn, mx = min(vals.values()), max(vals.values())
        if mx - mn > tol:
            resumen = ", ".join(f"{t}={vals[t]}" for t in TURNOS)
            for t in TURNOS:
                if vals[t] - mn > tol:
                    R[rid].append(f"turno {t}: {vals[t]} {clave} acumulados"
                                  f"{' (' + str(contp[t][clave]) + ' + ' + str(cont[t][clave]) + ')' if contp else ''}"
                                  f", {vals[t] - mn} más que el mínimo ({resumen})")

    # ---------- refuerzos ----------
    refs = {p: cal.dias_refuerzo(p) for p in P}
    for p in P:
        r = refs[p]
        if len(r) >= 3:
            c = [0, 0, 0]
            for d in r:
                c[(d.month - 1) // 4] += 1
            if min(c) == 0 or max(c) > 2:
                R["ref-cuatrimestre"].append(
                    f"{p}: refuerzos por cuatrimestre {c[0]}-{c[1]}-{c[2]} ({', '.join(d.strftime('%d/%m') for d in r)})")
        ant = (prev.dias_refuerzo(p)[-1:] if prev else [])
        serie = ant + r
        for a, b in zip(serie, serie[1:]):
            n = (b - a).days
            if n < 60:
                R["ref-separacion"].append(f"{p}: {n} días entre los refuerzos del {d2s(a)} y del {d2s(b)}")
    rr = {p: sum(1 for d in refs[p] if cal.es_rojo(d)) for p in P}
    media = sum(rr.values()) / len(P)
    lo, hi = math.floor(media), math.ceil(media)
    for p in P:
        if rr[p] < lo or rr[p] > hi:
            R["ref-rojos"].append(
                f"{p}: {rr[p]} refuerzos en rojo de {len(refs[p])} (media {media:.2f}; lo equitativo es {lo}"
                f"{'' if lo == hi else ' o ' + str(hi)}): "
                f"{', '.join(d.strftime('%d/%m') for d in refs[p] if cal.es_rojo(d)) or 'ninguno'}")

    # ---------- ritmo ----------
    for t in TURNOS:
        dt = (prev.dias_titular(t)[-1:] if prev else []) + cal.dias_titular(t)
        for a, b in zip(dt, dt[1:]):
            desc = (inicio(b) - fin(a)) / H
            if desc < 72:
                R["ritmo"].append(f"turno {t}: titulares el {d2s(a)} y el {d2s(b)}, {desc:.0f} h de descanso entre ellas")

    # ---------- cremà ----------
    def crema(c):
        return [date(c.anyo, 3, 19), date(c.anyo, 3, 20)]

    for ant in [c for c in (prev, prev2) if c]:
        antes = {}
        for d in crema(ant):
            t = ant.tit(d)
            if t:
                antes.setdefault(t, []).append(d)
        for t in TURNOS:
            if t not in antes:
                continue
            hizo = " y ".join(x.strftime("%d/%m") for x in antes[t])
            ahora = [d for d in crema(cal) if cal.tit(d) == t]
            if ahora:
                R["crema"].append(
                    f"turno {t}: titular el {hizo} de {ant.anyo} y otra vez el "
                    f"{' y '.join(x.strftime('%d/%m') for x in ahora)} de {cal.anyo}"
                    f"{' (repite la cremà)' if any(x.day == 19 for x in ahora) else ''}")
        for d in crema(cal):
            r = cal.ref(d)
            if r and r[0].upper() in antes:
                hizo = " y ".join(x.strftime("%d/%m") for x in antes[r[0].upper()])
                R["crema"].append(
                    f"{r}: su turno fue titular el {hizo} de {ant.anyo} y tiene refuerzo el {d2s(d)}")

    # ---------- parejas: Nochebuena-Navidad y Año Nuevo-Nochevieja ----------
    PAREJAS = [((12, 24), (12, 25), "Nochebuena", "Navidad"), ((1, 1), (12, 31), "Año Nuevo", "Nochevieja")]
    # Años que mira (reglas.parejasAnyos): 2 de serie, 1, o 0 si está desactivada.
    v = cal.reglas.get("parejasAnyos", 2)
    anos_par = int(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and v in (0, 1) else 2  # otro valor: 2, lo de serie
    for ant in [c for c in (prev, prev2) if c][:anos_par]:
        for a, b, na, nb in PAREJAS:
            for (m, d), (mo, do), nd, no in (((a, b, na, nb)), ((b, a, nb, na))):
                hoy, otro = date(cal.anyo, m, d), date(ant.anyo, mo, do)
                t = cal.tit(hoy)
                if t and t == ant.tit(otro):
                    R["pareja"].append(f"turno {t}: {no} de {ant.anyo} y {nd} de {cal.anyo}")
                r = cal.ref(hoy)
                if r and r[0].upper() in (ant.tit(date(ant.anyo, m, d)), ant.tit(otro)):
                    R["pareja"].append(f"{r}: refuerza {nd} de {cal.anyo} y su turno hizo uno de los dos días en {ant.anyo}")

    # ---------- festivo-repetido ----------
    def festivos_no_negros(c):
        negros = {s2d(x["f"]) for x in c.raw.get("negros", [])}
        return [(s2d(x["f"]), x.get("n", "")) for x in c.raw.get("festivos", []) if s2d(x["f"]) not in negros]

    def festivos_y_senalados(c):
        return festivos_no_negros(c) + [(s2d(x["f"]), x.get("n", "")) for x in c.raw.get("senalados", [])
                                        if s2d(x["f"]) not in {s2d(y["f"]) for y in c.raw.get("negros", [])}]

    for d, nombre in festivos_y_senalados(cal):
        t = cal.tit(d)
        antes = [f"{ant.anyo} ({d2s(e)})" for ant in (prev, prev2) if ant
                 for e, n in festivos_y_senalados(ant) if n == nombre and ant.tit(e) == t]
        if t and antes:
            R["festivo-repetido"].append(f"turno {t}: titular en {nombre} ({d2s(d)}) y también en {', '.join(antes)}")

    # ---------- findes-seguidos ----------
    def tit_cualquiera(d):
        if d.year == cal.anyo:
            return cal.tit(d)
        return prev.tit(d) if prev and d.year == prev.anyo else None

    sabados = ([d for d in prev.dias() if d.weekday() == 5][-3:] if prev else []) + [d for d in dias if d.weekday() == 5]
    for t in TURNOS:
        racha = []
        for s in sabados + [None]:
            trabaja = s is not None and (tit_cualquiera(s) == t or tit_cualquiera(s + timedelta(days=1)) == t)
            if trabaja:
                racha.append(s)
                continue
            if len(racha) >= 3 and racha[-1].year == cal.anyo:
                R["findes-seguidos"].append(
                    f"turno {t}: {len(racha)} fines de semana seguidos, del {d2s(racha[0])} al {d2s(racha[-1] + timedelta(days=1))}")
            racha = []

    # ---------- ref-temporada ----------
    for d in dias:
        if date(cal.anyo, 5, 1) <= d <= date(cal.anyo, 9, 30) and cal.ref(d) is None:
            R["ref-temporada"].append(f"{d2s(d)}: sin refuerzo en la temporada forestal")

    # ---------- ref-vacaciones ----------
    for p in P:
        ultimos = [d for d in prev.dias_refuerzo(p) if d >= date(prev.anyo, 12, 30)] if prev else []
        for d in ultimos + refs[p]:
            for a, b in cal.vac.get(p[0].upper(), []):
                if 0 < (a - d).days <= 2 or 0 < (d - b).days <= 2:
                    R["ref-vacaciones"].append(f"{p}: refuerzo el {d2s(d)}, pegado a sus vacaciones del {d2s(a)} al {d2s(b)}")

    # ---------- ref-descanso32 ----------
    cortos, total_refs = [], 0
    for p in P:
        g = ([(d, "T") for d in prev.dias_titular(p[0].upper())[-1:]] +
             [(d, "R") for d in prev.dias_refuerzo(p)[-1:]] if prev else [])
        g = sorted(g)[-1:] + cal.guardias(p)
        for k, (d, tipo) in enumerate(g):
            if tipo != "R" or d.year != cal.anyo:
                continue
            total_refs += 1
            antes = (inicio(d) - fin(g[k - 1][0])) / H if k > 0 else None
            despues = (inicio(g[k + 1][0]) - fin(d)) / H if k + 1 < len(g) else None
            lados = [x for x in (antes, despues) if x is not None and x < SEMANAL_H]
            if lados:
                cortos.append(f"{p}: refuerzo el {d2s(d)} con {', '.join(f'{x:.0f} h' for x in lados)} libres a un lado")
    if total_refs and len(cortos) / total_refs > 0.6:
        R["ref-descanso32"] = cortos

    # ---------- turno-corto ----------
    def cortos_de(c):
        n = {t: len(c.dias_titular(t)) for t in TURNOS}
        m = max(n.values())
        return {t for t in TURNOS if n[t] == m - 1}

    if prev:
        for t in sorted(cortos_de(cal) & cortos_de(prev)):
            R["turno-corto"].append(f"turno {t}: hace una guardia ordinaria menos en {prev.anyo} y otra vez en {cal.anyo}")

    reglas_bloques(cal, R)
    reglas = {i: {"casos": len(R[i]), "detalle": R[i]} for i in IDS}
    incumplidas = sum(1 for i in NORMAS if R[i])
    info = {
        "dias_sin_refuerzo": len(sin_ref),
        "refuerzos_por_persona": dict(sorted(Counter(len(refs[p]) for p in P).items())),
        "refuerzos_en_rojo_por_persona": dict(sorted(Counter(rr.values()).items())),
    }
    return {"id": cal.raw.get("id"), "anyo": cal.anyo, "previo": prev.raw.get("id") if prev else None,
            "normas_incumplidas": incumplidas, "reglas": reglas, "contadores": cont,
            "contadores_previo": contp, "acumulado": acum if prev else None, "info": info}


def _colapsa(lineas):
    """Si las 15 personas de un turno tienen la misma línea (salvo el nombre), deja una del turno."""
    grupos = defaultdict(list)
    orden = []
    for l in lineas:
        p, resto = l.split(": ", 1)
        clave = (p[0], resto)
        if clave not in grupos:
            orden.append(clave)
        grupos[clave].append(p)
    out = []
    for clave in orden:
        t, resto = clave
        ps = grupos[clave]
        if len(ps) == 15:
            out.append(f"turno {t.upper()}: {resto}")
        else:
            out += [f"{p}: {resto}" for p in ps]
    return out


def informe(res, max_det=12):
    L = []
    L.append(f"AUDITORÍA  {res['id']}  (año {res['anyo']}; previo: {res['previo'] or 'ninguno'})")
    L.append(f"Normas incumplidas: {res['normas_incumplidas']} de {len(NORMAS)}")
    for titulo, ids in (("NORMAS", NORMAS), ("EQUIDAD", EQUIDAD)):
        L.append("")
        L.append(titulo)
        for i in ids:
            r = res["reglas"][i]
            L.append(f"  {'OK  ' if r['casos'] == 0 else 'FALLO' if i in NORMAS else 'AVISO'} {i:20s} {r['casos']:4d} casos")
            for d in r["detalle"][:max_det]:
                L.append(f"        - {d}")
            if r["casos"] > max_det:
                L.append(f"        ... y {r['casos'] - max_det} más (ver --json o --todo)")
    L.append("")
    L.append("CONTADORES POR TURNO (este año)")
    L.append("  turno  titul  sáb  dom  rojos  negros  refuerzos  vac_días")
    for t in TURNOS:
        c = res["contadores"][t]
        L.append(f"    {t}    {c['titulares']:4d} {c['sabados']:4d} {c['domingos']:4d}  {c['rojos']:4d}   {c['negros']:4d}      {c['refuerzos']:4d}      {c['vacaciones_dias']:4d}")
    if res["acumulado"]:
        L.append("ACUMULADO (previo + este año)")
        for t in TURNOS:
            c = res["acumulado"][t]
            L.append(f"    {t}    {c['titulares']:4d} {c['sabados']:4d} {c['domingos']:4d}  {c['rojos']:4d}   {c['negros']:4d}      {c['refuerzos']:4d}      {c['vacaciones_dias']:4d}")
    i = res["info"]
    L.append("")
    L.append(f"Días sin refuerzo: {i['dias_sin_refuerzo']}. Refuerzos por persona (nº refuerzos: personas): {i['refuerzos_por_persona']}. "
             f"Refuerzos en rojo por persona: {i['refuerzos_en_rojo_por_persona']}")
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description="Audita un calendario de guardias del CPBV.")
    ap.add_argument("calendario")
    ap.add_argument("--previo", help="calendario del año anterior")
    ap.add_argument("--previo2", help="calendario de dos años antes")
    ap.add_argument("--antiguos", nargs="*", default=[], help="años más antiguos: solo cuentan para los acumulados")
    ap.add_argument("--json", action="store_true", help="salida en JSON")
    ap.add_argument("--todo", action="store_true", help="en texto, lista todo el detalle")
    a = ap.parse_args()
    with open(a.calendario, encoding="utf-8") as fh:
        cal = Cal(json.load(fh))
    prev = None
    if a.previo:
        with open(a.previo, encoding="utf-8") as fh:
            prev = Cal(json.load(fh))
        if prev.anyo != cal.anyo - 1:
            print(f"aviso: el previo es de {prev.anyo} y el calendario de {cal.anyo}", file=sys.stderr)
    prev2 = None
    if a.previo2:
        with open(a.previo2, encoding="utf-8") as fh:
            prev2 = Cal(json.load(fh))
    antiguos = []
    for q in a.antiguos:
        with open(q, encoding="utf-8") as fh:
            antiguos.append(Cal(json.load(fh)))
    res = auditar(cal, prev, prev2, antiguos)
    if a.json:
        print(json.dumps(res, ensure_ascii=False, indent=1))
    else:
        print(informe(res, max_det=10 ** 9 if a.todo else 12))
    sys.exit(1 if res["normas_incumplidas"] else 0)


if __name__ == "__main__":
    main()
