/* Pruebas del motor. Los valores esperados salen de los documentos (acuerdo, incidencias de UGT, cuadrantes), no del código. */
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const M = require('../src/motor.js'), lee = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'datos', f + '.json')));
const c26 = lee('cpbv-2026'), apr = lee('cpbv-2027-decreto-1770'), b13 = lee('cpbv-2027-propuesta-b13'), a1 = lee('cpbv-2027-propuesta-a1'), rec = lee('cpbv-2027-recomendado'), min = lee('cpbv-2027-minimos');
const regla = (c, id, p = [c26]) => M.auditar(c, p).reglas.find(r => r.id === id), copia = c => JSON.parse(JSON.stringify(c));
const pon = (c, f, t) => { const i = M.fechas.idx(f); c.titular = c.titular.slice(0, i) + t + c.titular.slice(i + 1); };

test('Fechas: Pascua y festivos coinciden con los cuadrantes oficiales', () => {
  A.equal(M.pascua(2026), '2026-04-05'); A.equal(M.pascua(2027), '2027-03-28'); A.equal(M.pascua(2028), '2028-04-16');
  for (const c of [c26, apr]) A.deepEqual(M.festivosPorDefecto(c.anyo).map(x => x.f), c.festivos.map(x => x.f).sort());
  A.equal(M.fechas.semana(2027, 0), 4); A.equal(M.fechas.diasAnyo(2028), 366);
});
test('Jornada: 1.632,5 h son 68 guardias, menos 2 y 2, quedan 64', () => { A.equal(M.guardiasObjetivo(), 64); A.equal(M.guardiasObjetivo({ jornada: 1632.5 * 35 / 37.5, horasGuardia: 24, formacion: 2, agp: 2 }), 59); });
test('Transcripción: 365 titulares y 285 refuerzos; un turno con 60 y 4 refuerzos por subíndice, el resto 61 y 3', () => {
  for (const [c, corto] of [[c26, 'A'], [apr, 'E'], [b13, 'E'], [a1, 'C']]) { const k = M.contadores(c); A.equal(c.refuerzo.filter(Boolean).length, 285); A.equal(Object.keys(k.sub).length, 90);
    for (const t of M.TURNOS) { A.equal(k.turnos[t].titulares, t === corto ? 60 : 61); for (const s of M.subindices(t)) A.equal(k.sub[s].dias.length, t === corto ? 4 : 3, s); } }
});
test('Incidencias de UGT dadas por subsanadas: se confirman en los datos', () => {
  const todosRojos = c => Object.entries(M.contadores(c).sub).filter(([, s]) => s.rojos === s.dias.length).map(([k]) => k).sort();
  A.deepEqual(todosRojos(b13), ['a12', 'f22']); A.deepEqual(todosRojos(apr), []); // A12 y F22
  A.equal(b13.fallas.horas, 12); A.equal(apr.fallas.horas, 9); // Fallas de 12 a 9 h
  const sj = M.fechas.idx('2027-03-19'); A.equal(b13.titular[sj], 'C'); A.equal(apr.titular[sj], 'A'); A.equal(c26.titular[M.fechas.idx('2026-03-19')], 'C'); // San José
});
test('Vísperas de vacaciones en el aprobado: son cuatro (F, C, D y B), como dice el README, y no las ocho de la lista de UGT', () => {
  A.deepEqual(regla(apr, 'vispera-vacaciones').casos.map(c => c.f + c.t[6]).sort(), ['2027-01-01F', '2027-03-11C', '2027-03-29D', '2027-12-25B']);
  const ugt = [['A', '05-22'], ['B', '06-02'], ['C', '06-13'], ['E', '07-05'], ['F', '07-16'], ['B', '08-07']]; for (const [t, f] of ugt) A.notEqual(apr.titular[M.fechas.idx('2027-' + f)], t, `${t} ${f}`);
});
test('El aprobado tiene refuerzos pegados a una guardia ordinaria: c23, e42 y f12', () => {
  const r = regla(apr, 'descanso12'); A.equal(r.estado, 'falla'); A.deepEqual([...new Set(r.casos.map(c => c.t.slice(0, 3)))].sort(), ['c23', 'e42', 'f12']);
});
test('Navidad 2026-2027 en el aprobado: A hace Nochebuena y Año Nuevo', () => A.match(regla(apr, 'navidad-doble').casos[0].t, /turno A hace Nochebuena \(24\/12\) y Año Nuevo \(01\/01\)/));

test('Recomendado: cumple todas las reglas', () => { const a = M.auditar(rec, [c26]); A.equal(a.resumen.fallan + a.resumen.avisan, 0, JSON.stringify(a.reglas.filter(r => r.estado !== 'ok').map(r => r.id))); });
test('Cambios mínimos: cumple todas las normas, la Navidad y las vísperas, y toca menos de 60 días', () => { const a = M.auditar(min, [c26]); A.equal(a.resumen.fallan, 0); for (const id of ['navidad-doble', 'vispera-vacaciones', 'vac-iguales', 'negros-acumulado', 'negro-repetido', 'ritmo']) A.equal(a.reglas.find(r => r.id === id).estado, 'ok', id); A.ok(M.diferencias(min, apr).titulares < 60); });
test('Las vacaciones publicadas solo se mueven un día', () => { for (const c of [rec, min]) { A.equal(c.vacaciones.length, 18); for (const v of apr.vacaciones) A.ok(c.vacaciones.some(w => w.turno === v.turno && Math.abs(M.fechas.idx(w.ini) - M.fechas.idx(v.ini)) <= 1 && Math.abs(M.fechas.idx(w.fin) - M.fechas.idx(v.fin)) <= 1), v.turno + v.ini); } });

