/* Motor de calendarios de guardias. Sin dependencias: sirve en el navegador, en un worker y en Node.
   - Motor.auditar(cal, prev)   revisa reglas y calcula contadores.
   - Motor.generar(cfg, prev)   crea un calendario nuevo (recocido simulado en dos fases, con semilla).
   Los días se manejan como índices 0..n-1 dentro del año. Una guardia ocupa de las 8:00 de un día a las 8:00 del siguiente. */
(function (raiz) {
  'use strict';
  const TURNOS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const REGLAS = { jornada: 1632.5, horasGuardia: 24, formacion: 2, agp: 2, maxMes: 9, descansoMinH: 12, descansoSemanalH: 36, vacMinDias: 7, separacionRefuerzos: 60, refNegros: 0, parejasAnyos: 2 };

  /* ---------- fechas ---------- */
  const DIA = 864e5;
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  const ms = f => Date.parse(f + 'T00:00:00Z');
  const diasAnyo = y => (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / DIA;
  const idx = f => Math.round((ms(f) - Date.UTC(+f.slice(0, 4), 0, 1)) / DIA);
  const fecha = (y, i) => iso(Date.UTC(y, 0, 1) + i * DIA);
  const semana = (y, i) => (new Date(Date.UTC(y, 0, 1) + i * DIA).getUTCDay() + 6) % 7; // 0 = lunes
  const tabla = {}, mesDe = (y, i) => { const t = tabla[y] || (tabla[y] = Array.from({ length: diasAnyo(y) }, (_, k) => new Date(Date.UTC(y, 0, 1) + k * DIA).getUTCMonth())); return i in t ? t[i] : new Date(Date.UTC(y, 0, 1) + i * DIA).getUTCMonth(); };
  const suma = (f, k) => iso(ms(f) + k * DIA);
  const corta = f => f.slice(8, 10) + '/' + f.slice(5, 7);

  function pascua(y) { // algoritmo de Meeus
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mes = Math.floor((h + l - 7 * m + 114) / 31), dia = (h + l - 7 * m + 114) % 31 + 1;
    return y + '-' + String(mes).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
  }
  function festivosPorDefecto(y) {
    const p = pascua(y), F = (md, n) => ({ f: y + '-' + md, n });
    return [F('01-01', 'Año Nuevo'), F('01-06', 'Reyes'), F('01-22', 'San Vicente Mártir'), F('03-19', 'San José'),
      { f: suma(p, -3), n: 'Jueves Santo' }, { f: suma(p, -2), n: 'Viernes Santo' }, { f: suma(p, 1), n: 'Lunes de Pascua' }, { f: suma(p, 8), n: 'San Vicente Ferrer' },
      F('05-01', 'Fiesta del Trabajo'), F('06-24', 'San Juan'), F('08-15', 'Asunción'), F('10-09', 'Comunitat Valenciana'), F('10-12', 'Fiesta Nacional'),
      F('11-01', 'Todos los Santos'), F('12-06', 'Constitución'), F('12-08', 'Inmaculada'), F('12-25', 'Navidad')].sort((a, b) => a.f < b.f ? -1 : 1);
  }
  const negrosPorDefecto = y => [['01-01', 'Año Nuevo'], ['01-06', 'Reyes'], ['03-19', 'San José'], ['12-24', 'Nochebuena'], ['12-25', 'Navidad'], ['12-31', 'Nochevieja']].map(([a, n]) => ({ f: y + '-' + a, n }));

  /* Noche de Fallas: hora de inicio y duración (por defecto, 20:00 y 9 h como la nota del decreto 1770; el IDT.2027.01 dice de 19:00 a 7:00, 12 h). s y e: horas desde las 8:00 del 19. */
  const horasFallas = f => { const dado = !!f && f.inicio !== null && f.inicio !== undefined && f.inicio !== '' && Number.isFinite(+f.inicio), ini = dado ? +f.inicio : 20, h = f && +f.horas > 0 ? +f.horas : 9, fin = (ini + h) % 24; return { ini, h, fin, s: ini - 8, e: ini - 8 + h, dado, texto: dado ? `de ${ini}:00 a ${fin}:00, ${h} h` : `${h} h` }; };
  const subindices = t => { const r = []; for (let j = 1; j <= 3; j++) for (let i = 1; i <= 5; i++) r.push(t.toLowerCase() + i + j); return r; };
  /* Entre qué horas al año genera el programa sin bloquearse, con estas cifras de formación y asuntos propios: hacen falta las 60 o 61 guardias del ritmo,
     no más de 6 refuerzos por persona y que los refuerzos quepan en los días que pueden llevarlos (sin días negros ni el 19 y el 20 de marzo); con más, sale pero incumpliendo normas. «temporada»: con refuerzo todos los días de mayo a septiembre (lo de serie).
     min y max en horas: vale de min (incluido) a max (sin incluir). dentro(j, modo) dice si una cifra cabe. Mismas comprobaciones que generar(). */
  function margenJornada(y, r = REGLAS) {
    const n = diasAnyo(y), d = Array.from({ length: 12 }, (_, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate()), por = Math.floor(n / TURNOS.length), sobra = n - por * TURNOS.length;
    const cuota = TURNOS.map((t, k) => por + (k < sobra ? 1 : 0)), alto = Math.max(...cuota), bajo = Math.min(...cuota), temp = TEMPORADA.reduce((a, m) => a + d[m], 0), resto = d.reduce((a, k, m) => a + (TEMPORADA.includes(m) ? 0 : k - 2), 0);
    const vale = (ob, t) => { if (ob < alto || ob - bajo > 6) return false; const tot = cuota.reduce((a, q) => a + 15 * (ob - q), 0); return tot <= n - negrosPorDefecto(y).length - 2 && (!t || (tot >= temp && tot - temp <= resto)); }; // sin refuerzos en días negros ni el 19 y el 20 de marzo
    const rango = t => { const L = []; for (let ob = alto; ob <= bajo + 6; ob++) if (vale(ob, t)) L.push(ob); if (!L.length) return null; const extra = (+r.formacion || 0) + (+r.agp || 0), h = +r.horasGuardia || 24; return { min: (L[0] + extra) * h, max: (L[L.length - 1] + extra + 1) * h, guardias: [L[0], L[L.length - 1]] }; };
    const M_ = { temporada: rango(true), general: rango(false) };
    M_.dentro = (j, modo) => { const q = modo === 'temporada' ? M_.temporada : M_.general; return !!q && j >= q.min && j < q.max; }; return M_;
  }
  /* Guardias que debe hacer cada persona: jornada / 24 h, menos formación y menos asuntos propios. */
  const guardiasObjetivo = (r = REGLAS) => Math.floor(r.jornada / r.horasGuardia) - r.formacion - r.agp;

  /* ---------- lectura rápida de un calendario ---------- */
  function preparar(cal) {
    const y = cal.anyo, n = diasAnyo(y), rojo = new Uint8Array(n), fest = new Uint8Array(n), negro = new Uint8Array(n), nombre = {};
    for (let i = 0; i < n; i++) if (semana(y, i) >= 5) rojo[i] = 1;
    for (const x of cal.festivos || []) { const i = idx(x.f); rojo[i] = fest[i] = 1; nombre[i] = x.n; }
    for (const x of cal.negros || []) { const i = idx(x.f); rojo[i] = negro[i] = 1; nombre[i] = x.n; }
    for (const x of cal.senalados || []) { const i = idx(x.f); rojo[i] = 1; nombre[i] = nombre[i] || x.n; }
    const vac = {}; TURNOS.forEach(t => vac[t] = new Uint8Array(n));
    for (const v of cal.vacaciones || []) for (let i = Math.max(0, idx(v.ini)); i <= idx(v.fin); i++) vac[v.turno][i] = 1;
    return { y, n, rojo, fest, negro, nombre, vac };
  }
  /* Días con refuerzo de cada mes: de mayo a septiembre, todos (temporada forestal). Lo demás se reparte como en los cuadrantes oficiales, con más en enero y febrero. */
  const TEMPORADA = [4, 5, 6, 7, 8], PESO_MES = [14, 13, 26, 28, 0, 0, 0, 0, 0, 26, 17, 8];
  function refuerzosPorTemporada(y, total) {
    const d = Array.from({ length: 12 }, (_, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate()), fuera = Math.max(0, total - TEMPORADA.reduce((a, m) => a + d[m], 0)), sp = PESO_MES.reduce((a, b) => a + b);
    const r = d.map((k, m) => TEMPORADA.includes(m) ? k : Math.min(k - 2, Math.floor(fuera * PESO_MES[m] / sp))); let q = total - r.reduce((a, b) => a + b);
    for (let v = 0; q > 0 && v < 400; v++) { const m = [2, 3, 9, 10, 0, 1, 11][v % 7]; if (r[m] < d[m] - 2) { r[m]++; q--; } } return r;
  }
  /* Calendario que cuenta de cada año anterior: el elegido, si no el aprobado, si no el primero. Sin saltos: si falta un año, no se sigue hacia atrás. */
  function historia(cals, anyo, elegidos = {}) {
    const r = [], falta = [], ys = cals.map(c => c.anyo).filter(y => y < anyo), min = ys.length ? Math.min(...ys) : anyo; let corte = false;
    for (let y = anyo - 1; y >= Math.max(min, anyo - 5); y--) { const L = cals.filter(c => c.anyo === y); if (!L.length) { falta.push(y); corte = true; } else if (!corte) r.push(L.find(c => c.id === elegidos[y]) || L.find(c => c.estado === 'aprobado') || L[0]); }
    return { cals: r, falta: falta.reverse(), vacia: !ys.length };
  }
  const refuerzoDe = r => r ? r[0].toUpperCase() : '';

  /* ---------- contadores ---------- */
  function contadores(cal, ant) {
    const P = preparar(cal), { y, n } = P, tit = i => i >= 0 ? cal.titular[i] : ant ? ant.titular[ant.titular.length + i] : undefined, out = { turnos: {}, sub: {}, meses: { refuerzos: Array(12).fill(0) } };
    for (const t of TURNOS) out.turnos[t] = { titulares: 0, sabados: 0, domingos: 0, festivos: 0, rojos: 0, negros: [], refuerzos: 0, refuerzosRojos: 0, meses: Array(12).fill(0), refCuatr: [0, 0, 0], vacDias: 0, vacPeriodos: 0, vacVerano: 0 };
    for (let i = 0; i < n; i++) {
      const c = out.turnos[cal.titular[i]], w = semana(y, i), m = mesDe(y, i);
      if (c) {
        c.titulares++; c.meses[m]++; if (w === 5) c.sabados++; if (w === 6) c.domingos++;
        if (w < 5 && P.rojo[i]) c.festivos++; if (P.rojo[i]) c.rojos++; if (P.negro[i]) c.negros.push(fecha(y, i));
      }
      const r = cal.refuerzo[i]; if (!r) continue;
      out.meses.refuerzos[m]++; const q = out.turnos[refuerzoDe(r)]; if (!q) continue;
      q.refuerzos++; q.refCuatr[Math.floor(m / 4)]++; if (P.rojo[i]) q.refuerzosRojos++;
      (out.sub[r] = out.sub[r] || { dias: [], rojos: 0, cuatr: [0, 0, 0], r24: 0 }).dias.push(i);
      out.sub[r].cuatr[Math.floor(m / 4)]++; if (P.rojo[i]) out.sub[r].rojos++;
      const T = refuerzoDe(r); if ([-2, -1, 1, 2].some(q => tit(i + q) === T)) out.sub[r].r24++; // menos de 48 h libres a algún lado
    }
    for (const v of cal.vacaciones || []) {
      const c = out.turnos[v.turno], a = idx(v.ini), b = idx(v.fin); c.vacPeriodos++; c.vacDias += b - a + 1;
      for (let i = a; i <= b; i++) if (mesDe(y, i) === 6 || mesDe(y, i) === 7) c.vacVerano++;
    }
    return out;
  }
  /* Suma de varios años: base del reparto acumulado. */
  function acumulado(cals) {
    const r = {}; TURNOS.forEach(t => r[t] = { rojos: 0, negros: 0, sabados: 0, domingos: 0, festivos: 0, vacVerano: 0, titulares: 0 });
    for (const c of cals) { const k = contadores(c).turnos; for (const t of TURNOS) { for (const q of ['rojos', 'sabados', 'domingos', 'festivos', 'vacVerano', 'titulares']) r[t][q] += k[t][q]; r[t].negros += k[t].negros.length; } }
    return r;
  }
  /* Qué compensa este año de lo que pasó antes, turno a turno. */
  function compensacion(cal, prev) {
    if (!prev.length) return []; const A = acumulado(prev), C = contadores(cal).turnos, media = k => TURNOS.reduce((s, t) => s + A[t][k], 0) / 6, mn = media('negros'), mr = media('rojos'), n = k => k === 0 ? 'ningún día negro' : k === 1 ? 'un día negro' : k + ' días negros';
    return TURNOS.map(t => { const x = { turno: t, negrosAntes: A[t].negros, negros: C[t].negros.length, rojosAntes: A[t].rojos, rojos: C[t].rojos }, q = []; const mas = A[t].negros - mn, masR = A[t].rojos - mr;
      if (Math.abs(mas) >= .9) q.push(`antes ${x.negrosAntes ? 'hizo' : 'no hizo'} ${n(x.negrosAntes)} (${mas > 0 ? 'más' : 'menos'} que la media) y este año ${x.negros ? 'hace' : 'no hace'} ${n(x.negros)}`);
      if (Math.abs(masR) >= 1.5) q.push(`llevaba ${x.rojosAntes} días rojos (media ${mr.toFixed(1).replace('.', ',')}) y este año hace ${x.rojos}`); x.texto = q.join('; '); return x; });
  }
  /* Si el turno t trabaja el día i de enero, ¿alguien que reforzó a final del año anterior se queda sin 48 h libres en 7 días? */
  function sinDescansoEnlace(ant, t, i) {
    const n = ant.titular.length; return subindices(t).some(s => { const w = j => j === i || j < 0 && (ant.titular[n + j] === t || ant.refuerzo[n + j] === s); if (![1, 2, 3, 4, 5, 6].some(k => ant.refuerzo[n - k] === s)) return false;
      for (let a = i - 6; a <= 0; a++) { let k = 0, ok = false; for (let j = a; j < a + 7; j++) { k = w(j) ? 0 : k + 1; if (k > 1) ok = true; } if (!ok) return true; } return false; });
  }
  const rango = v => Math.max(...v) - Math.min(...v);

  /* ---------- auditoría ---------- */
  /* prev: calendarios de años anteriores (cualquier orden). Se usa el inmediatamente anterior para el enlace de Navidad. */
  function auditar(cal, prev = [], reglas = {}, memo = {}) { // memo: cuentas de los años anteriores, para no repetirlas al probar muchos cambios
    const R = Object.assign({}, REGLAS, reglas), P = preparar(cal), { y, n } = P, ant = prev.find(c => c.anyo === y - 1), atras = [ant, ant && prev.find(c => c.anyo === y - 2)].filter(Boolean), C = contadores(cal, ant), res = []; // atras: los dos años anteriores
    const nAnt = ant ? diasAnyo(y - 1) : 0;
    const tit = i => i >= 0 ? cal.titular[i] : ant ? ant.titular[nAnt + i] : undefined;
    const ref = i => i >= 0 ? cal.refuerzo[i] : ant ? ant.refuerzo[nAnt + i] : undefined;
    const F = i => i >= 0 ? fecha(y, i) : fecha(y - 1, nAnt + i);
    const add = (id, grupo, nombre, base, casos, ok, extra = '') => res.push({ id, grupo, nombre, base, estado: casos.length && grupo !== 'preferencia' ? (grupo === 'norma' ? 'falla' : 'aviso') : 'ok', casos, resumen: casos.length ? casos.length + (casos.length === 1 ? ' caso' : ' casos') + (grupo === 'preferencia' ? '. Es una preferencia: no cuenta como fallo' : '') : ok, extra });
    const personas = []; // cada persona = titulares de su turno + refuerzos de su subíndice
    for (const t of TURNOS) for (const s of subindices(t)) {
      const d = []; for (let i = 0; i < n; i++) if (cal.titular[i] === t || cal.refuerzo[i] === s) d.push(i);
      personas.push({ t, s, d, r: C.sub[s] || { dias: [], rojos: 0, cuatr: [0, 0, 0], r24: 0 } });
    }

    /* Normas */
    let casos = [];
    for (let i = 0; i < n; i++) if (!TURNOS.includes(cal.titular[i])) casos.push({ f: F(i), t: 'Día sin turno titular' });
    add('cobertura', 'norma', 'Todos los días tienen turno titular', 'Servicio 24 h', casos, n + ' días cubiertos');

    casos = []; const obj = guardiasObjetivo(R);
    for (const p of personas) if (p.d.length !== obj) casos.push({ t: `${p.s}: ${p.d.length} guardias en lugar de ${obj}` });
    add('jornada', 'norma', `Cada persona hace ${obj} guardias de cuadrante`, 'Acuerdo, art. 7, 8.2 y 14', casos, `${obj} para las ${personas.length} posiciones`);

    casos = []; const suelo = Math.floor(n / 6), techo = Math.ceil(n / 6);
    for (const t of TURNOS) { const k = C.turnos[t].titulares; if (k < suelo || k > techo) casos.push({ t: `Turno ${t}: ${k} guardias ordinarias` }); }
    add('titulares', 'norma', suelo === techo ? `Cada turno hace ${suelo} guardias ordinarias` : `Cada turno hace ${suelo} o ${techo} guardias ordinarias`, 'Acuerdo, art. 8.2.a', casos, TURNOS.map(t => t + ' ' + C.turnos[t].titulares).join(' · '));

    casos = [];
    for (let i = 0; i < n; i++) {
      const r = refuerzoDe(ref(i));
      if (ref(i) && ref(i) === ref(i - 1)) casos.push({ f: F(i), t: `${ref(i)}: 48 h seguidas, dos refuerzos en días consecutivos` });
      if (i === 0 && tit(0) && tit(0) === refuerzoDe(ref(-1))) casos.push({ f: F(0), t: `${ref(-1)}: 48 h seguidas. Sale de refuerzo el 01/01 a las 8:00 y entra en su guardia ordinaria a la misma hora` });
      if (tit(i) && tit(i) === tit(i - 1)) casos.push({ f: F(i), t: `Turno ${tit(i)}: titular dos días seguidos` });
      if (r && r === tit(i)) casos.push({ f: F(i), t: `${ref(i)} refuerza a su propio turno` });
      if (r && r === tit(i - 1)) casos.push({ f: F(i), t: `${ref(i)}: 48 h seguidas. Sale de guardia ordinaria el ${corta(F(i))} a las 8:00 y entra de refuerzo a la misma hora` });
      if (r && r === tit(i + 1)) casos.push({ f: F(i), t: `${ref(i)}: 48 h seguidas. Sale de refuerzo el ${corta(F(i + 1))} a las 8:00 y entra en su guardia ordinaria a la misma hora` });
    }
    if (cal.fallas && cal.fallas.turnos) { const i = idx(cal.fallas.f), hf = horasFallas(cal.fallas); // la noche de Fallas también es trabajo: entre ella y una guardia, el mínimo de horas
      for (const p of personas) if (cal.fallas.turnos.includes(p.t)) { if (p.d.includes(i - 1) && hf.s < R.descansoMinH) casos.push({ f: F(i), t: `${p.s}: sale de guardia el ${corta(F(i))} a las 8:00 y entra a la noche de Fallas a las ${hf.ini}:00, ${hf.s} h de descanso` });
        if (p.d.includes(i + 1) && 24 - hf.e < R.descansoMinH) casos.push({ f: F(i + 1), t: `${p.s}: sale de la noche de Fallas a las ${hf.fin}:00 y entra de guardia el ${corta(F(i + 1))} a las 8:00, ${Math.max(0, 24 - hf.e)} h de descanso` }); } }
    add('descanso12', 'norma', `Mínimo ${R.descansoMinH} h entre guardias`, 'Acuerdo, art. 10', casos, 'Nunca hay dos guardias pegadas');

    casos = []; let maxMes = 0;
    for (const p of personas) { const m = Array(12).fill(0); p.d.forEach(i => m[mesDe(y, i)]++); m.forEach((k, j) => { maxMes = Math.max(maxMes, k); if (k > R.maxMes) casos.push({ f: fecha(y, idx(y + '-' + String(j + 1).padStart(2, '0') + '-01')), t: `${p.s}: ${k} guardias en el mes` }); }); }
    add('maximo-mes', 'norma', `Máximo ${R.maxMes} guardias al mes`, 'Acuerdo, art. 10', casos, `Máximo real: ${maxMes}`);

    casos = []; const libres = Math.ceil(R.descansoSemanalH / 24); // 32 o 36 h seguidas exigen 2 días sin guardia consecutivos (48 h); solo se nota junto a la noche de Fallas
    const fiS = cal.fallas && cal.fallas.turnos ? idx(cal.fallas.f) : -99, hfS = horasFallas(cal.fallas); // la noche de Fallas cuenta como trabajo, con el horario del calendario
    for (const p of personas) { const tr = p.d.map(i => [24 * i, 24 * i + 24]); if (fiS >= 0 && cal.fallas.turnos.includes(p.t)) tr.push([24 * fiS + hfS.s, 24 * fiS + hfS.e]); for (let i = -6; i < 0; i++) if (tit(i) === p.t || ref(i) === p.s) tr.push([24 * i, 24 * i + 24]); tr.sort((u, v) => u[0] - v[0]); const visto = new Set();
      const va = fiS >= 0 && cal.fallas.turnos.includes(p.t), hueco = t0 => { const t1 = t0 + 168; let cur = t0, mx = 0; for (const [u, v] of tr) { if (v <= t0 || u >= t1) continue; mx = Math.max(mx, u - cur); cur = Math.max(cur, v); } return Math.max(mx, t1 - Math.min(cur, t1)); };
      /* Cualquier periodo de 7 días, empiece a la hora que empiece. Todo empieza y acaba a las 8:00 salvo la noche de Fallas: cerca de ella se prueba cada media hora. */
      for (let i = ant ? -6 : 0; i + 6 < n; i++) { let ok = hueco(24 * i) >= R.descansoSemanalH; if (ok && va && i >= fiS - 7 && i <= fiS + 1) for (let h = 1; h < 48 && ok; h++) ok = hueco(24 * i + h / 2) >= R.descansoSemanalH;
        if (!ok && !visto.has(i - 1)) casos.push({ f: F(i), t: `${p.s}: semana sin ${R.descansoSemanalH} h seguidas de descanso` }); if (!ok) visto.add(i); } }
    add('descanso-semanal', 'norma', `Descanso semanal de ${R.descansoSemanalH} h seguidas`, 'Decisión del 24/12/2026: 36 h, el mínimo negociable del Decreto 42/2019 (art. 15.1); el servicio decía 32 h', casos, 'Se cumple en todas las ventanas de 7 días');

    casos = [];
    for (let i = 0; i < n; i++) { if (cal.titular[i] in P.vac && P.vac[cal.titular[i]][i]) casos.push({ f: F(i), t: `Turno ${cal.titular[i]} titular en sus vacaciones` }); const r = refuerzoDe(cal.refuerzo[i]); if (r && P.vac[r][i]) casos.push({ f: F(i), t: `${cal.refuerzo[i]} de refuerzo en sus vacaciones` }); }
    add('vac-sin-guardias', 'norma', 'Nadie trabaja en sus vacaciones', 'Acuerdo, art. 16', casos, 'Ninguna guardia dentro de vacaciones');

    casos = []; const nper = TURNOS.map(t => C.turnos[t].vacPeriodos);
    if (rango(nper)) casos.push({ t: 'Periodos por turno: ' + TURNOS.map((t, k) => t + ' ' + nper[k]).join(', ') });
    for (const v of cal.vacaciones) { const k = idx(v.fin) - idx(v.ini) + 1; if (k < R.vacMinDias) casos.push({ f: v.ini, t: `Turno ${v.turno}: periodo de ${k} días` }); }
    add('vac-periodos', 'norma', `Mismo número de periodos y mínimo ${R.vacMinDias} días`, 'Acuerdo, art. 16', casos, `${nper[0]} periodos por turno`);

    casos = [];
    if (cal.fallas && cal.fallas.turnos) { const i = idx(cal.fallas.f); for (const t of cal.fallas.turnos) { if (tit(i) === t) casos.push({ f: F(i), t: `Turno ${t} está de guardia esa noche` }); if (tit(i + 1) === t) casos.push({ f: F(i), t: `Turno ${t} entra de guardia al día siguiente` }); if (P.vac[t][i]) casos.push({ f: F(i), t: `Turno ${t} está de vacaciones` });
      }
    }
    add('fallas', 'norma', 'Refuerzo de la noche de Fallas', 'Acuerdo, art. 18', casos, cal.fallas && cal.fallas.turnos ? 'Turnos ' + cal.fallas.turnos.join(', ') + ` (${horasFallas(cal.fallas).texto})` : '');
    if (!cal.fallas || !cal.fallas.turnos) Object.assign(res[res.length - 1], { estado: 'aviso', resumen: 'Sin comprobar', casos: [{ f: `${y}-03-19`, t: 'No se sabe qué turnos refuerzan esa noche. Indícalo tocando el 19 de marzo en el cuadrante' }] });

    /* Tipo de 2026: el turno que está fuera del bloque no va a Fallas. */
    { const t14 = tipoCalendario(cal); if (t14.tipo === '1-4') { casos = []; if (cal.fallas && cal.fallas.turnos) { const i = idx(cal.fallas.f); if (t14.fuera[i] && cal.fallas.turnos.includes(t14.fuera[i])) casos.push({ f: F(i), t: `Turno ${t14.fuera[i]}: está fuera, en sus días de descanso o de vacaciones, y va a Fallas` }); }
      add('fallas-fuera', 'equidad', 'A Fallas no va el turno que está fuera del bloque', 'Decisión del 21/12/2026 para este tipo de calendario', casos, 'El turno que está fuera no va'); } }
    /* El 19 y el 20 de marzo no hay refuerzos por subíndice: así vienen los firmados de 2026 y 2027. Así nadie de un turno que va a Fallas se queda sin ir por reforzar. */
    casos = [];
    { const i = idx(y + '-03-19'); for (const j of [i, i + 1]) if (ref(j)) casos.push({ f: F(j), t: `${ref(j)}: refuerzo el ${corta(F(j))}` }); }
    add('fallas-refuerzo', 'norma', 'Sin refuerzos el 19 ni el 20 de marzo', 'Indicación del 22/12/2026: así venían el de 2026 y el primer firmado de 2027 (Decreto 1770). El IDT.2027.01 pone uno el 20', casos, 'Ninguno');
    if (!R.refNegros) { casos = []; for (const x of cal.negros || []) { const j = idx(x.f); if (x.f.slice(5) !== '03-19' && ref(j)) casos.push({ f: x.f, t: `${ref(j)}: refuerzo el ${corta(x.f)}` }); }
      add('ref-negros', 'norma', 'Sin refuerzos en los días negros', 'Nota de las propuestas recibidas y firmados de 2026 y 2027; se puede dejar de exigir en Reglas', casos, 'Ninguno'); }
    /* Como hace el servicio (decreto de 2027 y propuestas): a Fallas van los tres turnos libres que no salen de guardia esa mañana. */
    casos = [];
    if (cal.fallas && cal.fallas.turnos) { const i = idx(cal.fallas.f); for (const t of cal.fallas.turnos) if (tit(i - 1) === t) casos.push({ f: F(i), t: `Turno ${t}: sale de guardia el ${corta(F(i))} a las 8:00 y va esa noche a Fallas` });
      if (tipoCalendario(cal).tipo !== '1-4') for (const t of TURNOS) if (![tit(i - 1), tit(i), tit(i + 1)].includes(t) && !P.vac[t][i] && !cal.fallas.turnos.includes(t)) casos.push({ f: F(i), t: `Turno ${t}: no trabaja el 18, el 19 ni el 20 y no va a Fallas` }); }
    add('fallas-salida', 'equidad', 'A Fallas van los turnos libres que no salen de guardia esa mañana', 'Así lo hace el servicio: el decreto de 2027 y las propuestas mandan los tres turnos que no trabajan el 18, el 19 ni el 20', casos, cal.fallas && cal.fallas.turnos ? 'Van los turnos que no trabajan el 18, el 19 ni el 20' : 'Sin comprobar: no se sabe qué turnos van');
    const t14 = tipoCalendario(cal);
    if (t14.tipo === '1-4') {
      casos = []; for (let i = 0; i < n; i++) { const o = t14.descanso[i]; if (!o) continue; if (cal.titular[i] === o) casos.push({ f: F(i), t: `Turno ${o}: guardia el ${corta(F(i))}, en sus días de descanso` }); const r = cal.refuerzo[i]; if (r && refuerzoDe(r) === o) casos.push({ f: F(i), t: `${r}: refuerzo el ${corta(F(i))}, en los días de descanso de su turno` }); }
      add('bloque-descanso', 'equidad', 'En sus 6 días de descanso del bloque, el turno no trabaja ni refuerza', 'Así es en el de 2026', casos, 'Los días de descanso de cada bloque están libres');
      casos = []; for (let i = t14.base; i < t14.base + 336; i++) if (cal.titular[i] !== t14.esqueleto[i]) casos.push({ f: F(i), t: `${corta(F(i))}: trabaja el ${cal.titular[i]}; por el orden de los bloques tocaría el ${t14.esqueleto[i]}` });
      add('bloque-orden', 'equidad', 'Los bloques siguen el orden del servicio', 'Así es en el de 2026: cada día trabaja, de los cinco turnos que no están fuera, el que más tiempo lleva sin guardia', casos, 'Los 336 días de los bloques siguen el orden');
    }

    /* Equidad */
    const ini = [], fin = []; // días negros de cada Navidad
    casos = [];
    for (const b of atras) for (const x of cal.negros) { const a = (b.negros || []).find(q => q.f.slice(5) === x.f.slice(5)); if (a && b.titular[idx(a.f)] === cal.titular[idx(x.f)]) casos.push({ f: x.f, t: `${x.n}: el turno ${cal.titular[idx(x.f)]} ya lo hizo en ${b.anyo}` }); }
    add('negro-repetido', 'equidad', 'Ningún turno repite el mismo día negro en dos años', 'Criterios de reparto del servicio', casos, ant ? (atras.length > 1 ? 'Ninguno coincide con los dos años anteriores' : `Ninguno coincide con ${y - 1}`) : 'Sin año anterior con que comparar');

    casos = [];
    if (ant) for (const x of ant.negros) if (x.f.slice(5, 7) === '12') ini.push([ant.titular[idx(x.f)], x, ant.refuerzo[idx(x.f)] || '']); // turno titular, día y persona de refuerzo (si se permiten en Reglas)
    for (const x of cal.negros) { const m = x.f.slice(5, 7); const e = [cal.titular[idx(x.f)], x, cal.refuerzo[idx(x.f)] || '']; if (m === '01') ini.push(e); if (m === '12') fin.push(e); }
    for (const [L, txt] of [[ini, `Navidad ${y - 1}-${y}`], [fin, `Navidad ${y}`]]) for (const t of TURNOS) { const q = L.filter(e => e[0] === t); if (q.length > 1 && (L === fin || q.some(e => +e[1].f.slice(0, 4) === y))) casos.push({ f: q[q.length - 1][1].f, t: `${txt}: el turno ${t} hace ${q.map(e => e[1].n + ' (' + corta(e[1].f) + ')').join(' y ')}` });
      else for (const r of new Set(L.filter(e => e[2] && refuerzoDe(e[2]) === t).map(e => e[2]))) { const h = L.filter(e => e[0] === t || e[2] === r); if (h.length > 1 && (L === fin || h.some(e => +e[1].f.slice(0, 4) === y))) casos.push({ f: h[h.length - 1][1].f, t: `${txt}: ${r} trabaja ${h.map(e => e[1].n + ' (' + corta(e[1].f) + (e[2] === r ? ', de refuerzo' : '') + ')').join(' y ')}` }); } }
    add('navidad-doble', 'norma', 'Ningún turno hace dos días negros en la misma Navidad', 'Indicación del usuario, 25/12/2026: es norma (antes, criterio de reparto). Navidad va del 23 de diciembre al 8 de enero: Nochebuena, Navidad, Nochevieja, Año Nuevo y Reyes', casos, 'Cada turno, como mucho uno');

    const historia = prev.concat([cal]), Ap = memo.ap || (memo.ap = acumulado(prev)), Ah = acumulado([cal]), Ac = Object.fromEntries(TURNOS.map(t => [t, Object.fromEntries(Object.keys(Ap[t]).map(k => [k, Ap[t][k] + Ah[t][k]]))])), an = TURNOS.map(t => Ac[t].negros), txtAc = k => TURNOS.map(t => t + ' ' + Ac[t][k]).join(' · ');
    casos = rango(an) > 1 ? [{ t: `Suma de ${historia.length === 1 ? 'un año' : historia.length + ' años'}: ${txtAc('negros')}` }] : [];
    add('negros-acumulado', 'equidad', 'Días negros acumulados equilibrados', 'Criterios de reparto del servicio', casos, txtAc('negros'));

    casos = []; const detalleVac = [];
    for (const v of cal.vacaciones) {
      const i = idx(v.ini), t = v.turno; if (tit(i - 1) === t) casos.push({ f: v.ini, t: `Turno ${t}: sale de guardia el mismo día ${corta(v.ini)} que empieza vacaciones (pierde 8 h)` });
      const r = ref(i - 1); if (refuerzoDe(r) === t) casos.push({ f: v.ini, t: `${r}: sale de refuerzo el mismo día ${corta(v.ini)} que empieza vacaciones` });
      let a = i - 1, b = idx(v.fin) + 1; while (a > -40 && tit(a) !== undefined && tit(a) !== t) a--; while (b < n && cal.titular[b] !== t) b++;
      detalleVac.push({ turno: t, ini: v.ini, fin: v.fin, dias: idx(v.fin) - i + 1, libres: b < n && tit(a) === t ? b - a - 1 : null });
    }
    add('vispera-vacaciones', 'equidad', 'Día anterior a las vacaciones libre', 'Incidencia de UGT y criterios de reparto', casos, `Los ${cal.vacaciones.length} periodos empiezan con el día anterior libre`);

    const vd = TURNOS.map(t => C.turnos[t].vacDias); casos = rango(vd) ? [{ t: 'Días naturales por turno: ' + TURNOS.map((t, k) => t + ' ' + vd[k]).join(' · ') }] : [];
    add('vac-iguales', 'equidad', 'Mismos días de vacaciones en todos los turnos', 'Criterios de reparto del servicio', casos, `${vd[0]} días naturales cada turno`);

    casos = []; const faltoAnt = new Set(); if (ant) { const q = (memo.ca = memo.ca || contadores(ant)).sub; for (const k in q) if (q[k].cuatr.some(v => !v)) faltoAnt.add(k); }
    for (const p of personas) { const c = p.r.cuatr; c.forEach((k, q) => { if (p.r.dias.length && !k) casos.push({ s: p.s, t: `${p.s}: sin refuerzo ${['de enero a abril', 'de mayo a agosto', 'de septiembre a diciembre'][q]}${faltoAnt.has(p.s) ? ` (ya le faltó un cuatrimestre en ${y - 1})` : ''}` }); }); }
    /* Si mayo-agosto se lleva más de lo que toca, a los otros dos cuatrimestres no les llega para las 90 personas: ese hueco no se puede evitar. */
    const totR = cal.refuerzo.filter(Boolean).length, q2 = cal.refuerzo.filter((r, i) => r && Math.floor(mesDe(y, i) / 4) === 1).length, minimo = Math.max(0, 2 * personas.length - (totR - q2));
    add('ref-cuatrimestre', 'equidad', 'Refuerzos repartidos por cuatrimestres', 'Criterio de esta revisión, a partir del art. 8.2.a («equitativamente a lo largo del año»)', casos, 'Todos los subíndices tienen refuerzo en los tres cuatrimestres');
    const repiten = casos.filter(k => faltoAnt.has(k.s)).map(k => k.s);
    if (casos.length && casos.length <= minimo && !repiten.length) Object.assign(res[res.length - 1], { estado: 'ok', resumen: `${casos.length} personas pasan un cuatrimestre sin refuerzo. Es el mínimo posible si se cubre toda la temporada forestal${ant ? `, y a ninguna le pasó en ${y - 1}` : ''}` });
    else if (casos.length && casos.length <= minimo) res[res.length - 1].resumen = `Son los mínimos (${casos.length}), pero ${repiten.length} ya se quedaron sin uno en ${y - 1}: ${repiten.join(', ')}`;
    else if (casos.length) res[res.length - 1].resumen = `${casos.length} casos; el mínimo posible es ${minimo}`;

    casos = []; let minSep = 999; for (const p of personas) { const u = ant ? ant.refuerzo.lastIndexOf(p.s) : -1, L = (u >= 0 ? [u - nAnt] : []).concat(p.r.dias); // el último refuerzo del año anterior también cuenta
      for (let k = 1; k < L.length; k++) { const s = L[k] - L[k - 1]; minSep = Math.min(minSep, s); if (s < R.separacionRefuerzos) casos.push({ f: F(L[k]), t: `${p.s}: refuerzos con ${s} días de diferencia (${corta(F(L[k - 1]))} y ${corta(F(L[k]))})` }); } }
    add('ref-separacion', 'equidad', `Refuerzos de una misma persona separados ${R.separacionRefuerzos} días o más`, 'Criterio de esta revisión, a partir del art. 8.2.a', casos, `Separación mínima: ${minSep} días`);

    const rj = personas.map(p => p.r.rojos); casos = [];
    if (rango(rj) > 1) for (const p of personas) if (p.r.rojos >= Math.min(...rj) + 2) casos.push({ t: `${p.s}: ${p.r.rojos} de ${p.r.dias.length} refuerzos en fin de semana o festivo` });
    add('ref-rojos', 'equidad', 'Refuerzos en fin de semana o festivo, iguales para todos', 'Incidencia de UGT, casos A12 y F22', casos, `Entre ${Math.min(...rj)} y ${Math.max(...rj)} por persona`, `${rj.filter(k => !k).length} subíndices sin ninguno`);

    const ar = TURNOS.map(t => Ac[t].rojos); casos = rango(ar) > 2 ? [{ t: `Suma de ${historia.length === 1 ? 'un año' : historia.length + ' años'}: ${txtAc('rojos')}` }] : [];
    add('rojos-acumulado', 'equidad', 'Días rojos acumulados equilibrados (sábados, domingos, festivos y días negros)', 'Criterios de reparto del servicio', casos, txtAc('rojos'));

    casos = []; for (const [k, nom] of [['sabados', 'Sábados'], ['domingos', 'Domingos']]) { const v = TURNOS.map(t => C.turnos[t][k]); if (rango(v) > 2) casos.push({ t: nom + ': ' + TURNOS.map((t, q) => t + ' ' + v[q]).join(' · ') }); }
    add('finde', 'equidad', 'Sábados y domingos del año repartidos', 'Pendiente de comprobación (UGT)', casos, 'Diferencia máxima de 2 entre turnos');

    casos = []; for (const b of atras) for (const x of cal.festivos.concat(cal.senalados || [])) { if (P.negro[idx(x.f)]) continue; const a = b.festivos.concat(b.senalados || []).find(q => q.n === x.n); if (a && b.titular[idx(a.f)] === cal.titular[idx(x.f)]) casos.push({ f: x.f, t: `${x.n}: el turno ${cal.titular[idx(x.f)]} ya lo hizo en ${b.anyo}` }); }
    add('festivo-repetido', 'equidad', 'Los demás festivos tampoco se repiten en dos años', 'Criterios de reparto del servicio', casos, 'Rotan todos');

    casos = []; for (const b of atras) { const dA = ['19', '20'].map(d => [d, b.titular[idx(`${b.anyo}-03-${d}`)]]), cuando = L => `${L.map(q => q[0] + '/03').join(' y el ')} en ${b.anyo}`; for (const d of ['19', '20']) { const f = `${y}-03-${d}`, t = cal.titular[idx(f)], a = dA.filter(q => q[1] === t); if (a.length) casos.push({ f, t: `${d === '19' ? 'Cremà (19/03)' : 'Día siguiente a la cremà (20/03)'}: el turno ${t} ya trabajó el ${cuando(a)}` }); const r = refuerzoDe(cal.refuerzo[idx(f)]), z = dA.filter(q => q[1] === r); if (r && z.length) casos.push({ f, t: `${cal.refuerzo[idx(f)]} refuerza el ${d}/03 y su turno ya trabajó el ${cuando(z)}` }); } }
    add('crema', 'equidad', 'La cremà y el día siguiente no se repiten en dos años', 'Regla del servicio', casos, ant ? `19 y 20 de marzo: turnos ${['19', '20'].map(d => cal.titular[idx(`${y}-03-${d}`)]).join(' y ')}. ${atras.map(b => `En ${b.anyo} fueron ${['19', '20'].map(d => b.titular[idx(`${b.anyo}-03-${d}`)]).join(' y ')}`).join('; ')}` : 'Sin año anterior con que comparar');

    /* Parejas: Nochebuena y Navidad; Año Nuevo y Nochevieja. Quien hace uno no hace el otro en los años siguientes que diga reglas.parejasAnyos: 2 de serie, 1, o 0 (desactivada). El mismo día ya lo mira negro-repetido. */
    const nPar = aniosPareja(R); casos = []; for (const b of atras.slice(0, nPar)) for (const [d1, d2, n1, n2] of PAREJAS) for (const [d, o, nd, no] of [[d1, d2, n1, n2], [d2, d1, n2, n1]]) { const f = `${y}-${d}`, t = cal.titular[idx(f)], antes = b.titular[idx(`${b.anyo}-${o}`)]; if (t && t === antes) casos.push({ f, t: `${nd} (${corta(f)}): el turno ${t} hizo ${no} en ${b.anyo}` }); const r = cal.refuerzo[idx(f)], z = refuerzoDe(r); if (z && [d, o].some(m => b.titular[idx(`${b.anyo}-${m}`)] === z)) casos.push({ f, t: `${r} refuerza ${nd} y su turno hizo ${[d, o].filter(m => b.titular[idx(`${b.anyo}-${m}`)] === z).map(m => m === d ? nd : no).join(' y ')} en ${b.anyo}` }); }
    add('pareja', 'preferencia', 'Nochebuena y Navidad, Año Nuevo y Nochevieja van por parejas', 'Preferencia pedida el 21/12/2026. Se elige en «Reglas»: 2 años (de serie), 1 o desactivada', casos, !nPar ? 'Desactivada en «Reglas»' : ant ? `Quien hizo uno de los dos no hace el otro en ${nPar === 1 ? 'el año siguiente' : 'los dos años siguientes'}` : 'Sin año anterior con que comparar');

    casos = []; const g = Object.fromEntries(TURNOS.map(t => [t, []])); let menor = 99;
    for (let i = -30; i < n; i++) { const t = tit(i); if (!g[t]) continue; const L = g[t]; if (L.length && i >= 0) { const s = i - L[L.length - 1]; menor = Math.min(menor, s); if (s < 4) casos.push({ f: F(i), t: `Turno ${t}: vuelve a los ${s} días (${corta(F(L[L.length - 1]))} y ${corta(F(i))}), ${(s - 1) * 24} h de descanso` }); } L.push(i); }
    add('ritmo', 'equidad', 'Ritmo ordinario: al menos 72 h entre guardias de turno', 'Criterio de esta revisión, a partir del art. 8.2.a («ritmo de turno ordinario»)', casos, `Descanso mínimo entre titulares: ${(menor - 1) * 24} h`);

    let r24 = 0, tot = 0; for (const p of personas) { r24 += p.r.r24; tot += p.r.dias.length; }
    const mx = Math.max(...personas.map(p => p.r.r24));
    casos = r24 > tot * .6 ? [{ t: `${r24} de ${tot} refuerzos (${Math.round(100 * r24 / tot)} %) dejan 24 h de descanso o menos con una guardia ordinaria` }] : [];
    add('ref-descanso32', 'equidad', `Refuerzos con ${R.descansoSemanalH} h o más de descanso antes y después`, 'Pendiente de confirmar: el servicio lo procura, con excepciones', casos, `${tot - r24} de ${tot} con 48 h o más; ninguna persona tiene más de ${mx} con 24 h`);

    casos = []; for (const v of cal.vacaciones) { const a = idx(v.ini), b = idx(v.fin); for (const j of [a - 2, a - 1, b + 1, b + 2]) if (j < n && refuerzoDe(ref(j)) === v.turno) casos.push({ f: F(j), t: `${ref(j)}: refuerzo el ${corta(F(j))}, a dos días o menos de sus vacaciones (${corta(v.ini)} a ${corta(v.fin)})` }); }
    add('ref-vacaciones', 'equidad', 'Ningún refuerzo a dos días o menos de las vacaciones', 'Así era en el primer firmado de 2027 (Decreto 1770)', casos, 'Todas las vacaciones quedan despejadas');

    casos = []; for (let i = 0; i < n; i++) { if (TEMPORADA.includes(mesDe(y, i)) && !cal.refuerzo[i]) casos.push({ f: F(i), t: `El ${corta(F(i))} no hay refuerzo y es temporada forestal` }); }
    add('ref-temporada', 'equidad', 'Refuerzo todos los días de mayo a septiembre', 'Temporada forestal. Así es en los firmados de 2026 y 2027', casos, '153 días cubiertos');

    casos = []; for (const t of TURNOS) { let u = -99, k = 0; for (let i = ant ? -14 : 0; i < n; i++) { if (tit(i) !== t || semana(y, i) < 5) continue; const w = Math.floor((i + semana(y, 0)) / 7); if (w === u) continue; k = w === u + 1 ? k + 1 : 1; u = w; if (k === 3 && i >= 0) casos.push({ f: F(i), t: `Turno ${t}: tercer fin de semana seguido de guardia` }); } }
    add('findes-seguidos', 'equidad', 'Ningún turno trabaja tres fines de semana seguidos', 'Revisión independiente', casos, 'Como mucho, dos seguidos');

    const o60 = TURNOS.filter(t => C.turnos[t].titulares === Math.min(...TURNOS.map(q => C.turnos[q].titulares)));
    casos = []; if (ant && o60.length === 1) { const a = (memo.ca = memo.ca || contadores(ant)).turnos, o = TURNOS.filter(t => a[t].titulares === Math.min(...TURNOS.map(q => a[q].titulares))); if (o.length === 1 && o[0] === o60[0]) casos.push({ t: `El turno ${o60[0]} vuelve a tener una guardia ordinaria menos y un refuerzo más` }); }
    add('turno-corto', 'equidad', 'Rota el turno con una guardia ordinaria menos', 'Criterios de reparto del servicio', casos, o60.length === 1 ? `Este año es el ${o60[0]}` : 'Todos iguales');

    const fallan = res.filter(r => r.estado === 'falla').length, avisan = res.filter(r => r.estado === 'aviso').length;
    return { reglas: res, contadores: C, acumulado: Ac, anyos: historia.map(c => c.anyo).sort(), vacaciones: detalleVac, resumen: { fallan, avisan, ok: res.length - fallan - avisan, total: res.length, r24, refuerzos: tot } };
  }

  /* ---------- generador ---------- */
  function azar(semilla) { let a = semilla >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const PESOS = { rojosAcumulados: 14, findes: 5, festivos: 5, repetirFestivo: 25, ritmo: 1, vispera: 400, descansoCorto: 6, refRojos: 60, refCuatr: 80, refSeparacion: 1, cambio: 0, hueco: 700, huecos: 4, meses: 14, findesSeguidos: 60, diasSemana: 1 };

  /* Reparto de los días negros: prueba todas las combinaciones y las ordena por justicia. */
  function repartirNegros(cfg, prev, acumular, parecido, conVispera = false) {
    const y = cfg.anyo, P = preparar(Object.assign({ titular: '', refuerzo: [] }, cfg)), ant = prev.find(c => c.anyo === y - 1), ant2 = ant && prev.find(c => c.anyo === y - 2), nA = ant ? diasAnyo(y - 1) : 0;
    const dias = cfg.negros.map(x => idx(x.f)), base = acumular ? acumulado(prev) : null, sol = [];
    const ult = {}; if (ant) for (const t of TURNOS) ult[t] = ant.titular.lastIndexOf(t) - nA;
    const navA = ant ? ant.negros.filter(x => x.f.slice(5, 7) === '12').map(x => ant.titular[idx(x.f)]) : [];
    const fijo = {}; (cfg.fijos || []).forEach(f => fijo[idx(f.f)] = f.turno);
    (function rec(k, asig) {
      if (k === dias.length) {
        const nav0 = navA.concat(asig.filter((_, j) => mesDe(y, dias[j]) === 0)), nav1 = asig.filter((_, j) => mesDe(y, dias[j]) === 11);
        const dob = L => L.length - new Set(L).size, excI = Math.max(0, nav0.length - 6), excF = Math.max(0, nav1.length - 6);
        const tot = TURNOS.map(t => (base ? base[t].negros : 0) + asig.filter(q => q === t).length), med = tot.reduce((a, b) => a + b) / 6;
        let c = 1e6 * (Math.max(0, dob(nav0) - excI) + Math.max(0, dob(nav1) - excF)) + 100 * tot.reduce((s, q) => s + (q - med) * (q - med), 0); /* Navidad doble: norma desde el 25/12/2026, pesa más que todo lo demás */
        if (conVispera) asig.forEach((q, j) => { if (dias[j] + 1 < P.n && P.vac[q][dias[j] + 1]) c += 400; if (ant) { const a = ant.negros.find(z => z.f.slice(5) === cfg.negros[j].f.slice(5)); if (a && ant.titular[idx(a.f)] === q) c += 2000; if (dias[j] - ult[q] < 4) c += 2000; } });
        for (const t of TURNOS) { const m = asig.filter(q => q === t).length; if (m > 1) c += 15 * (m - 1); // si dobla, separados
          if (m > 1) { const d = dias.filter((_, j) => asig[j] === t); for (let j = 1; j < d.length; j++) if (d[j] - d[j - 1] < 60) c += 500; } }
        cfg.negros.forEach((x, j) => { const md = x.f.slice(5); for (const b of [ant, ant2]) if (b) { if ((md === '12-24' || md === '12-25') && aniosPareja(cfg.reglas) > (b === ant ? 0 : 1) && b.negros.some(q => /12-2[45]$/.test(q.f) && b.titular[idx(q.f)] === asig[j])) c += b === ant ? 12 : 8; if (b === ant2 && b.negros.some(q => q.f.slice(5) === md && b.titular[idx(q.f)] === asig[j])) c += 90; } });
        const cremaDos = [ant, ant2].filter(Boolean).flatMap(b => ['19', '20'].map(d => b.titular[idx(`${b.anyo}-03-${d}`)]));
        if (ant) cfg.negros.forEach((x, j) => { if (x.f.slice(5) === '03-19' && cremaDos.includes(asig[j])) c += 60; });
        if (parecido) c += 2 * asig.filter((q, j) => parecido.titular[dias[j]] !== q).length;
        sol.push({ c, asig: asig.slice() }); return;
      }
      const i = dias[k], x = cfg.negros[k];
      for (const t of TURNOS) {
        if (fijo[i] && fijo[i] !== t) continue;
        if (P.vac[t][i]) continue; if (i + 1 < P.n && P.vac[t][i + 1] && !fijo[i] && !conVispera) continue; // víspera de vacaciones (con conVispera, solo un coste)
        if (k && dias[k - 1] === i - 1 && asig[k - 1] === t) continue;
        if (ant) { const a = ant.negros.find(q => q.f.slice(5) === x.f.slice(5)); if (a && ant.titular[idx(a.f)] === t && !fijo[i] && !conVispera) continue; if (i - ult[t] < (conVispera ? 2 : 4)) continue; /* con conVispera, repetir el día y volver a los 2-3 días son avisos: antes eso que una Navidad doble */ if (i === 0 && refuerzoDe(ant.refuerzo[nA - 1]) === t) continue; if (i < 6 && sinDescansoEnlace(ant, t, i)) continue; }
        let mal = false; for (let j = 0; j < k; j++) if (asig[j] === t && i - dias[j] < 4) mal = true; if (mal) continue;
        asig.push(t); rec(k + 1, asig); asig.pop();
      }
    })(0, []);
    return sol.sort((a, b) => a.c - b.c);
  }

  /* Mira varios años a la vez para que los días negros y la cremà roten sin quedarse sin salida.
     vac: vacaciones de este año (fijas), o null para elegir también a qué puesto pasa cada turno, sin repetir puesto en seis años.
     Devuelve quién hace cada día negro y el 20 de marzo de este año, y las vacaciones. */
  function planificar(y, vac, prev, op = {}) {
    const MD = ['01-01', '01-06', '03-19', '12-24', '12-25', '12-31'], ant = prev.find(c => c.anyo === y - 1), ant2 = ant && prev.find(c => c.anyo === y - 2), nA = ant ? diasAnyo(y - 1) : 0, H = op.horizonte || 4, ancho = op.ancho || 24;
    const deCal = c => c ? MD.concat('03-20').map(m => TURNOS.indexOf(c.titular[idx(c.anyo + '-' + m)])) : null, base = acumulado(op.acumular === false ? [] : prev), raizVac = vac ? { anyo: y, vacaciones: vac } : ant || null; if (!raizVac) throw new Error('Hacen falta unas vacaciones de partida.');
    /* Vacaciones y días posibles de cada año según cuántos puestos se haya avanzado. */
    const cache = {}, vacDe = (Y, of) => { const k = Y + '|' + of; if (cache[k]) return cache[k]; const aj = vac && Y === y ? { vacaciones: vac, cambios: [] } : ajustarVacaciones(vacacionesRotadas(raizVac, Y, of), Y, Y === y ? ant : null), v = aj.vacaciones, V = preparar({ anyo: Y, vacaciones: v, titular: '', refuerzo: [] }).vac, D = MD.concat('03-20').map(m => idx(Y + '-' + m));
      const libre = D.map(i => TURNOS.map(t => !V[t][i] && (op.conVispera || !(i + 1 < V[t].length && V[t][i + 1])))), visp = D.map(i => TURNOS.map(t => !!(op.conVispera && i + 1 < V[t].length && V[t][i + 1]))); if (Y === y && ant) for (let q = 0; q < 2; q++) TURNOS.forEach((t, z) => { const u = ant.titular.lastIndexOf(t) - nA; if (D[q] - u < 4 || !D[q] && refuerzoDe(ant.refuerzo[nA - 1]) === t || D[q] < 6 && sinDescansoEnlace(ant, t, D[q])) libre[q][z] = false; }); return cache[k] = { v, libre, visp, cambios: aj.cambios }; };
    /* Puestos que ya ha ocupado en años anteriores, para no repetirlos. */
    const vistos = [0]; if (ant && !vac) for (const c of prev) { if (c === ant) continue; const k = [1, 2, 3, 4, 5].find(o => { const r = vacacionesRotadas(ant, c.anyo, o), cerca = c.vacaciones.filter(v => r.some(w => w.turno === v.turno && Math.abs(idx(w.ini) - idx(v.ini)) <= 3)).length; return cerca >= .7 * c.vacaciones.length; }); if (k !== undefined) vistos.push(k); }
    /* Días negros por año. El equilibrio se mide como la revisión: el año y hasta cinco anteriores. */
    const cuenta = c => TURNOS.map(t => MD.filter(m => c.titular[idx(c.anyo + '-' + m)] === t).length), ys0 = op.acumular === false ? [] : prev.filter(c => c.anyo < y && c.titular).sort((u, v) => u.anyo - v.anyo).slice(-5).map(cuenta);
    void base; let haz = [{ c: 0, h: [deCal(ant2), deCal(ant)], ys: ys0, of: 0, us: vistos.slice(0, 5), primero: null }];
    for (let k = 0; k < H; k++) {
      const Y = y + k, sig = []; let techo = Infinity;
      for (const e of haz) for (const salto of vac && !k ? [0] : op.sinPuesto ? [0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5]) {
        const of = (e.of + salto) % 6, rep = salto && !op.sinPuesto && e.us.includes(of) ? 260 : 0, V = vacDe(Y, of), libre = V.libre, visp = V.visp, [b2, b1] = e.h, a = [], c0 = e.c + rep + (salto > 1 ? 15 : 0); if (c0 > techo) continue;
        const PAR = { 0: [0, 5], 5: [0, 5], 3: [3, 4], 4: [3, 4] }, nP = op.sinPares ? 0 : aniosPareja(op.reglas), kP = nP ? 1 : 0, kP2 = nP > 1 ? 1 : 0, fijoC = (q, t) => (b1 && b1[q] === t ? 2600 : 0) + (b2 && b2[q] === t ? 2200 : 0) + (PAR[q] ? (b1 && PAR[q].some(r => r !== q && b1[r] === t) ? 1500 * kP : 0) + (b2 && PAR[q].some(r => r !== q && b2[r] === t) ? 1200 * kP2 : 0) : 0), cre = t => (b1 && (b1[2] === t || b1[6] === t) ? 2900 : 0) + (b2 && (b2[2] === t || b2[6] === t) ? 2500 : 0);
        const ven = e.ys.slice(-5), tot = TURNOS.map((t, z) => ven.reduce((p, r) => p + r[z], 0)), corte = () => Math.min(techo, c0 + 6000);
        (function rec(q, c) {
          if (c > corte()) return;
          if (q === 6) { const med = tot.reduce((p, r) => p + r) / 6, rg = Math.max(...tot) - Math.min(...tot); c += 60 * tot.reduce((p, r) => p + (r - med) * (r - med), 0) + 3000 * Math.max(0, rg - 1);
            let m = null; for (let t = 0; t < 6; t++) if (t !== a[2] && libre[6][t]) { const z = cre(t) + (visp[6][t] ? 2000 : 0); if (!m || z < m.z) m = { z, t }; } if (!m || c + m.z > corte()) return; const h = a.concat(m.t); sig.push({ c: c + m.z, h: [b1, h], ys: [...ven, TURNOS.map((t, z) => a.filter(x => x === z).length)].slice(-5), of, us: [...e.us.slice(-4), of], primero: e.primero || { h, of }, segundo: e.primero ? e.segundo || h : null });
            if (sig.length > 40 * ancho) { sig.sort((p, r) => p.c - r.c); sig.length = 8 * ancho; techo = sig[sig.length - 1].c; } return; }
          for (let t = 0; t < 6; t++) { if (!libre[q][t]) continue; let x = fijoC(q, t) + (visp[q][t] ? 2000 : 0); if (q === 2) x += cre(t); if (q < 2 && b1 && (b1[3] === t || b1[4] === t || b1[5] === t)) continue; /* dos días negros en la misma Navidad: norma desde el 25/12/2026 */ for (let j = 0; j < q; j++) if (a[j] === t) x += q < 2 || j > 2 ? 3000 : q === 2 ? 60 : 30; if (x >= 3000) continue; a.push(t); tot[t]++; rec(q + 1, c + x); a.pop(); tot[t]--; }
        })(0, c0); }
      sig.sort((p, q) => p.c - q.c); const visto = new Set(); haz = []; for (const e of sig) { const z = e.h[1].join('') + (e.h[0] || []).join('') + '|' + e.of + '|' + e.primero.h.join('') + e.primero.of; if (visto.has(z)) continue; visto.add(z); haz.push(e); if (haz.length >= ancho) break; }
      if (!haz.length) throw new Error(`No hay reparto posible de los días negros de ${Y} con esas vacaciones.`);
    }
    const g = haz[0].primero, s2 = haz[0].segundo; return { siguiente: s2 ? [TURNOS[s2[0]], TURNOS[s2[1]]] : null, coste: haz[0].c, salto: g.of, vacaciones: vacDe(y, g.of).v, cambios: vacDe(y, g.of).cambios, fijos: MD.concat('03-20').map((m, q) => ({ f: y + '-' + m, turno: TURNOS[g.h[q]] })) };
  }

  /* Si no hay reparto sin hacer guardia la víspera de vacaciones, se admite como coste: antes eso que dos días negros en la misma Navidad, que es norma. */
  function planificarSeguro(y, vac, prev, op = {}) { try { return planificar(y, vac, prev, op); } catch (e) { return planificar(y, vac, prev, { ...op, conVispera: true }); } }

  /* ¿Lo que pasó en los años anteriores impide repartir bien los días negros de este, con las vacaciones en cualquiera de los seis puestos? Prueba todas las combinaciones de un solo año. */
  const PAREJAS = [['12-24', '12-25', 'Nochebuena', 'Navidad'], ['01-01', '12-31', 'Año Nuevo', 'Nochevieja']];
  /* Cuántos años mira la regla de parejas: 0, 1 o 2 (de serie). */
  function aniosPareja(R) { const v = R ? R.parejasAnyos : undefined; return v === 0 || v === 1 ? v : 2; } // cualquier otro valor: 2, lo de serie
  const NEGRAS = ['negro-repetido', 'navidad-doble', 'negros-acumulado', 'crema'];
  /* Devuelve 'siempre' si no hay salida en ningún puesto de vacaciones, 'vacaciones' si no la hay con las vacaciones dadas,
     'parejas' si la hay, pero solo saltándose la regla de parejas (Nochebuena-Navidad, Nochevieja-Año Nuevo), o false. */
  function negrosForzados(y, prev, vac, reglas) { if (!prev.some(c => c.anyo === y - 1)) return false; const f = (v, pares) => { try { return planificarSeguro(y, v, prev, { horizonte: 1, ancho: 400, sinPuesto: true, sinPares: !pares, reglas }).coste >= 600; } catch (e) { return true; } }; return f(null) ? 'siempre' : vac && f(vac) ? 'vacaciones' : aniosPareja(reglas) && f(vac || null, true) ? 'parejas' : false; }

  /* Tipo de 2026: bloques de 14 días de jueves a miércoles desde la semana del 12 al 18 de enero (24 bloques, 336 días). En cada bloque un turno está fuera:
     6 días de descanso y 8 de vacaciones. Cada día trabaja, de los cinco que quedan, el que más tiempo lleva sin guardia. En Navidad trabajan los seis. */
  function inicioBloques(y) { let a = idx(y + '-01-18'); while (semana(y, a) !== 3) a--; return a; }
  function esqueleto14(y, X, op = {}) {
    const base = op.base ?? inicioBloques(y), conFallas = op.fallas !== false;
    const n = diasAnyo(y), titular = new Array(n).fill(null), fuera = new Array(n).fill(null), descanso = new Array(n).fill(null), enVac = new Array(n).fill(null), ult = {}, f19 = idx(y + '-03-19');
    /* Vacaciones: los 8 últimos días del bloque. Si así cogen el 19 o el 20 de marzo, se adelantan lo justo para dejarlos libres, como hizo el servicio en 2026. */
    const vacaciones = [], descansos = [];
    for (let k = 0; k < 24; k++) { const b = base + 14 * k; let s = 6; if (op.vacaciones) s = idx(op.vacaciones[k].ini) - b; else if (conFallas) { while (s > -3 && s + 7 >= f19 - b && s <= f19 + 1 - b) s--; if (s < -2) s = 6; }
      for (let i = b + s; i <= b + s + 7; i++) enVac[i] = X[k % 6]; vacaciones.push({ turno: X[k % 6], ini: fecha(y, b + s), fin: fecha(y, b + s + 7) });
      const L = []; for (let i = b; i < b + 14; i++) { fuera[i] = X[k % 6]; if (i < b + s || i > b + s + 7) { descanso[i] = X[k % 6]; L.push(i); } }
      for (let q = 0; q < L.length; q++) if (!q || L[q] !== L[q - 1] + 1) descansos.push({ turno: X[k % 6], ini: fecha(y, L[q]), fin: fecha(y, L[q]) }); else descansos[descansos.length - 1].fin = fecha(y, L[q]); } // en dos tramos si las vacaciones caen en medio
    [X[5], X[4], X[3], X[2], X[1]].forEach((t, k) => ult[t] = k - 5); ult[X[0]] = -9;
    for (let d = 0; d < 336; d++) { const i = base + d; let b = null; for (const t of TURNOS) if (t !== fuera[i] && t !== enVac[i] && (b === null || ult[t] < ult[b])) b = t; titular[i] = b; ult[b] = d; }
    return { base, fallas: conFallas, titular, fuera, descanso, vacaciones, descansos };
  }
  /* Reconoce el tipo por las vacaciones: 24 periodos de 8 días, cada 14 días, con los turnos siempre en el mismo orden. */
  function tipoCalendario(cal) {
    const v = (cal.vacaciones || []).slice().sort((a, b) => a.ini < b.ini ? -1 : 1), y = cal.anyo;
    if (v.length !== 24) return { tipo: 'mixto' };
    const X = v.slice(0, 6).map(q => q.turno); if (new Set(X).size !== 6) return { tipo: 'mixto' };
    const base = idx(v[0].ini) - 6 < 0 ? -1 : idx(v[0].ini) - 6; if (base < 0 || base + 336 > diasAnyo(y)) return { tipo: 'mixto' };
    /* Cada periodo, de 8 días, dentro de su bloque o como mucho dos días antes (el servicio puede adelantar las de Fallas). */
    for (let k = 0; k < 24; k++) { const a = idx(v[k].ini), b = base + 14 * k; if (v[k].turno !== X[k % 6] || idx(v[k].fin) - a !== 7 || a < b - 2 || a + 7 > b + 13) return { tipo: 'mixto' }; }
    const e = esqueleto14(y, X, { base, vacaciones: v }); e.fallas = !v.every((w, k) => idx(w.ini) === base + 14 * k + 6);
    return { tipo: '1-4', orden: X, base, fallas: e.fallas, fuera: e.fuera, descanso: e.descanso, esqueleto: e.titular };
  }
  /* Orden de los bloques que mejor encaja con los años anteriores: sin repetir cremà ni festivos, con el 19 de marzo para quien menos días negros lleva y sábados y domingos parejos. */
  function elegirOrden(y, prev, op = {}) {
    const atras = [y - 1, y - 2].map(a => prev.find(c => c.anyo === a)).filter(Boolean), fest = festivosPorDefecto(y).concat([{ f: y + '-03-20', n: 'Día siguiente a San José' }]), AC = acumulado(prev);
    const rojoF = new Set(fest.concat(negrosPorDefecto(y)).map(x => idx(x.f)).filter(i => semana(y, i) < 5));
    const antes = atras.find(c => c.anyo === y - 1), tAntes = antes && tipoCalendario(antes), ciclo = tAntes && tAntes.tipo === '1-4' ? tAntes.orden.join('') : null;
    const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p]));
    let mejor = null;
    for (const X of perms(TURNOS)) {
      const e = esqueleto14(y, X), t = e.titular; let c = 0;
      for (const b of atras) {
        for (const d of ['19', '20']) { const q = t[idx(`${y}-03-${d}`)]; if (q && ['19', '20'].some(z => b.titular[idx(`${b.anyo}-03-${z}`)] === q)) c += 1000; }
        for (const x of fest) { const i = idx(x.f), q = t[i]; if (!q || /-(01-01|01-06|12-2[45]|12-31)$/.test(x.f)) continue; const a = (b.festivos || []).concat(b.senalados || []).find(w => w.n === x.n); if (a && b.titular[idx(a.f)] === q) c += 100; }
      }
      const q19 = t[idx(y + '-03-19')]; if (q19) c += 20 * (AC[q19] ? AC[q19].negros : 0);
      const sa = {}, dm = {}; TURNOS.forEach(q => { sa[q] = 0; dm[q] = 0; }); for (let i = e.base; i < e.base + 336; i++) { if (semana(y, i) === 5) sa[t[i]]++; if (semana(y, i) === 6) dm[t[i]]++; }
      const va = o => { const L = Object.values(o), m = L.reduce((p, z) => p + z, 0) / L.length; return L.reduce((p, z) => p + (z - m) * (z - m), 0); }; c += 3 * (va(sa) + va(dm));
      const ro = {}; TURNOS.forEach(q => ro[q] = AC[q] ? AC[q].rojos : 0); for (let i = e.base; i < e.base + 336; i++) if (semana(y, i) >= 5 || rojoF.has(i)) ro[t[i]]++; c += 4 * va(ro); // días rojos, sumando los años anteriores
      if (ciclo && !(ciclo + ciclo).includes(X.join(''))) c += 5; // a igualdad, el mismo orden cíclico que el año anterior, como hace el servicio
      if (!mejor || c < mejor.c) mejor = { c, X };
    }
    return mejor.X;
  }
  function prepararAnyo14(y, prev, orden) {
    const X = orden || elegirOrden(y, prev), e = esqueleto14(y, X), fijos = []; for (let i = e.base; i < e.base + 336; i++) fijos.push({ f: fecha(y, i), turno: e.titular[i] });
    return { anyo: y, tipo: '1-4', orden: X, festivos: festivosPorDefecto(y), negros: negrosPorDefecto(y), senalados: [{ f: y + '-03-20', n: 'Día siguiente a San José' }], vacaciones: e.vacaciones, descansos: e.descansos, ajustes: [], fijos };
  }

  function generar(cfg, prev = [], op = {}) {
    const W = Object.assign({}, PESOS, op.pesos), R = Object.assign({}, REGLAS, cfg.reglas), rnd = azar(op.semilla || 1), avance = op.avance || (() => {});
    const P = preparar(Object.assign({ titular: '', refuerzo: [] }, cfg)), { y, n } = P, ant = prev.find(c => c.anyo === y - 1), nA = ant ? diasAnyo(y - 1) : 0;
    const acumular = cfg.acumular !== false, AC = acumular ? acumulado(prev) : acumulado([]), base = op.base || null;
    const T = TURNOS.length, sem = new Uint8Array(n), mes = new Uint8Array(n); for (let i = 0; i < n; i++) { sem[i] = semana(y, i); mes[i] = mesDe(y, i); }
    const descDe = TURNOS.map(t => { const q = new Uint8Array(n); for (const d of cfg.descansos || []) if (d.turno === t) for (let i = idx(d.ini); i <= idx(d.fin); i++) q[i] = 1; return q; }); // tipo 2026: días de descanso del bloque
    const vacDe = TURNOS.map(t => P.vac[t]), enVac = new Uint8Array(n); for (let i = 0; i < n; i++) for (let t = 0; t < T; t++) if (vacDe[t][i]) enVac[i]++;
    const obj = guardiasObjetivo(R), porTurno = Math.floor(n / T), sobra = n - porTurno * T;
    /* Turnos con una guardia ordinaria menos: los que más han trabajado hasta ahora, sin repetir el del año anterior. */
    const cuota = new Array(T).fill(porTurno + (sobra ? 1 : 0));
    if (sobra) { let cortos = T - sobra; const orden = TURNOS.map((t, k) => k).sort((a, b) => AC[TURNOS[b]].titulares - AC[TURNOS[a]].titulares || rnd() - .5);
      if (cfg.turnosCortos && cfg.turnosCortos.length === cortos) cfg.turnosCortos.forEach(t => cuota[TURNOS.indexOf(t)]--); else for (const k of orden) if (cortos) { cuota[k]--; cortos--; } }
    if (cuota.some(q => q > obj)) throw new Error(`Con ${R.jornada} h salen ${obj} guardias de cuadrante por persona, menos que las ${Math.max(...cuota)} que exige el ritmo de 6 turnos. Hace falta otro turno, compensar guardias o revisar la jornada.`);
    if (cuota.some(q => obj - q > 6)) throw new Error('Salen más de 6 refuerzos por persona: revisa la jornada.');

    const prevDia = TURNOS.map(t => ant ? ant.titular.lastIndexOf(t) - nA : -7);
    const sigUno = cfg.siguiente ? TURNOS.indexOf(cfg.siguiente[0]) : -1; // turno que el plan pone el 1 de enero del año siguiente: que llegue con 72 h libres
    const festNombre = {}, conSen = c => c.festivos.concat(c.senalados || []); conSen(cfg).forEach(x => festNombre[idx(x.f)] = x.n); const atras = [ant, ant && prev.find(c => c.anyo === y - 2)].filter(Boolean), hizo = {}; for (const b of atras) conSen(b).forEach(x => { hizo[x.n] = (hizo[x.n] || 0) | 1 << TURNOS.indexOf(b.titular[idx(x.f)]); });
    const repite = new Uint8Array(n); for (const i in festNombre) repite[i] = hizo[festNombre[i]] || 0; // turnos que ya hicieron ese festivo en los dos años anteriores
    const malEnlace = Array.from({ length: 6 }, (_, i) => TURNOS.map(t => !!ant && sinDescansoEnlace(ant, t, i))); // primeros días del año que dejarían a alguien sin descanso semanal
    const crema = idx(y + '-03-19'), cremaAntes = atras.flatMap(b => [0, 1].map(q => TURNOS.indexOf(b.titular[idx(`${b.anyo}-03-19`) + q]))); // cremà y día siguiente, dos años
    const parAntes = {}; for (const [d1, d2] of PAREJAS) { const ts = atras.slice(0, aniosPareja(R)).flatMap(b => [d1, d2].map(m => TURNOS.indexOf(b.titular[idx(`${b.anyo}-${m}`)]))); for (const m of [d1, d2]) parAntes[idx(`${y}-${m}`)] = ts; }
    /* Objetivos de rojos, sábados, domingos y festivos, contando lo ya trabajado en años anteriores. */
    const tot = { r: 0, s: 0, d: 0, f: 0 }; for (let i = 0; i < n; i++) { if (P.rojo[i]) tot.r++; if (sem[i] === 5) tot.s++; if (sem[i] === 6) tot.d++; if (sem[i] < 5 && P.rojo[i]) tot.f++; }
    const metas = (k, total) => { const s = TURNOS.reduce((a, t) => a + AC[t][k], 0) + total; return TURNOS.map(t => s / T - AC[t][k]); };
    const mR = metas('rojos', tot.r), mF = metas('festivos', tot.f), mS = TURNOS.map(() => tot.s / T), mD = TURNOS.map(() => tot.d / T);
    const baseTit = base ? Array.from(base.titular, c => TURNOS.indexOf(c)) : null;
    /* Sumas acumuladas para saber al momento cuántos días de vacaciones (propias o ajenas) hay entre dos guardias. */
    const sumaVac = vacDe.map(v => { const q = new Int16Array(n + 1); for (let i = 0; i < n; i++) q[i + 1] = q[i] + v[i]; return q; });
    const sumaOtros = vacDe.map(v => { const q = new Int16Array(n + 1); for (let i = 0; i < n; i++) q[i + 1] = q[i] + (!v[i] && enVac[i] ? 1 : 0); return q; });
    const vispera = vacDe.map(v => { const q = new Uint8Array(n); for (let i = 0; i + 1 < n; i++) if (v[i + 1] && !v[i]) q[i] = 1; return q; });

    const ds = new Int16Array(7), pa = idx(pascua(y)), ss0 = pa - 3, ss1 = pa + 8, laborables = new Float64Array(7); for (let i = 0; i < n; i++) laborables[sem[i]] += 1 / T;
    function costeTurno(tit, t) {
      ds.fill(0);
      let c = 0, u = prevDia[t], k = 0, r = 0, s = 0, d = 0, f = 0, m = 0, mk = -1, fin = -9, racha = 0, corto = false, ss = 0; const v = vacDe[t], vis = vispera[t];
      for (let i = 0; i <= n; i++) {
        if (i < n && tit[i] !== t) continue;
        const g = i - u, d0 = u + 1 > 0 ? u + 1 : 0, nv = sumaVac[t][i] - sumaVac[t][d0], otros = sumaOtros[t][i] - sumaOtros[t][d0];
        if (i < n) {
          k++; if (P.rojo[i]) r++; if (sem[i] === 5) s++; else if (sem[i] === 6) d++; else if (P.rojo[i]) f++;
          if (v[i] || i === 0 && ant && refuerzoDe(ant.refuerzo[nA - 1]) === TURNOS[t] || i < 6 && malEnlace[i][t]) c += 5000; if (vis[i]) c += W.vispera; if (repite[i] >> t & 1) c += W.repetirFestivo; if ((i === crema || i === crema + 1) && cremaAntes.includes(t)) c += W.vispera; if (baseTit && baseTit[i] !== t) c += W.cambio;
          ds[sem[i]]++; if (i >= ss0 && i <= ss1 && ++ss > 2) c += 30;
          if (sem[i] >= 5) { const w = Math.floor((i + sem[0]) / 7); if (w !== fin) { racha = w === fin + 1 ? racha + 1 : 1; fin = w; if (racha === 2) c += 2; else if (racha > 2) c += W.findesSeguidos; } }
          if (mes[i] !== mk) { mk = mes[i]; m = 0; } if (++m > 7) c += 50;
          if (nv) { if (g < 12) c += (12 - g) * (12 - g) * 9 * W.ritmo; if (nv >= 10 && g < 16) c += (16 - g) * 14 * W.ritmo; if (g > 17) c += (g - 17) * 8 * W.ritmo; }
          else { if (g <= 4) { if (corto) c += 20 * W.ritmo; corto = true; } else corto = false; c += W.ritmo * (g < 3 ? 3000 : g === 3 ? 160 : g === 4 ? 13 : g === 5 ? (otros > 1 ? 0 : 2) : g === 6 ? 0 : g === 7 ? 5 : g === 8 ? 16 : 16 + (g - 8) * 25); }
        } else { if (!nv && g > 7) c += (g - 7) * 20 * W.ritmo; if (t === sigUno && g < 4) c += 3000; }
        u = i;
      }
      const dR = r - mR[t], dF = f - mF[t], dS = s - mS[t], dD = d - mD[t], dk = k - cuota[t];
      let cd = 0; for (let q = 0; q < 5; q++) cd += (ds[q] - laborables[q]) * (ds[q] - laborables[q]) * (q === 4 ? 1.6 : .6);
      return c + cd * W.diasSemana + dk * dk * 200 + dR * dR * W.rojosAcumulados + dF * dF * W.festivos + (dS * dS + dD * dD) * W.findes;
    }

    const totalRefuerzos = cuota.reduce((a, q) => a + (obj - q) * 15, 0), diasMes = Array(12).fill(0); for (let i = 0; i < n; i++) diasMes[mes[i]]++;
    const meta = cfg.refMes || (base ? contadores(base).meses.refuerzos : refuerzosPorTemporada(y, totalRefuerzos)); if (meta.length !== 12 || meta.reduce((a, b) => a + b) !== totalRefuerzos || meta.some((q, m) => q < 0 || q > diasMes[m])) throw new Error(`Los refuerzos por mes tienen que sumar ${totalRefuerzos} y caber en cada mes.`);
    const lleno = diasMes.map((d, m) => meta[m] === d);
    /* Días de meses completos en que ningún turno podría reforzar (de guardia ese día, la víspera o el siguiente, o a dos días de sus vacaciones). */
    const puede = new Uint8Array(n); for (let i = 0; i < n; i++) for (let t = 0; t < T; t++) if (![-2, -1, 0, 1, 2].some(q => vacDe[t][i + q])) puede[i] |= 1 << t;
    const sinNadie = (tit, a, b) => { let c = 0; if (!W.hueco) return 0; for (let q = Math.max(1, a - 1); q <= Math.min(n - 2, b + 1); q++) if (lleno[mes[q]] && !(puede[q] & ~(1 << tit[q - 1] | 1 << tit[q] | 1 << tit[q + 1]))) c += 60; return c; };
    const entre = (tit, i, j) => j - i <= 3 ? sinNadie(tit, i, j) : sinNadie(tit, i, i) + sinNadie(tit, j, j);

    /* Fase 1: turnos titulares */
    let combos = repartirNegros(cfg, prev, acumular, base); if (!combos.length || combos[0].c >= 1e6) { const otra = repartirNegros(cfg, prev, acumular, base, true); if (otra.length && (!combos.length || otra[0].c < combos[0].c)) combos = otra; } // sin Navidad doble aunque haya que hacer guardia la víspera de vacaciones
    if (!combos.length) throw new Error('No hay reparto posible de los días negros con esas vacaciones y fechas.');
    const cand = combos.filter(q => q.c <= combos[0].c + 1e-6), intentos = op.intentos || 6, pasos = op.pasos || 700000; let mejor = null;
    for (let k = 0; k < intentos; k++) {
      const pule = mejor && k >= Math.ceil(intentos / 2), q = pule ? { asig: mejor.negros } : cand[Math.floor(rnd() * cand.length)], fijo = new Uint8Array(n), tit = new Int8Array(n), ult = prevDia.slice();
      cfg.negros.forEach((x, j) => { fijo[idx(x.f)] = 1; tit[idx(x.f)] = TURNOS.indexOf(q.asig[j]); });
      (cfg.fijos || []).forEach(x => { fijo[idx(x.f)] = 1; tit[idx(x.f)] = TURNOS.indexOf(x.turno); });
      for (let i = 0; i < n; i++) { if (fijo[i]) { ult[tit[i]] = i; continue; } if (pule) { tit[i] = mejor.tit[i]; continue; } if (baseTit) { tit[i] = baseTit[i]; continue; } let b = -1; for (let t = 0; t < T; t++) if (!vacDe[t][i] && (b < 0 || ult[t] < ult[b])) b = t; tit[i] = b; ult[b] = i; }
      const co = TURNOS.map((_, t) => costeTurno(tit, t)); let E = co.reduce((a, b) => a + b) + sinNadie(tit, 0, n - 1), mejorE = E, mejorT = tit.slice(), T0 = pule ? 10 : baseTit ? 12 : 60; // la segunda mitad de los intentos pule el mejor resultado
      for (let s = 0; s < pasos; s++) {
        const Tm = T0 * Math.pow(.25 / T0, s / pasos), i = Math.floor(rnd() * n); if (fijo[i]) continue;
        const a = tit[i]; let j = -1, b, dS = 0; const suerte = rnd();
        if (suerte < .3) { // desplaza un tramo: conserva el orden de los turnos y mueve uno solo
          const l = 2 + Math.floor(rnd() * 5), z = i + l; if (z >= n) continue; let pasa = true, mask = 0; for (let q = i; q <= z; q++) { if (fijo[q]) { pasa = false; break; } mask |= 1 << tit[q]; } if (!pasa) continue;
          const dir = rnd() < .5, gira = d => { if (d) { const x = tit[i]; for (let q = i; q < z; q++) tit[q] = tit[q + 1]; tit[z] = x; } else { const x = tit[z]; for (let q = z; q > i; q--) tit[q] = tit[q - 1]; tit[i] = x; } };
          let dE = -sinNadie(tit, i, z); gira(dir); dE += sinNadie(tit, i, z); const nu = []; for (let t = 0; t < T; t++) if (mask >> t & 1) { nu[t] = costeTurno(tit, t); dE += nu[t] - co[t]; }
          if (dE <= 0 || rnd() < Math.exp(-dE / Tm)) { for (let t = 0; t < T; t++) if (mask >> t & 1) co[t] = nu[t]; E += dE; if (E < mejorE - 1e-9) { mejorE = E; mejorT = tit.slice(); } } else gira(!dir);
          continue;
        }
        if (suerte < .95) { j = i + 1 + Math.floor(rnd() * (rnd() < .7 ? 3 : 12)); if (j >= n || fijo[j]) continue; b = tit[j]; if (a === b) continue; dS = -entre(tit, i, j); tit[i] = b; tit[j] = a; dS += entre(tit, i, j); }
        else { b = Math.floor(rnd() * T); if (a === b) continue; dS = -sinNadie(tit, i, i); tit[i] = b; dS += sinNadie(tit, i, i); }
        const ca = costeTurno(tit, a), cb = costeTurno(tit, b), dE = ca + cb - co[a] - co[b] + dS;
        if (dE <= 0 || rnd() < Math.exp(-dE / Tm)) { co[a] = ca; co[b] = cb; E += dE; if (E < mejorE - 1e-9) { mejorE = E; mejorT = tit.slice(); } }
        else { tit[i] = a; if (j >= 0) tit[j] = b; }
        if ((s & 65535) === 0) avance((k + s / pasos) / intentos * .6, 'Turnos ordinarios');
      }
      if (!mejor || mejorE < mejor.E) mejor = { E: mejorE, tit: mejorT, negros: q.asig };
    }

    /* Fase 2: refuerzos */
    const tit = mejor.tit;
    /* Noche de Fallas: turnos que ni están de guardia, ni entran al día siguiente, ni están de vacaciones (ni fuera, en el tipo de 2026). Si sobra alguno, primero los que menos han ido en los cinco años anteriores y los que trabajaron el 19 o el 20 el año pasado (o el anterior), que se quedaron sin ir. El que sale de guardia esa mañana no va, como hace el servicio, salvo que no quede otro (tipo de 2026). */
    const fi = idx(y + '-03-19'), fuF = prev.filter(b => b.anyo < y && b.anyo >= y - 5 && b.fallas && b.fallas.turnos), penaF = k => { const t = TURNOS[k], trab = b => ['19', '20'].some(d => b.titular[idx(`${b.anyo}-03-${d}`)] === t);
      return 3 * fuF.filter(b => b.fallas.turnos.includes(t)).length - (atras[0] && trab(atras[0]) ? 2 : 0) - (atras[1] && trab(atras[1]) ? 1 : 0) + (tit[fi - 1] === k ? 100 : 0); };
    const fturnos = TURNOS.map((t, k) => k).filter(k => k !== tit[fi] && k !== tit[fi + 1] && !P.vac[TURNOS[k]][fi] && !descDe[k][fi]).sort((a, b) => penaF(a) - penaF(b) || a - b).slice(0, 3).sort().map(k => TURNOS[k]);
    const subs = [], turnoSub = []; TURNOS.forEach((t, k) => subindices(t).forEach(s => { subs.push(s); turnoSub.push(k); }));
    const NS = subs.length, apto = []; // coste de poner un refuerzo del turno t el día i
    for (let t = 0; t < T; t++) { const w = new Float64Array(n); for (let i = 0; i < n; i++) {
      const g = j => j >= 0 ? (j < n ? tit[j] === t : false) : ant ? ant.titular[nA + j] === TURNOS[t] : false;
      if (vacDe[t][i] || descDe[t][i] || g(i) || g(i - 1) || g(i + 1)) w[i] = 5000; else if (i === fi || i === fi + 1) w[i] = 5000; else if (P.negro[i] && !R.refNegros) w[i] = 5000; else if (P.negro[i] || (i === crema || i === crema + 1) && cremaAntes.includes(t) || parAntes[i] && parAntes[i].includes(t)) w[i] = 300; else if (vispera[t][i]) w[i] = W.vispera; else if ([-2, -1, 1, 2].some(q => vacDe[t][i + q])) w[i] = 200; else if (g(i - 2) || g(i + 2)) w[i] = 1;
      if (w[i] < 5000) for (let a = i - 6; a <= i; a++) { let k = 0, ok = false; for (let j = a; j < a + 7; j++) { k = j === i || g(j) || j === fi && fturnos.includes(TURNOS[t]) ? 0 : k + 1; if (k > 1) ok = true; } if (!ok) { w[i] = 5000; break; } } } apto.push(w); }
    const baseRef = base ? base.refuerzo.map(r => r ? subs.indexOf(r) : -1) : null;
    const cuatr = i => Math.floor(mes[i] / 4), dias = subs.map(() => []);
    const faltoAntes = subs.map(s => { const q = ant && contadores(ant).sub[s]; return !!q && q.cuatr.some(k => !k); });
    const ultRef = subs.map(s => { const u = ant ? ant.refuerzo.lastIndexOf(s) : -1; return u < 0 ? -999 : u - nA; });
    function costeSub(s) {
      const D = dias[s].slice().sort((a, b) => a - b), t = turnoSub[s], w = apto[t]; let c = 0, r = 0, c24 = 0; const q = [0, 0, 0], m = D.length;
      for (let k = 0; k < m; k++) { const i = D[k]; if (w[i] === 1) c24++; else c += w[i]; if (P.rojo[i]) r++; q[cuatr(i)]++; { const g = i - (k ? D[k - 1] : ultRef[s]); const ob = Math.min(R.separacionRefuerzos + 15, 300 / m); if (g < ob) c += (ob - g) * .6 * W.refSeparacion + (g < R.separacionRefuerzos ? 25 + (R.separacionRefuerzos - g) : 0) * W.refSeparacion; } if (baseRef && baseRef[i] !== s) c += W.cambio; }
      const lo = Math.floor(m / 3), hi = Math.ceil(m / 3); for (const x of q) c += (faltoAntes[s] && x < lo ? 2 : 1) * W.refCuatr * (x < lo ? (lo - x) * (lo - x) : x > hi ? (x - hi) * (x - hi) : 0);
      const mr = r - 1; return c + mr * mr * W.refRojos + c24 * c24 * W.descansoCorto;
    }
    const poner = new Int16Array(n).fill(-1), costeHueco = i => (P.negro[i] ? 0 : lleno[mes[i]] ? W.hueco : P.rojo[i] ? .4 : 1);
    { const cola = []; subs.forEach((s, k) => { for (let q = 0; q < obj - cuota[turnoSub[k]]; q++) cola.push(k); });
      if (baseRef) for (let i = 0; i < n; i++) { const k = cola.indexOf(baseRef[i]); if (baseRef[i] >= 0 && k >= 0) { poner[i] = baseRef[i]; cola.splice(k, 1); } }
      const libres = []; for (let i = 0; i < n; i++) if (poner[i] < 0) libres.push(i); for (let i = libres.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [libres[i], libres[j]] = [libres[j], libres[i]]; }
      if (cola.length > libres.length) throw new Error('Hay más refuerzos que días: revisa la jornada.');
      cola.forEach((k, q) => poner[libres[q]] = k); for (let i = 0; i < n; i++) if (poner[i] >= 0) dias[poner[i]].push(i); }
    /* Días sin refuerzo: ni rachas largas ni meses vacíos. */
    const refMes = Array(12).fill(0); for (let i = 0; i < n; i++) if (poner[i] >= 0) refMes[mes[i]]++;
    const costeMes = m => { const d = Math.abs(refMes[m] - meta[m]); return d ? d * d * W.meses : 0; };
    const vacio = i => i >= 0 && i < n && poner[i] < 0 && !P.negro[i] && meta[mes[i]] > .7 * diasMes[mes[i]], costeRacha = i => vacio(i) ? (vacio(i - 1) ? 1 : 0) + (vacio(i - 1) && vacio(i - 2) ? 3 : 0) : 0;
    const local = (i, j) => { let c = 0; for (let q = i; q <= i + 2; q++) c += costeRacha(q); for (let q = j; q <= j + 2; q++) if (q < i || q > i + 2) c += costeRacha(q); return c * W.huecos + costeMes(mes[i]) + (mes[i] !== mes[j] ? costeMes(mes[j]) : 0); };
    const cs = subs.map((_, s) => costeSub(s)); let E2 = cs.reduce((a, b) => a + b); for (let i = 0; i < n; i++) if (poner[i] < 0) E2 += costeHueco(i) + costeRacha(i) * W.huecos; for (let m = 0; m < 12; m++) E2 += costeMes(m);
    let m2 = E2, mp = poner.slice(); const pasos2 = op.pasos2 || 3000000, quita = (L, x) => { L[L.indexOf(x)] = L[L.length - 1]; L.pop(); }, T1 = baseRef ? 20 : 250;
    for (let s = 0; s < pasos2; s++) {
      const Tm = T1 * Math.pow(.15 / T1, s / pasos2), i = Math.floor(rnd() * n), a = poner[i]; if (a < 0) continue;
      const j = Math.floor(rnd() * n), b = poner[j]; if (j === i || a === b) continue;
      const wa = apto[turnoSub[a]][j], wb = b >= 0 ? apto[turnoSub[b]][i] : 0; if (wa >= 5000 && apto[turnoSub[a]][i] < 5000 || wb >= 5000 && apto[turnoSub[b]][j] < 5000) continue;
      quita(dias[a], i); dias[a].push(j); if (b >= 0) { quita(dias[b], j); dias[b].push(i); }
      let dG = 0; if (b < 0) { dG = -local(i, j); poner[i] = b; poner[j] = a; refMes[mes[i]]--; refMes[mes[j]]++; dG += local(i, j) + costeHueco(i) - costeHueco(j); }
      const ca = costeSub(a), cb = b >= 0 ? costeSub(b) : 0, dE = ca - cs[a] + (b >= 0 ? cb - cs[b] : dG);
      if (dE <= 0 || rnd() < Math.exp(-dE / Tm)) { cs[a] = ca; if (b >= 0) cs[b] = cb; poner[i] = b; poner[j] = a; E2 += dE; if (E2 < m2 - 1e-9) { m2 = E2; mp = poner.slice(); } }
      else { quita(dias[a], j); dias[a].push(i); if (b >= 0) { quita(dias[b], i); dias[b].push(j); } else { poner[i] = a; poner[j] = b; refMes[mes[i]]++; refMes[mes[j]]--; } }
      if ((s & 131071) === 0) avance(.6 + s / pasos2 * .4, 'Refuerzos');
    }

    avance(1, 'Terminado');
    return { id: cfg.id || `generado-${y}-${op.semilla || 1}`, nombre: cfg.nombre || `Generado ${y}`, anyo: y, estado: 'propuesta', fuente: cfg.fuente || `Generador, semilla ${op.semilla || 1}`,
      titular: Array.from(tit, t => TURNOS[t]).join(''), refuerzo: Array.from(mp, k => k < 0 ? null : subs[k]),
      vacaciones: cfg.vacaciones, festivos: cfg.festivos, negros: cfg.negros, senalados: cfg.senalados || [], fallas: { f: y + '-03-19', turnos: fturnos, horas: 9 }, coste: { titulares: Math.round(mejor.E), refuerzos: Math.round(m2) } };
  }

  /* Deja las vacaciones con los mismos días para todos y sin empezar saliendo de guardia el 1 de enero. Mueve lo mínimo y cuenta qué ha movido. */
  function ajustarVacaciones(vac, y, ant) {
    const n = diasAnyo(y), V = vac.map((v, k) => ({ k, turno: v.turno, a: idx(v.ini), b: idx(v.fin) })), largo = v => v.b - v.a + 1, suma_ = t => V.reduce((q, v) => q + (v.turno === t ? largo(v) : 0), 0), enc = (v, a, b) => V.filter(w => w !== v && w.a <= b && w.b >= a);
    const nA = ant ? ant.titular.length : 0; for (const v of V) if (v.a === 0 && ant && (ant.titular[nA - 1] === v.turno || refuerzoDe(ant.refuerzo[nA - 1]) === v.turno)) { v.a++; v.b++; }
    for (let r = 0; r < 60; r++) {
      const tot = TURNOS.map(suma_), mx = Math.max(...tot), t = TURNOS.find((_, k) => tot[k] < mx); if (!t) break; const op = [];
      for (const v of V.filter(q => q.turno === t)) for (const d of [1, -1]) { const x = d > 0 ? v.b + 1 : v.a - 1; if (x < 0 || x >= n) continue; const ch = enc(v, x, x), f = fecha(y, x).slice(5); let c = largo(v) * .1 + (f === '03-19' || f === '03-20' ? 5 : 0), mueve = null;
        if (ch.length) { const w = ch[0], a = w.a - (d > 0 ? -1 : 1), b = w.b - (d > 0 ? -1 : 1); if (ch.length === 1 && w.turno !== t && a >= 0 && b < n && !enc(w, a, b).some(q => q !== v)) { c += 3; mueve = [w, a, b]; } else c += 8; } op.push({ c, v, d, mueve }); }
      if (!op.length) break; op.sort((p, q) => p.c - q.c); const o = op[0]; if (o.d > 0) o.v.b++; else o.v.a--; if (o.mueve) { o.mueve[0].a = o.mueve[1]; o.mueve[0].b = o.mueve[2]; }
    }
    const vacaciones = V.map(v => ({ turno: v.turno, ini: fecha(y, v.a), fin: fecha(y, v.b) })), cambios = V.filter(v => vac[v.k].ini !== fecha(y, v.a) || vac[v.k].fin !== fecha(y, v.b)).map(v => ({ turno: v.turno, antes: [vac[v.k].ini, vac[v.k].fin], ahora: [fecha(y, v.a), fecha(y, v.b)] }));
    return { vacaciones: vacaciones.sort((a, b) => a.ini < b.ini ? -1 : 1), cambios };
  }

  /* Vacaciones de partida para un año nuevo: mismas ranuras que el anterior y cada turno avanza una posición. */
  function vacacionesRotadas(cal, y, salto = 1) {
    const P = cal.vacaciones.slice().sort((a, b) => a.ini < b.ini ? -1 : 1), cortos = [], largos = []; for (const v of P) (idx(v.fin) - idx(v.ini) + 1 >= 10 ? largos : cortos).push(v);
    const pareja = L => { const n = TURNOS.map(t => L.filter(v => v.turno === t).length); return !rango(n); }, out = [], mueve = f => f.slice(5) === '02-29' ? y + '-02-28' : y + f.slice(4);
    for (const L of pareja(cortos) && pareja(largos) ? [cortos, largos] : [P]) { const orden = []; L.forEach(v => { if (!orden.includes(v.turno)) orden.push(v.turno); });
      for (const v of L) { const k = orden.indexOf(v.turno); out.push({ turno: orden[(k + salto) % orden.length], ini: mueve(v.ini), fin: mueve(v.fin) }); } }
    return out.sort((a, b) => a.ini < b.ini ? -1 : 1);
  }
  /* Cuánto falta para que un calendario esté limpio. Las normas pesan mucho más que el reparto. */
  const puntos = a => a.reglas.reduce((s, r) => s + (r.estado === 'falla' ? 1000 + 1000 * r.casos.length : r.estado === 'aviso' ? 20 + r.casos.length : 0), 0);
  /* Prueba permutas alrededor de cada caso pendiente y se queda con las que mejoran sin estropear nada. */
  function reparar(cal, prev = [], op = {}) {
    const c = { ...cal, refuerzo: cal.refuerzo.slice() }, n = c.titular.length, memo = {}, R = cal.reglas || {}, mide = () => auditar(c, prev, R, memo), hasta = Date.now() + (op.ms || 15000), quieto = new Set((cal.negros || []).map(x => idx(x.f)).concat(idx(c.anyo + '-03-19'), idx(c.anyo + '-03-20'))); const fijo14 = new Set(); { const t14 = tipoCalendario(cal); if (t14.tipo === '1-4') for (let i = t14.base; i < t14.base + 336; i++) { quieto.add(i); fijo14.add(i); } } let a = mide(), p = puntos(a);
    const cambia = (i, j, q) => { if (!q && (fijo14.has(i) || fijo14.has(j))) return; if (q) { [c.refuerzo[i], c.refuerzo[j]] = [c.refuerzo[j], c.refuerzo[i]]; } else { const t = c.titular.split(''); [t[i], t[j]] = [t[j], t[i]]; c.titular = t.join(''); } };
    const yaNo = new Set(), rnd = azar(op.semilla || 17), vistos = new Set(); let lados = 0; const foto = () => c.titular + c.refuerzo.join(','); // pasos de lado: cambios que ni mejoran ni empeoran, para salir de un atasco
    while (p > 0 && Date.now() < hasta) {
      const pend = a.reglas.filter(r => r.estado !== 'ok').sort((x, z) => (x.estado === 'falla' ? 0 : 1) - (z.estado === 'falla' ? 0 : 1)).flatMap(r => r.casos.map(k => ({ id: r.id, k }))).filter(x => !yaNo.has(x.id + x.k.t) && !(op.salta || []).includes(x.id)); if (!pend.length) break; const iguales = []; const { id, k } = pend[0], prueba = [], sub = /^[a-f][1-5][1-3]/.exec(k.t);
      const dia = k.f && +k.f.slice(0, 4) === c.anyo ? idx(k.f) : -1;
      if (sub) for (let i = 0; i < n; i++) if (c.refuerzo[i] === sub[0]) for (let j = 0; j < n; j++) if (c.refuerzo[j] !== sub[0]) prueba.push([i, j, 1, Math.abs(j - i) + (dia >= 0 && Math.abs(i - dia) > 1 ? 60 : 0)]);
      if (dia >= 0) for (const i of [dia, dia - 1, dia + 1]) if (i >= 0 && i < n) for (let d = 1; d <= 24; d++) for (const j of [i - d, i + d]) if (j >= 0 && j < n) { if (!sub && c.refuerzo[i] !== c.refuerzo[j]) prueba.push([i, j, 1, d + 8]); if (c.titular[i] !== c.titular[j] && !quieto.has(i) && !quieto.has(j)) prueba.push([i, j, 0, d + (sub ? 40 : 0)]); }
      if (id === 'ref-temporada' && dia >= 0 && !c.refuerzo[dia]) for (let j = 0; j < n; j++) if (c.refuerzo[j] && Math.abs(j - dia) > 24) prueba.push([dia, j, 1, 100 + Math.abs(j - dia)]);
      if (!sub && dia < 0) for (let q = 0; q < 160; q++) { const i = (q * 97 + 13) % n, j = i + 1 + q % 6; if (j < n && c.titular[i] !== c.titular[j] && !quieto.has(i) && !quieto.has(j)) prueba.push([i, j, 0, q]); }
      prueba.sort((x, z) => x[3] - z[3]); let m = null; const tope = Math.min(hasta, Date.now() + 6000); for (const [i, j, q] of prueba) { if (Date.now() > tope) break; cambia(i, j, q); const b = mide(), z = puntos(b); cambia(i, j, q); if (z < p && (!m || z < m.z)) { m = { z, i, j, q }; if (z <= p - 21) break; } if (z === p && !m) iguales.push([i, j, q]); }
      if (m) { cambia(m.i, m.j, m.q); a = mide(); p = puntos(a); } else {
        let e = null; while (iguales.length && lados < 60 && !e) { const w = iguales.splice(Math.floor(rnd() * Math.min(iguales.length, 40)), 1)[0]; cambia(...w); if (vistos.has(foto())) cambia(...w); else e = w; }
        if (e) { vistos.add(foto()); lados++; a = mide(); } else yaNo.add(id + k.t);
      } if (op.avance) op.avance(pend.length);
    }
    return { ...c, _puntos: undefined };
  }
  /* Arregla un calendario que ya existe: iguala las vacaciones si hace falta y busca permutas. Devuelve una copia. */
  function arreglar(cal, prev = [], op = {}) {
    const ant = prev.find(c => c.anyo === cal.anyo - 1), a = auditar(cal, prev, cal.reglas), mal = a.reglas.filter(r => r.estado !== 'ok').map(r => r.id); let c = { ...cal, refuerzo: cal.refuerzo.slice() }, ajustes = [];
    if (mal.includes('vac-iguales') || cal.vacaciones.some(v => v.ini.slice(5) === '01-01' && ant && ant.titular.endsWith(v.turno))) { const q = ajustarVacaciones(cal.vacaciones, cal.anyo, ant), fijo = new Set(cal.negros.map(x => idx(x.f))); let choca = false; for (const v of q.vacaciones) for (let i = idx(v.ini); i <= idx(v.fin); i++) if (fijo.has(i) && cal.titular[i] === v.turno) choca = true; if (!choca) { c.vacaciones = q.vacaciones; ajustes = q.cambios; } }
    const r = reparar(c, prev, op), z = auditar(r, prev, cal.reglas); return puntos(z) < puntos(a) ? { ...r, ajustes } : { ...cal, sinCambios: true };
  }
  /* Lo que usa la aplicación: ajusta vacaciones, mira los años siguientes, reparte, repara y, si queda algo, vuelve a intentarlo reforzando justo lo que falla. */
  const REFUERZA = { 'festivo-repetido': ['repetirFestivo', 3], 'vispera-vacaciones': ['vispera', 3], 'ref-rojos': ['refRojos', 3], 'ref-separacion': ['refSeparacion', 3], finde: ['findes', 3], 'rojos-acumulado': ['rojosAcumulados', 3], ritmo: ['ritmo', 1.4], 'findes-seguidos': ['findesSeguidos', 3], 'ref-descanso32': ['descansoCorto', 3], 'ref-cuatrimestre': ['refCuatr', 4], 'ref-temporada': ['hueco', 3] };
  function generarLimpio(cfg0, prev = [], op = {}) {
    const y = cfg0.anyo, ant = prev.find(c => c.anyo === y - 1), aj = op.ajustar === false || cfg0.tipo === '1-4' ? { vacaciones: cfg0.vacaciones, cambios: [] } : ajustarVacaciones(cfg0.vacaciones, y, ant), cfg = { ...cfg0, vacaciones: aj.vacaciones }, avance = op.avance || (() => {});
    if (!op.base && !(cfg.fijos || []).length && cfg.negros.length === 6) try { const p = planificarSeguro(y, aj.vacaciones, prev, { acumular: cfg.acumular, reglas: cfg.reglas }); cfg.fijos = p.fijos; cfg.siguiente = p.siguiente; } catch (e) { /* sin plan: decide el generador */ }
    const pesos = { repetirFestivo: 60, refSeparacion: 3, ...op.pesos }, vueltas = op.vueltas || 3, planeado = !!(cfg.fijos || []).length; let mejor = null;
    for (let v = 0; v < vueltas; v++) {
      const av = (q, t) => avance((v + q * .9) / vueltas, v ? 'Afinando' : t); let g; try { g = generar(cfg, prev, { ...op, pesos, semilla: (op.semilla || 1) + v * 1009, avance: av }); } catch (e) { if (!cfg.fijos || !/días negros/.test(e.message)) throw e; cfg.fijos = cfg0.fijos; g = generar(cfg, prev, { ...op, pesos, semilla: (op.semilla || 1) + v * 1009, avance: av }); }
      if (cfg0.reglas) g.reglas = cfg0.reglas; const faltan = auditar(g, prev, cfg0.reglas).reglas.filter(r => r.estado !== 'ok' && !NEGRAS.includes(r.id)).reduce((q, r) => q + r.casos.length, 0); // con muchos avisos compensa más volver a repartir que ir uno a uno
      g = reparar(g, prev, { ms: (op.msReparar || 15000) * (faltan > 2 ? .2 : 1), salta: planeado ? NEGRAS : [] }); // los días negros ya los decidió el plan: moverlos aquí no lleva a nada
      const a = auditar(g, prev, cfg0.reglas), p = puntos(a); if (!mejor || p < mejor.p) mejor = { p, g }; if (!a.reglas.some(r => r.estado !== 'ok' && !(planeado && NEGRAS.includes(r.id)))) break;
      for (const r of a.reglas) if (r.estado !== 'ok' && REFUERZA[r.id]) { const [k, x] = REFUERZA[r.id]; pesos[k] = (pesos[k] === undefined ? PESOS[k] : pesos[k]) * x; }
    }
    avance(1, 'Terminado'); return { ...mejor.g, ajustes: (cfg0.ajustes || []).concat(aj.cambios), ...((cfg.fijos || []).length && !op.base && cfg0.tipo !== '1-4' ? { planDias: true } : {}) }; // planDias: los días negros los decidió el plan de varios años
  }
  /* Datos de partida de un año nuevo: vacaciones en el puesto que mejor encaja, festivos, días negros y quién hace cada uno. siguientes: cuántos años más se van a generar. */
  function prepararAnyo(y, prev, siguientes = 0, reglas) {
    const cfg = { anyo: y, festivos: festivosPorDefecto(y), negros: negrosPorDefecto(y), senalados: [{ f: y + '-03-20', n: 'Día siguiente a San José' }] }, p = planificarSeguro(y, null, prev, { horizonte: Math.min(6, 4 + siguientes), ancho: 60, reglas });
    return { ...cfg, vacaciones: p.vacaciones, ajustes: p.cambios, fijos: p.fijos, siguiente: p.siguiente };
  }

  const diferencias = (a, b) => { let t = 0, r = 0; for (let i = 0; i < a.titular.length; i++) { if (a.titular[i] !== b.titular[i]) t++; if ((a.refuerzo[i] || '') !== (b.refuerzo[i] || '')) r++; } return { titulares: t, refuerzos: r }; };

  const Motor = { margenJornada, horasFallas, inicioBloques, esqueleto14, tipoCalendario, elegirOrden, prepararAnyo14, TURNOS, REGLAS, PESOS, auditar, puntos, reparar, arreglar, planificar, negrosForzados, NEGRAS, prepararAnyo, generarLimpio, contadores, acumulado, generar, repartirNegros, vacacionesRotadas, ajustarVacaciones, festivosPorDefecto, negrosPorDefecto, refuerzosPorTemporada, historia, compensacion, TEMPORADA, pascua, subindices, guardiasObjetivo, diferencias, preparar, fechas: { idx, fecha, semana, mesDe, diasAnyo, suma, corta } };
  if (typeof module !== 'undefined' && module.exports) module.exports = Motor; else raiz.Motor = Motor;
})(typeof self !== 'undefined' ? self : this);
