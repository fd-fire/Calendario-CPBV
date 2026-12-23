"""Dibuja en HTML un cuadrante con la plantilla del calendario oficial de 2027 (IDT.2027.01): por mes, fila de números, turno, refuerzo y UNA sola fila de vacaciones.
Sirve para probar la lectura sin publicar el PDF original. Uso: html(calendario) → texto HTML."""
import datetime as dt, html as H

MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE']
SEM = ['L', 'M', 'MX', 'J', 'V', 'S', 'DM']
VAC = {'A': '#ffff00', 'B': '#00b0f0', 'C': '#92d050', 'D': '#ffc000', 'E': '#a0478a', 'F': '#ffa0ac'}
ROJO, NEGRO, GRIS = '#ee1111', '#000', '#b0b0b0'


def html(cal, nota_fallas=True):
    y = cal['anyo']; d0 = dt.date(y, 1, 1)
    rojos = {f['f'] for f in cal.get('festivos', [])}; negros = {f['f'] for f in cal.get('negros', [])} | {f['f'] for f in cal.get('senalados', [])}
    vac = {}
    for v in cal['vacaciones']:
        a, b = dt.date.fromisoformat(v['ini']), dt.date.fromisoformat(v['fin'])
        while a <= b: vac[a] = v['turno']; a += dt.timedelta(1)
    filas = ['<tr><td class="et"></td>' + ''.join(f'<td class="cab">{SEM[k % 7]}</td>' for k in range(37)) + '</tr>']
    i = 0
    for m in range(12):
        n = (dt.date(y + (m == 11), m % 12 + 2 if m < 11 else 1, 1) - dt.date(y, m + 1, 1)).days; s = dt.date(y, m + 1, 1).weekday()
        dias = [dt.date(y, m + 1, k + 1) for k in range(n)]
        def fondo(c):
            q = c - s
            if not 0 <= q < n: return ''
            f = dias[q]; iso = f.isoformat()
            if iso in negros: return 'neg'
            if f.weekday() > 4 or iso in rojos: return 'roj'
            return ''
        num = f'<tr class="num"><td class="et mes">{MESES[m]}</td>' + ''.join(f'<td class="{fondo(c) or "g"}">{c - s + 1 if 0 <= c - s < n else ""}</td>' for c in range(37)) + '</tr>'
        tur = '<tr><td class="et">Turno</td>' + ''.join(f'<td class="{fondo(c)}">{cal["titular"][i + c - s] if 0 <= c - s < n else ""}</td>' for c in range(37)) + '</tr>'
        ref = []
        for c in range(37):
            q = c - s; v = cal['refuerzo'][i + q] if 0 <= q < n else None
            if 0 <= q < n and dias[q] == dt.date(y, 3, 19) and nota_fallas: v = '*'
            ref.append(f'<td class="{fondo(c)}">{v or ""}</td>')
        ref = '<tr><td class="et">Refuerzo</td>' + ''.join(ref) + '</tr>'
        va, c = ['<tr><td class="et">Vacaciones</td>'], 0
        while c < 37:
            q = c - s; t = vac.get(dias[q]) if 0 <= q < n else None
            if t:
                k = c
                while k + 1 < 37 and 0 <= k + 1 - s < n and vac.get(dias[k + 1 - s]) == t: k += 1
                va.append(f'<td colspan="{k - c + 1}" style="background:{VAC[t]}">{"Vac-" + t if k - c >= 2 else ""}</td>'); c = k + 1
            else:
                va.append(f'<td class="{fondo(c)}"></td>'); c += 1
        filas += [num, tur, ref, ''.join(va) + '</tr>']; i += n
    fallas = cal.get('fallas') or {}
    nota = f'<p class="nota">* FALLAS: El refuerzo de la noche de fallas NO está incluido en la jornada de trabajo anual, y será de 12 h de 19 a 7 h. Turnos {", ".join(fallas.get("turnos", [])[:-1])} y {fallas.get("turnos", [""])[-1]}.</p>' if nota_fallas and fallas.get('turnos') else ''
    return f'''<!doctype html><meta charset="utf-8"><style>
body{{margin:12px;font-family:"Liberation Sans",Arial,sans-serif;background:#fff}} h1{{font-size:20px;text-align:center;margin:4px}}
table{{border-collapse:collapse;table-layout:fixed}} td{{border:1px solid #444;width:29px;height:15px;font-size:11px;font-weight:bold;text-align:center;padding:0;white-space:nowrap;overflow:hidden}}
td.et{{width:78px;font-weight:normal;text-align:center}} td.mes{{text-align:left;font-weight:bold}} tr.num td{{background:{GRIS}}} td.cab{{background:#fff}}
td.roj{{background:{ROJO}!important;color:#fff}} td.neg{{background:{NEGRO}!important;color:#fff}} td.g{{background:{GRIS}}} .nota{{font-size:11px}}
</style><h1>CALENDARIO GENERAL DE GUARDIAS {y}</h1><table>{"".join(filas)}</table>{nota}'''