test('Cada regla detecta el fallo que dice detectar', () => {
  const casos = [
    ['cobertura', c => pon(c, '2027-06-15', 'X')], ['jornada', c => { c.refuerzo[c.refuerzo.findIndex(Boolean)] = null; }], ['descanso12', c => pon(c, '2027-02-02', c.titular[M.fechas.idx('2027-02-01')])],
    ['vac-sin-guardias', c => pon(c, '2027-07-10', 'E')], ['vac-periodos', c => c.vacaciones.pop()], ['vac-periodos', c => { c.vacaciones[0].fin = M.fechas.suma(c.vacaciones[0].ini, 4); }],
    ['fallas', c => { c.fallas.turnos = [c.titular[M.fechas.idx('2027-03-20')]]; }], ['negro-repetido', c => pon(c, '2027-01-01', 'B')], ['navidad-doble', c => pon(c, '2027-12-31', c.titular[M.fechas.idx('2027-12-24')])],
    ['navidad-doble', c => pon(c, '2027-01-01', 'A')], ['vispera-vacaciones', c => pon(c, '2027-07-05', 'E')], ['vac-iguales', c => { const v = c.vacaciones[0]; v.fin = M.fechas.suma(v.fin, -1); }],
    ['ref-cuatrimestre', c => { const s = Object.entries(M.contadores(c).sub).find(([k, v]) => k[0] !== 'e' && v.cuatr.join() === '1,1,1')[0], L = c.refuerzo.map((r, i) => r === s ? i : -1).filter(i => i >= 0), h = c.refuerzo.map((r, i) => !r && i > 275 ? i : -1).filter(i => i >= 0); c.refuerzo[L[0]] = null; c.refuerzo[h[0]] = s; }],
    ['ritmo', c => { const i = c.titular.indexOf('A', 40); pon(c, M.fechas.fecha(2027, i + 2), 'A'); }] ];
  for (const [id, rompe] of casos) { const c = copia(rec); rompe(c); A.notEqual(regla(c, id).estado, 'ok', id); }
  /* hallazgos de la revisión independiente */
  const dia = f => M.fechas.idx('2027-' + f), mueve = (c, sub, f) => { const i = dia(f), j = c.refuerzo.indexOf(sub); [c.refuerzo[i], c.refuerzo[j]] = [c.refuerzo[j], c.refuerzo[i]]; };
  let q = copia(rec); mueve(q, rec.fallas.turnos[0].toLowerCase() + '11', '03-20'); A.equal(regla(q, 'fallas-refuerzo').estado, 'falla', 'refuerzo el 20 de marzo'); A.equal(regla(rec, 'fallas-refuerzo').estado, 'ok');
  q = copia(rec); const ult = c26.refuerzo.filter(Boolean).pop(); mueve(q, ult, '01-11'); A.notEqual(regla(q, 'ref-separacion').estado, 'ok', 'el refuerzo de diciembre anterior cuenta');
  q = copia(rec); q.refuerzo[dia('07-20')] = null; A.equal(regla(q, 'ref-temporada').casos.length, 1);
  q = copia(rec); mueve(q, 'e21', '07-05'); A.notEqual(regla(q, 'ref-vacaciones').estado, 'ok');
  q = copia(rec); for (const f of ['10-16', '10-23', '10-30']) pon(q, '2027-' + f, 'A'); A.notEqual(regla(q, 'findes-seguidos').estado, 'ok');
  const m = copia(rec); for (let i = 0; i < 31; i += 3) pon(m, M.fechas.fecha(2027, M.fechas.idx('2027-10-01') + i), 'B'); A.equal(regla(m, 'maximo-mes').estado, 'falla');
  const s = copia(rec), k = M.fechas.idx('2027-10-04'); for (const d of [0, 2, 4, 6]) pon(s, M.fechas.fecha(2027, k + d), 'B'); A.equal(regla(s, 'descanso-semanal').estado, 'falla');
});

test('Revisión final: refuerzos seguidos, enlace con el año anterior y guardias por turno', () => {
  const dia = f => M.fechas.idx('2027-' + f);
  let c = copia(rec); c.refuerzo[dia('06-01')] = c.refuerzo[dia('06-02')] = 'f41'; A.ok(regla(c, 'descanso12').casos.some(k => /f41/.test(k.t)), 'dos refuerzos seguidos de la misma persona');
  const p = copia(c26); p.refuerzo[364] = rec.titular[0].toLowerCase() + '11'; A.equal(regla(rec, 'descanso12', [p]).estado, 'falla', 'refuerzo el 31/12 y titular el 1/1');
  const v = copia(c26), pd = (f, t) => { const i = M.fechas.idx('2026-' + f); v.titular = v.titular.slice(0, i) + t + v.titular.slice(i + 1); }; c = copia(rec); for (const f of ['12-27', '12-29', '12-31']) pd(f, 'B'); pon(c, '2027-01-02', 'B'); A.equal(regla(c, 'descanso-semanal', [v]).estado, 'falla', 'semana que cruza el año');
  c = copia(rec); const i = c.titular.indexOf('A', 200); pon(c, M.fechas.fecha(2027, i), c.titular[i + 3]); A.equal(regla(c, 'titulares').estado, 'falla', 'turno con 62 guardias');
  A.equal(M.auditar(apr, [c26]).resumen.r24, 284, 'c23, e42 y f12 van pegados a una guardia: tampoco tienen 48 h libres al lado');
});

test('V1 · Refuerzos por temporada: mayo a septiembre completos, y enero y febrero por encima del aprobado sin llenarse', () => {
  const m = M.contadores(rec).meses.refuerzos, ap = M.contadores(apr).meses.refuerzos;
  A.deepEqual(m.slice(4, 9), [31, 30, 31, 31, 30]); A.ok(m[0] + m[1] > ap[0] + ap[1] + 5 && m[0] + m[1] <= 32, `enero y febrero: ${m[0]} y ${m[1]}`); A.equal(m.reduce((a, b) => a + b), 285);
  for (const k of [2, 3, 9]) A.ok(m[k] >= 22, `mes ${k + 1}: ${m[k]}`);
  const t = M.refuerzosPorTemporada(2027, 285); A.equal(t.reduce((a, b) => a + b), 285); A.deepEqual(t.slice(4, 9), [31, 30, 31, 31, 30]); A.equal(M.refuerzosPorTemporada(2028, 270).reduce((a, b) => a + b), 270);
});
test('V2 · Cuatrimestres: el mínimo posible con la temporada completa son 18, el aprobado tiene 30 y a nadie le toca dos años seguidos', () => {
  const r = regla(rec, 'ref-cuatrimestre'), a = regla(apr, 'ref-cuatrimestre'); A.equal(a.casos.length, 30); A.equal(a.estado, 'aviso'); A.equal(r.casos.length, 18); A.equal(r.estado, 'ok'); A.match(r.resumen, /mínimo/);
  const falto = c => new Set(Object.entries(M.contadores(c).sub).filter(([, s]) => s.cuatr.some(k => !k)).map(([k]) => k)), v = falto(c26); A.deepEqual([...falto(rec)].filter(k => v.has(k)), []);
});
test('V3 · Historia: detecta el año que falta y elige el calendario que cuenta', () => {
  A.deepEqual(M.historia([c26, apr, rec], 2027).falta, []); A.deepEqual(M.historia([c26, apr, rec], 2027).cals.map(c => c.id), ['cpbv-2026']);
  const h = M.historia([c26, apr, rec], 2029); A.deepEqual(h.falta, [2028]); A.deepEqual(h.cals.map(c => c.id), []);
  A.equal(M.historia([c26, apr, rec], 2028).cals[0].id, 'cpbv-2027-decreto-1770'); A.equal(M.historia([c26, apr, rec], 2028, { 2027: 'cpbv-2027-recomendado' }).cals[0].id, 'cpbv-2027-recomendado');
});
test('Cremà: quien trabajó el 19 o el 20 de marzo de un año no trabaja ninguno de los dos el siguiente; la víspera no cuenta', () => {
  for (const c of [rec, min]) A.equal(regla(c, 'crema').estado, 'ok');
  const c = copia(rec); pon(c, '2027-03-18', c26.titular[M.fechas.idx('2026-03-18')]); A.equal(regla(c, 'crema').estado, 'ok'); pon(c, '2027-03-19', 'C'); const r = regla(c, 'crema'); A.equal(r.estado, 'aviso'); A.match(r.casos[0].t, /turno C .*19\/03/);
  const q = regla(apr, 'crema'); A.equal(q.casos.length, 1); A.match(q.casos[0].t, /20\/03.*turno C/);
});
test('V7 · Compensación: explica por qué E hace dos días negros y F ninguno', () => {
  const x = M.compensacion(rec, [c26]), e = x.find(k => k.turno === 'E'), f = x.find(k => k.turno === 'F'); A.deepEqual([e.negrosAntes, e.negros, f.negrosAntes, f.negros], [0, 2, 2, 0]); A.ok(e.texto && f.texto);
});

const rapido = { intentos: 2, pasos: 250000, pasos2: 900000 }, cfg = { anyo: 2027, vacaciones: rec.vacaciones, festivos: rec.festivos, negros: rec.negros, senalados: rec.senalados };
test('Generador: mismo resultado con la misma semilla y sin incumplir normas', () => { const a = M.generar(cfg, [c26], { ...rapido, semilla: 7 }), b = M.generar(cfg, [c26], { ...rapido, semilla: 7 }); A.deepEqual(a, b); A.equal(M.auditar(a, [c26]).resumen.fallan, 0); });
test('Generador: 2028 (bisiesto), con 2026 y 2027 como historia', () => { const y = 2028, g = M.generar({ anyo: y, vacaciones: M.vacacionesRotadas(rec, y), festivos: M.festivosPorDefecto(y), negros: M.negrosPorDefecto(y), senalados: [] }, [rec, c26], { ...rapido, semilla: 3 }), a = M.auditar(g, [rec, c26]);
  A.equal(g.titular.length, 366); A.equal(a.resumen.fallan, 0, JSON.stringify(a.reglas.filter(r => r.estado === 'falla'))); for (const t of M.TURNOS) A.equal(a.contadores.turnos[t].titulares, 61); A.equal(a.reglas.find(r => r.id === 'navidad-doble').estado, 'ok'); });
test('Generador: sin año anterior también funciona', () => A.equal(M.auditar(M.generar(cfg, [], { ...rapido, semilla: 2 }), []).resumen.fallan, 0));
test('Generador: con 35 h explica que no cabe en vez de inventar', () => A.throws(() => M.generar({ ...cfg, reglas: { jornada: 1523.7 } }, [c26], rapido), /59 guardias.*61|Hace falta otro turno/));

/* ---------- versión 3 ---------- */
const limpio = { intentos: 4, pasos: 400000, pasos2: 1500000, vueltas: 2, msReparar: 8000 }, dia28 = f => M.fechas.idx('2028-' + f);
const g28 = require('./muestras/generado-2028.json');
test('W5 · Dos años: un día negro o la cremà repetidos a los dos años se avisan; a los tres, no', () => {
  const pon2 = (c, f, t) => { const i = dia28(f); c.titular = c.titular.slice(0, i) + t + c.titular.slice(i + 1); }, r = (c, id, p) => M.auditar(c, p).reglas.find(x => x.id === id);
  let c = copia(g28); pon2(c, '12-24', c26.titular[M.fechas.idx('2026-12-24')]); A.ok(r(c, 'negro-repetido', [apr, c26]).casos.some(k => /Nochebuena.*2026/.test(k.t)), 'Nochebuena de 2026 en 2028'); A.ok(!r(c, 'negro-repetido', [apr]).casos.some(k => /Nochebuena/.test(k.t)), 'sin 2026 no hay con qué comparar');
  c = copia(g28); pon2(c, '03-19', c26.titular[M.fechas.idx('2026-03-20')]); A.match(r(c, 'crema', [apr, c26]).casos.map(k => k.t).join(), /2026/, 'quien hizo el 20 en 2026 no hace el 19 en 2028');
});
test('W1 · Vacaciones: iguala los días de los turnos sin dejar huecos ni solapes', () => {
  const a = M.ajustarVacaciones(apr.vacaciones, 2027, c26), n = {}; for (const v of a.vacaciones) n[v.turno] = (n[v.turno] || 0) + M.fechas.idx(v.fin) - M.fechas.idx(v.ini) + 1; A.equal(new Set(Object.values(n)).size, 1, JSON.stringify(n)); A.ok(a.cambios.length); A.equal(M.ajustarVacaciones(a.vacaciones, 2027, c26).cambios.length, 0, 'volver a ajustar no cambia nada');
});
test('W1 · Partiendo de los datos del firmado de 2027, lo generado acaba sin un solo aviso', () => {
  // La aplicación prueba varias semillas y sigue si ninguna sale limpia (hasta 12): aquí se hace lo mismo, de una en una. Con las reglas de Fallas y refuerzos del 22/12/2026 sale limpia más o menos la mitad.
  const c = { anyo: 2027, vacaciones: apr.vacaciones, festivos: apr.festivos, negros: apr.negros, senalados: rec.senalados }; let a; for (let k = 1; k <= 12; k++) { a = M.auditar(M.generarLimpio(c, [c26], { ...limpio, semilla: k * 31 }), [c26]); if (!M.puntos(a)) break; }
  A.deepEqual(a.reglas.filter(r => r.estado !== 'ok').map(r => r.id + ': ' + r.casos[0].t), []);
});
test('W1 · Sabe cuándo un aviso de días negros es inevitable', () => { A.equal(M.negrosForzados(2028, [apr, c26]), 'siempre'); A.equal(M.negrosForzados(2028, [rec, c26]), 'parejas', 'sin avisos solo saltándose la regla de parejas'); A.equal(M.negrosForzados(2028, [rec, c26], null, { parejasAnyos: 0 }), false); A.equal(M.negrosForzados(2027, [c26]), false); });
test('Parejas: Nochebuena-Navidad y Año Nuevo-Nochevieja se informan como preferencia, sin contar como aviso', () => {
  const r = regla(rec, 'pareja'); A.equal(r.estado, 'ok'); A.equal(r.casos.length, 1); A.match(r.casos[0].t, /Navidad \(25\/12\): el turno A hizo Nochebuena en 2026/); A.match(r.resumen, /preferencia/); A.equal(regla(apr, 'pareja').casos.length, 0);
});
const diezAnyos = (base, reglas) => {
    const H = [c26, base]; for (let y = 2028; y < 2038; y++) { const prev = H.slice().reverse().slice(0, 5), c = M.prepararAnyo(y, prev, 4, reglas), n = M.fechas.idx(y + '-12-31') + 1; let s = Array(n).fill('-'); c.fijos.forEach(x => { s[M.fechas.idx(x.f)] = x.turno; }); H.push({ anyo: y, vacaciones: c.vacaciones, festivos: c.festivos, negros: c.negros, senalados: c.senalados, titular: s.join(''), refuerzo: Array(n).fill('') }); }
    const q = (c, m) => c.titular[M.fechas.idx(c.anyo + '-' + m)], mal = [];
    for (let i = 2; i < H.length; i++) {
      const nav = ['12-24', '12-25', '12-31'].map(m => q(H[i - 1], m)).concat(['01-01', '01-06'].map(m => q(H[i], m))); A.equal(new Set(nav).size, 5, `Navidad ${H[i].anyo - 1}-${H[i].anyo}: ${nav.join('')}`);
      A.equal(new Set(['12-24', '12-25', '12-31'].map(m => q(H[i], m))).size, 3, `diciembre de ${H[i].anyo}`);
      for (const b of [H[i - 1], H[i - 2]]) { for (const m of ['01-01', '01-06', '03-19', '12-24', '12-25', '12-31']) if (q(H[i], m) === q(b, m)) mal.push(`${m} ${b.anyo}-${H[i].anyo}`); for (const m of ['03-19', '03-20']) if (['03-19', '03-20'].some(k => q(b, k) === q(H[i], m))) mal.push(`fallas ${b.anyo}-${H[i].anyo}`); }
      if (i < 8) { const tot = M.TURNOS.map(t => H.slice(Math.max(0, i - 5), i + 1).reduce((a, c) => a + c.negros.filter(x => c.titular[M.fechas.idx(x.f)] === t).length, 0)); if (Math.max(...tot) - Math.min(...tot) > 1) mal.push('desigual ' + H[i].anyo); }
    }
    return mal;
};
test('W4 y W5 · Diez años seguidos: nunca dos días negros en la misma Navidad, y casi nada se repite ni se desiguala', () => {
  // Con la Navidad como norma y la regla de parejas a dos años no siempre hay salida perfecta: se admiten como mucho dos avisos en diez años (25/12/2026).
  for (const base of [rec, lee('cpbv-2027-aprobado')]) { const mal = diezAnyos(base); A.ok(mal.length <= 2, base.id + ': ' + mal.join(', ')); }
});
test('Parejas a 1 año: diez años con como mucho un aviso de días negros', () => {
  for (const base of [rec, lee('cpbv-2027-aprobado')]) { const mal = diezAnyos(base, { parejasAnyos: 1 }); A.ok(mal.length <= 1, base.id + ': ' + mal.join(', ')); }
});
test('Navidad antes que víspera: 2028 tras el firmado con las vacaciones en el puesto siguiente no rompe la Navidad, y el 1 de enero siguiente llega libre', () => {
  const idt = lee('cpbv-2027-aprobado'), y = 2028, prev = [idt, c26], vac = M.ajustarVacaciones(M.vacacionesRotadas(idt, y, 1), y, idt).vacaciones;
  A.throws(() => M.planificar(y, vac, prev, {}), /No hay reparto posible/, 'sin admitir la víspera de vacaciones no hay reparto');
  const plan = M.planificar(y, vac, prev, { conVispera: true }); A.ok(plan.siguiente && plan.siguiente.length === 2, 'el plan dice quién hace el 1 y el 6 de enero de 2029');
  const cfg = { anyo: y, vacaciones: vac, festivos: M.festivosPorDefecto(y), negros: M.negrosPorDefecto(y), senalados: [{ f: y + '-03-20', n: 'Día siguiente a San José' }] };
  const g = M.generarLimpio(cfg, prev, { ajustar: false, intentos: 2, pasos: 250000, pasos2: 900000, vueltas: 1, msReparar: 3000, semilla: 7 }), a = M.auditar(g, prev);
  A.equal(regla(g, 'navidad-doble', prev).estado, 'ok'); A.equal(a.resumen.fallan, 0, JSON.stringify(a.reglas.filter(r => r.estado === 'falla').map(r => r.casos)));
  A.ok(g.titular.lastIndexOf(plan.siguiente[0]) <= g.titular.length - 4, `${plan.siguiente[0]} hace el 1/1/2029 y no puede trabajar en los tres últimos días de 2028`);
  A.equal(g.planDias, true, 'queda marcado que los días negros los decidió el plan');
  // Tras el decreto 1770, con C de vacaciones en Año Nuevo, solo se evita la Navidad doble aceptando avisos (repetir Año Nuevo, volver a los 3 días): se aceptan.
  const vac2 = M.ajustarVacaciones(M.vacacionesRotadas(apr, y, 1), y, apr).vacaciones, g2 = M.generarLimpio({ ...cfg, vacaciones: vac2 }, [apr, c26], { ajustar: false, intentos: 2, pasos: 250000, pasos2: 900000, vueltas: 1, msReparar: 3000, semilla: 7 });
  A.equal(M.auditar(g2, [apr, c26]).resumen.fallan, 0, 'decreto 1770 → 2028 con las vacaciones en el puesto siguiente: sin fallos');
});
test('Parejas configurables: desactivadas, diez años sin ningún día negro repetido ni desigualado; la revisión lo dice', () => {
  for (const base of [rec, lee('cpbv-2027-aprobado')]) A.deepEqual(diezAnyos(base, { parejasAnyos: 0 }), [], base.id);
  const g = require('./muestras/generado-2028.json'), P = [apr, c26], n = k => M.auditar(g, P, { parejasAnyos: k }).reglas.find(r => r.id === 'pareja');
  A.equal(n(2).casos.length, 1); A.equal(n(1).casos.length, 1); A.equal(n(0).casos.length, 0); A.equal(n(0).resumen, 'Desactivada en «Reglas»'); A.equal(M.REGLAS.parejasAnyos, 2, 'de serie, 2 años');
  A.equal(M.negrosForzados(2028, [lee('cpbv-2027-aprobado'), c26], null, { parejasAnyos: 0 }), false, 'sin parejas no hay aviso que solo se evite saltándoselas');
});
test('W6 · Fallas: como el servicio, el generador deja fuera a quien está de guardia, a quien entra al día siguiente y a quien sale de guardia esa mañana', () => {
  const i = M.fechas.idx('2027-03-19'), g = M.generar(cfg, [c26], { ...rapido, semilla: 4 }), fuera = [g.titular[i - 1], g.titular[i], g.titular[i + 1]]; A.equal(g.fallas.turnos.length, 3); A.deepEqual(g.fallas.turnos.filter(t => fuera.includes(t)), []); A.deepEqual(rec.fallas.turnos, ['A', 'C', 'D']);
  A.equal(regla(g, 'fallas', [c26]).estado, 'ok'); A.equal(regla(g, 'fallas-salida', [c26]).estado, 'ok'); const mal = { ...rec, fallas: { ...rec.fallas, turnos: ['A', 'B', 'D'] } }; A.equal(regla(mal, 'fallas', [c26]).estado, 'ok'); A.equal(regla(mal, 'fallas-salida', [c26]).estado, 'aviso'); A.equal(regla(mal, 'descanso-semanal', [c26]).estado, 'falla'); A.equal(regla(apr, 'fallas-salida', [c26]).estado, 'ok'); // el firmado: va E, B y D; F sale de guardia y no va // b11: guardia el 18, Fallas el 19, refuerzo el 21 y guardia el 23
});
test('Revisión: dos días negros de diciembre pasado no son un aviso de este año', () => {
  const p = copia(c26), pon3 = (f, t) => { const i = M.fechas.idx('2026-' + f); p.titular = p.titular.slice(0, i) + t + p.titular.slice(i + 1); }; pon3('12-24', 'F'); pon3('12-31', 'F'); A.equal(regla(rec, 'navidad-doble', [p]).casos.length, 0);
});
test('Vacaciones de un año nuevo: dice cuáles se han movido', () => { const c = M.prepararAnyo(2028, [apr, c26], 0), n = {}; for (const v of c.vacaciones) n[v.turno] = (n[v.turno] || 0) + M.fechas.idx(v.fin) - M.fechas.idx(v.ini) + 1; A.equal(new Set(Object.values(n)).size, 1); A.ok(c.ajustes.length); });

test('Descanso semanal estricto: cualquier periodo de 7 días, con la noche de Fallas de 20:00 a 5:00', () => {
  const r = regla(apr, 'descanso-semanal', [c26]); A.equal(r.estado, 'falla');
  A.deepEqual(r.casos.map(k => k.t.split(':')[0]).sort(), ['b43', 'c33', 'd53', 'e43']); // b43: Fallas el 19, guardia el 21 y refuerzo el 23
  A.equal(regla(rec, 'descanso-semanal', [c26]).estado, 'ok');
});

test('Tres fines de semana seguidos: enlaza con diciembre del año anterior', () => {
  const r = regla(apr, 'findes-seguidos', [c26]); A.deepEqual(r.casos.map(k => k.t.slice(0, 7)), ['Turno F']);
  const x = { ...apr, titular: apr.titular.slice(0, 8) + 'B' + apr.titular.slice(9) }; // el B también el sábado 9 de enero, tras el 27/12/2026 y el 2/1
  A.ok(regla(x, 'findes-seguidos', [c26]).casos.some(k => k.t.startsWith('Turno B')));
});

/* X11: calendario del tipo de 2026 (un turno fuera cada 14 días: 6 de descanso y 8 de vacaciones) */
test('X11 · el esqueleto de bloques reproduce 2026 y la propuesta A-1 día a día', () => {
  for (const c of [c26, a1]) {
    const t = M.tipoCalendario(c); A.equal(t.tipo, '1-4', c.nombre);
    const e = M.esqueleto14(c.anyo, t.orden, { base: t.base, fallas: t.fallas }); let iguales = 0; for (let i = e.base; i < e.base + 336; i++) if (e.titular[i] === c.titular[i]) iguales++;
    A.equal(iguales, 336, c.nombre); A.equal(e.vacaciones.filter(v => c.vacaciones.some(w => w.turno === v.turno && w.ini === v.ini && w.fin === v.fin)).length, 24, c.nombre);
  }
  A.equal(M.tipoCalendario(apr).tipo, 'mixto'); A.equal(M.tipoCalendario(rec).tipo, 'mixto');
});

test('X11 · la revisión del tipo 2026: refuerzos en descanso, Fallas y orden de los bloques', () => {
  A.equal(regla(c26, 'bloque-descanso', []).estado, 'ok'); A.equal(regla(c26, 'bloque-orden', []).estado, 'ok'); A.equal(regla(apr, 'bloque-descanso'), undefined); // solo en este tipo
  const t = M.tipoCalendario(c26), v = c26.vacaciones.slice().sort((a, b) => a.ini < b.ini ? -1 : 1)[3], i = M.fechas.idx(v.ini) - 3, x = copia(c26); // tres días antes de sus vacaciones: está de descanso
  x.refuerzo[i] = v.turno.toLowerCase() + '11'; A.equal(regla(x, 'bloque-descanso', []).estado, 'aviso');
  const y = copia(c26), j = M.fechas.idx(v.ini) - 2; y.titular = y.titular.slice(0, j) + v.turno + y.titular.slice(j + 1); A.equal(regla(y, 'bloque-orden', []).estado, 'aviso');
  const fi = M.fechas.idx('2026-03-19'), fuera = t.fuera[fi]; const z = copia(c26); z.fallas = { f: '2026-03-19', turnos: [fuera, ...M.TURNOS.filter(q => q !== fuera && q !== z.titular[fi] && q !== z.titular[fi + 1] && q !== z.titular[fi - 1]).slice(0, 2)], horas: 9 };
  A.ok(regla(z, 'fallas-fuera', []).casos.some(k => k.t.includes('descanso'))); A.equal(regla(apr, 'fallas-fuera'), undefined);
});

test('X11 · un 2027 del tipo 2026 generado: esqueleto intacto, sin refuerzos en descanso y sin normas incumplidas', () => {
  const cfg = M.prepararAnyo14(2027, [c26]); A.equal(cfg.tipo, '1-4'); A.equal(cfg.vacaciones.length, 24); A.equal(cfg.orden.length, 6);
  const g = M.generarLimpio(cfg, [c26], { ...rapido, semilla: 3, vueltas: 1, msReparar: 3000 });
  const e = M.esqueleto14(2027, cfg.orden); for (let i = e.base; i < e.base + 336; i++) A.equal(g.titular[i], e.titular[i], 'día ' + i);
  const a = M.auditar(g, [c26]); A.equal(a.resumen.fallan, 0, a.reglas.filter(r => r.estado === 'falla').map(r => r.id).join());
  A.equal(a.reglas.find(r => r.id === 'bloque-descanso').estado, 'ok'); A.equal(a.reglas.find(r => r.id === 'bloque-orden').estado, 'ok');
  const fi = M.fechas.idx('2027-03-19'), t = M.tipoCalendario(g); A.ok(!g.fallas.turnos.includes(t.fuera[fi]));
});


test('Días negros sin refuerzo, salvo que se permita en Reglas', () => {
  A.equal(regla(rec, 'ref-negros').estado, 'ok'); const q = copia(rec), i = M.fechas.idx('2027-01-06'); q.refuerzo[i] = 'a11';
  A.equal(regla(q, 'ref-negros').estado, 'falla'); A.equal(M.auditar(q, [], { refNegros: 1 }).reglas.find(r => r.id === 'ref-negros'), undefined);
});

test('Fallas · el generador prefiere a quien menos ha ido y a quien trabajó el 19 o el 20 el año pasado', () => {
  const i = M.fechas.idx('2027-03-19'), g = M.generar(cfg, [c26], { ...rapido, semilla: 5 }), cr = [c26.titular[M.fechas.idx('2026-03-19')], c26.titular[M.fechas.idx('2026-03-20')]];
  const libres = M.TURNOS.filter(t => t !== g.titular[i - 1] && t !== g.titular[i] && t !== g.titular[i + 1] && !g.vacaciones.some(v => v.turno === t && v.ini <= '2027-03-19' && v.fin >= '2027-03-19')); cr.filter(t => libres.includes(t)).forEach(t => A.ok(g.fallas.turnos.includes(t), t + ' trabajó la cremà o el día siguiente en 2026 y debe ir'));
  for (const j of [i, i + 1]) A.ok(!g.refuerzo[j], 'sin refuerzo el ' + (j - i + 19)); for (const x of g.negros) A.ok(!g.refuerzo[M.fechas.idx(x.f)], 'sin refuerzo en ' + x.f);
});

test('Fallas · van los turnos libres: avisa si uno que no trabaja el 18, el 19 ni el 20 se queda sin ir', () => {
  const q = { ...rec, fallas: { ...rec.fallas, turnos: ['A'] } }, r = regla(q, 'fallas-salida', [c26]); A.equal(r.estado, 'aviso'); A.ok(r.casos.some(k => /Turno C: no trabaja/.test(k.t)));
  A.equal(regla({ ...rec, fallas: { f: '2027-03-19', turnos: null } }, 'fallas-salida', [c26]).resumen, 'Sin comprobar: no se sabe qué turnos van');
});


test('Reglas que no tenían prueba propia: cada una detecta el fallo que dice detectar (auditoría del 23/12/2026)', () => {
  const dia = f => M.fechas.idx('2027-' + f), turnoDe = (c, i) => c.titular[i];
  const finesDeSemana = M.fechas.diasAnyo(2027), rojosFinde = [];
  for (let i = 0; i < finesDeSemana; i++) if ([0, 6].includes(new Date(Date.UTC(2027, 0, 1 + i)).getUTCDay())) rojosFinde.push(i);
  const casos = [
    // El turno que hizo un festivo en 2026 vuelve a hacer el festivo del mismo nombre en 2027
    ['festivo-repetido', c => { const n = rec.festivos.find(x => x.n === 'Asunción'), v = c26.festivos.find(x => x.n === 'Asunción');
      pon(c, n.f, c26.titular[M.fechas.idx(v.f)]); }],
    // A todos los refuerzos les queda un solo día libre después (su turno trabaja dos días más tarde)
    ['ref-descanso32', c => { const subs = ['11', '12', '13', '21', '22', '23', '31', '32', '33', '41', '42', '43', '51', '52', '53']; let k = 0;
      c.refuerzo = c.refuerzo.map((r, i) => r && i + 2 < c.titular.length ? turnoDe(c, i + 2).toLowerCase() + subs[k++ % 15] : r); }],
    // Una persona acumula sus refuerzos en fin de semana
    ['ref-rojos', c => { const s = 'b11', finde = new Set(rojosFinde); for (const i of rojosFinde) { if (c.refuerzo[i] && c.refuerzo[i] !== s && turnoDe(c, i) !== 'B') {
      const j = c.refuerzo.findIndex((x, ix) => x === s && !finde.has(ix)); if (j < 0) break; c.refuerzo[j] = c.refuerzo[i]; c.refuerzo[i] = s; } } }],
    // El turno B hace ocho días de fin de semana más que le tocaban a otros
    ['rojos-acumulado', c => { rojosFinde.filter(i => turnoDe(c, i) !== 'B').slice(0, 8).forEach(i => pon(c, M.fechas.fecha(2027, i), 'B')); }],
    ['finde', c => { rojosFinde.filter(i => turnoDe(c, i) !== 'B').slice(0, 8).forEach(i => pon(c, M.fechas.fecha(2027, i), 'B')); }]
  ];
  for (const [id, rompe] of casos) {
    A.equal(regla(rec, id).estado, 'ok', `${id}: el recomendado no debería avisar`);
    const c = copia(rec); rompe(c); A.notEqual(regla(c, id).estado, 'ok', `${id}: no detecta el fallo`);
  }
  // Turno corto: si el año anterior el corto fue el mismo que este año, avisa
  const corto = M.TURNOS.find(t => M.contadores(rec).turnos[t].titulares === 60), p = copia(c26);
  A.equal(regla(rec, 'turno-corto').estado, 'ok', 'turno-corto: el recomendado no debería avisar');
  const corto26 = M.TURNOS.find(t => M.contadores(c26).turnos[t].titulares === 60), i = p.titular.indexOf(corto);
  p.titular = p.titular.slice(0, i) + corto26 + p.titular.slice(i + 1); // un día de «corto» pasa a «corto26»: ahora el corto de 2026 es el mismo que el de 2027
  A.equal(M.contadores(p).turnos[corto].titulares, 60, 'la preparación deja corto en 2026 al mismo turno que en 2027');
  A.notEqual(regla(rec, 'turno-corto', [p]).estado, 'ok', 'turno-corto: no detecta que repite');
});
test('Firmado 2027 (IDT.2027.01): Fallas de 19:00 a 7:00; d33 descansa 11 h; f33 el 20/03; b33, b43 y e43 sin 36 h', () => {
  const idt = lee('cpbv-2027-aprobado'), a = M.auditar(idt, [c26], {}), r = id => a.reglas.find(x => x.id === id);
  A.equal(idt.fallas.inicio, 19); A.equal(idt.fallas.horas, 12);
  A.equal(r('fallas').estado, 'ok', '12 h no es un fallo: el acuerdo paga 9 h, se trabajen las que se trabajen'); A.match(r('fallas').resumen, /de 19:00 a 7:00, 12 h/);
  A.deepEqual(r('descanso12').casos.map(c => c.t), ['d33: sale de guardia el 19/03 a las 8:00 y entra a la noche de Fallas a las 19:00, 11 h de descanso']);
  A.deepEqual(r('fallas-refuerzo').casos.map(c => c.f), ['2027-03-20']); A.deepEqual(r('descanso-semanal').casos.map(c => c.t.split(':')[0]).sort(), ['b33', 'b43', 'e43']);
  A.equal(a.reglas.filter(x => x.grupo === 'norma' && x.estado === 'falla').length, 4, 'descanso12, fallas-refuerzo, descanso-semanal y navidad-doble (A: Nochebuena 2026 y Año Nuevo 2027)');
  A.equal(r('navidad-doble').estado, 'falla');
  const sin = { ...idt, fallas: { ...idt.fallas, inicio: undefined, horas: undefined } }; A.equal(regla(sin, 'descanso12', [c26]).casos.length, 0, 'sin horario, de 20:00 a 5:00: 12 h justas');
});
test('Margen de la jornada: entre qué horas genera sin bloquearse (comprobado contra el generador)', () => {
  for (const y of [2027, 2028]) { const m = M.margenJornada(y, M.REGLAS); A.deepEqual([m.temporada.min, m.temporada.max, m.general.min, m.general.max], [1608, 1656, 1560, 1656], String(y)); }
  const f3 = M.margenJornada(2027, { ...M.REGLAS, formacion: 3 }); A.deepEqual([f3.temporada.min, f3.temporada.max], [1632, 1680], 'una guardia más de formación mueve el margen 24 h');
  A.equal(M.margenJornada(2027, M.REGLAS).dentro(1632.5, 'temporada'), true); A.equal(M.margenJornada(2027, M.REGLAS).dentro(1607.5, 'temporada'), false); A.equal(M.margenJornada(2027, M.REGLAS).dentro(1607.5, 'igual'), true);
  const rapido = { intentos: 1, pasos: 40000, pasos2: 80000 }, c27 = lee('cpbv-2027-aprobado'), cfg28 = { anyo: 2028, vacaciones: M.vacacionesRotadas(c27, 2028), festivos: M.festivosPorDefecto(2028), negros: M.negrosPorDefecto(2028), senalados: [] };
  for (const [j, bien] of [[1607.5, false], [1608, true], [1655.5, true], [1656, false]]) { let ok = true; try { M.generar({ ...cfg28, reglas: { jornada: j } }, [c27, c26], rapido); } catch (e) { ok = false; } A.equal(ok, bien, `${j} h en 2028`); }
});
test('Descanso semanal de serie: 36 h (decisión del 24/12/2026; el Decreto 42/2019 pide 48 h, o 36 h como mínimo negociado)', () => {
  A.equal(M.REGLAS.descansoSemanalH, 36);
  const idt = lee('cpbv-2027-aprobado'), con = h => M.auditar(idt, [c26], { descansoSemanalH: h }).reglas.find(r => r.id === 'descanso-semanal').casos.map(c => c.t.split(':')[0]).sort();
  A.deepEqual(con(32), ['b43', 'e43']); A.deepEqual(con(36), ['b33', 'b43', 'e43'], 'b33: del 18/03 a las 8:00 a la noche de Fallas (19:00) solo hay 35 h'); A.deepEqual(con(48), ['b33', 'b43', 'd33', 'e43']);
  A.equal(regla(lee('cpbv-2026'), 'descanso-semanal', []).estado, 'ok', 'el de 2026 cumple las 36 h'); A.equal(regla(rec, 'descanso-semanal', [c26]).estado, 'ok', 'el corregido de 2027 cumple las 36 h');
});
