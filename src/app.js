const M = window.Motor, FX = M.fechas, T = M.TURNOS, $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'], DS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const larga = f => { const y = +f.slice(0, 4), i = FX.idx(f); return `${DIAS[FX.semana(y, i)]} ${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1].toLowerCase()}`; };
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

/* ---------- estado ---------- */
const FIJOS = JSON.parse($('datos').textContent), CLAVE = 'cpbv-calendarios-v1', leeLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, ponLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: vale para esta visita */ } };
let mios = []; try { mios = (JSON.parse(localStorage.getItem(CLAVE)) || []).map(limpia).filter(Boolean); } catch (e) { mios = []; }
const E = { id: leeLS('cpbv-ultimo', 'cpbv-2027-aprobado'), vista: 'inicio', ver: '', dia: null, atras: [], comp: null, calor: 'cuantos', subSel: '', cand: [] };
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(mios)); } catch (e) { aviso('Este navegador no deja guardar. Usa Descargar, «Copia para esta aplicación», para no perder los cambios.'); } };
const todos = () => FIJOS.concat(mios), busca = id => todos().find(c => c.id === id), act = () => busca(E.id) || FIJOS[0];
/* Un calendario importado o guardado se reconstruye campo a campo: lo que no tenga la forma correcta se descarta. No puede traer normas relajadas, solo la jornada. */
const LIMITES = [['descansoMinH', 0, 48], ['descansoSemanalH', 0, 72], ['maxMes', 4, 15], ['vacMinDias', 1, 30], ['separacionRefuerzos', 0, 120]];
function limpia(c) {
  try {
    if (!c || !Number.isInteger(c.anyo) || c.anyo < 2000 || c.anyo > 2100) return null; const n = FX.diasAnyo(c.anyo), f = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x && +x.slice(0, 4) === c.anyo;
    if (typeof c.titular !== 'string' || c.titular.length !== n || !/^[A-F]+$/.test(c.titular) || !Array.isArray(c.refuerzo) || c.refuerzo.length !== n || !c.refuerzo.every(r => r === null || typeof r === 'string' && /^[a-f][1-5][1-3]$/.test(r))) return null;
    if (!Array.isArray(c.vacaciones) || !c.vacaciones.every(v => T.includes(v.turno) && f(v.ini) && f(v.fin) && v.ini <= v.fin)) return null;
    const txt = (x, d) => typeof x === 'string' ? x.slice(0, 160) : d, dias = L => Array.isArray(L) ? L.filter(x => x && f(x.f)).map(x => ({ f: x.f, n: txt(x.n, '') })) : [];
    if (!dias(c.negros).length || !dias(c.festivos).length) return null;
    const num = (x, a, b) => typeof x === 'number' && x >= a && x <= b, r = c.reglas, ft = c.fallas && Array.isArray(c.fallas.turnos) && c.fallas.turnos.every(t => T.includes(t)) ? c.fallas.turnos.slice() : null;
    const k = { id: /^(mio|gen)-[\w-]+$/.test(c.id) ? c.id : 'mio-' + Date.now(), nombre: txt(c.nombre, 'Importado').slice(0, 80), anyo: c.anyo, estado: ['borrador', 'aprobado'].includes(c.estado) ? c.estado : 'propuesta', origen: ['subido', 'copia', 'generado'].includes(c.origen) ? c.origen : /^gen-/.test(c.id) ? 'generado' : c.estado === 'borrador' ? 'copia' : 'subido', fuente: txt(c.fuente, ''), titular: c.titular, refuerzo: c.refuerzo.slice(),
      vacaciones: c.vacaciones.map(v => ({ turno: v.turno, ini: v.ini, fin: v.fin })), festivos: dias(c.festivos), negros: dias(c.negros), senalados: dias(c.senalados), fallas: { f: c.anyo + '-03-19', turnos: ft, horas: c.fallas && num(c.fallas.horas, 0, 24) ? c.fallas.horas : null, ...(c.fallas && num(c.fallas.inicio, 0, 23) ? { inicio: c.fallas.inicio } : {}) } };
    if (r && num(r.jornada, 500, 3000) && num(r.formacion, 0, 6) && num(r.agp, 0, 6)) { k.reglas = { jornada: r.jornada, formacion: r.formacion, agp: r.agp }; for (const [q, a, b] of LIMITES) if (num(r[q], a, b)) k.reglas[q] = r[q]; }
    M.auditar(k, []); return k;
  } catch (e) { return null; }
}
/* De cada año cuenta un solo calendario: el que elija la persona; si no elige, el aprobado. */
const cuenta = leeLS('cpbv-cuenta-v1', {}), historia = anyo => M.historia(todos(), anyo, cuenta), previos = anyo => historia(anyo).cals;
const ponCuenta = (y, id) => { cuenta[y] = id; ponLS('cpbv-cuenta-v1', cuenta); cache.clear(); };
/* Quitar un calendario tuyo (subido, copiado o generado). Los de base no se pueden quitar. */
const quitaCal = id => { const c = mios.find(x => x.id === id); if (!c) return null; mios = mios.filter(x => x !== c); for (const y in cuenta) if (cuenta[y] === id) delete cuenta[y]; ponLS('cpbv-cuenta-v1', cuenta); if (E.serie) E.serie = E.serie.filter(x => x !== id);
  if (E.id === id) { E.id = FIJOS[0].id; E.atras = []; ponLS('cpbv-ultimo', E.id); } // «Deshacer» no puede pasar los cambios de uno borrado a otro
  if (E.an) { E.an = E.an.filter(x => x !== id); ponLS('cpbv-analisis', E.an); }
  if (G && G.partir === id) { G.partir = ''; if (G.modo === 'base') { G.modo = 'temporada'; G.ref = refPor('temporada'); } }
  cache.clear(); guarda(); return c; };
/* Qué es cada calendario, dicho en claro. */
const FIJO = {
  'cpbv-2027-recomendado': ['Nuestra propuesta', 'El primer firmado (Decreto 1770), rehecho sin errores: cumple las normas y todos los criterios de reparto, y compensa lo que cada turno trabajó en 2026. No es oficial.'],
  'cpbv-2027-aprobado': ['Firmado', 'El calendario oficial de 2027: IDT.2027.01, firmado por la Inspección Jefe el 23 de diciembre de 2026. Opera desde el 1 de enero, en lugar del del Decreto 2026-1770, y está pendiente de nuevo decreto.'],
  'cpbv-2027-decreto-1770': ['Anterior', 'El primer calendario de 2027 (Decreto 2026-1770, de 18 de diciembre de 2026). El IDT.2027.01 lo corrige y opera en su lugar desde el 1 de enero.'],
  'cpbv-2027-propuesta-b13': ['Propuesta anterior', 'La B-1.3, una de las que se manejaron antes de aprobar el calendario.'],
  'cpbv-2027-propuesta-a1': ['Propuesta anterior', 'La A-1, una de las que se manejaron antes de aprobar el calendario.'],
  'cpbv-2026': ['Firmado', 'El calendario oficial de 2026. Sirve de punto de partida para repartir 2027.'] };
const tipo = c => FIJO[c.id] || (c.origen === 'generado' ? ['Generado', c.fuente || 'Lo ha hecho el generador de esta aplicación.'] : c.origen === 'copia' ? ['Tu copia', c.fuente || 'Copia que has editado a mano.'] : c.estado === 'aprobado' ? ['Firmado, subido por ti', c.fuente || 'Lo has subido tú como calendario oficial.'] : ['Subido por ti', c.fuente || 'Calendario que has cargado en este navegador.']);
/* Cifras de las reglas que ha cambiado la persona en «Reglas». Las del propio calendario, si las tiene, mandan. */
let RU = leeLS('cpbv-reglas', {}); const reglasDe = c => ({ ...RU, ...(c.reglas || {}) });
const cache = new Map(); const audita = c => { const p = previos(c.anyo), k = c.id + '|' + p.map(x => x.id) + '|' + (c.v || 0) + '|' + JSON.stringify(RU); if (!cache.has(k)) cache.set(k, M.auditar(c, p, reglasDe(c))); return cache.get(k); };

let tAviso; function aviso(t) { const e = $('tip'); e.textContent = t; e.style.cssText = 'display:block;left:50%;bottom:24px;transform:translateX(-50%)'; clearTimeout(tAviso); tAviso = setTimeout(() => e.style.display = 'none', 4200); }
async function descarga(nombre, datos, tipo) {
  try { if (window.claude && window.claude.use) { const d = await window.claude.use('downloads'); if (d) { await d.save({ filename: nombre, data: new Blob([datos], { type: tipo }) }); return; } } } catch (e) { aviso('No se ha guardado el fichero.'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([datos], { type: tipo })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- cabecera ---------- */
const VISTAS = [['inicio', 'Calendarios'], ['calendario', 'Calendario'], ['contadores', 'Análisis de datos'], ['reglas', 'Reglas'], ['generar', 'Generador de calendarios']];
const icono = { ok: '✔', aviso: '!', falla: '✘' };
function estadoDe(a) { const r = a.resumen; return r.fallan ? ['falla', pl(r.fallan, 'norma incumplida', 'normas incumplidas')] : r.avisan ? ['aviso', pl(r.avisan, 'punto a revisar', 'puntos a revisar')] : ['ok', 'Cumple todo']; }
const pill = a => { const [k, t] = estadoDe(a); return `<span class="pill ${k}">${icono[k]} ${t}</span>`; };
/* Tira del año: dónde caen los problemas. */
function tira(c) {
  const n = c.titular.length, m = {}; for (const r of audita(c).reglas) if (r.estado !== 'ok') for (const k of r.casos) if (k.f && +k.f.slice(0, 4) === c.anyo) { const i = FX.idx(k.f); m[i] = m[i] === 'falla' ? 'falla' : r.estado; }
  let a = 0; const cortes = MES.map((_, q) => { const x = a; a += new Date(Date.UTC(c.anyo, q + 1, 0)).getUTCDate(); return x; }).slice(1), k = Object.keys(m).length;
  return `<svg class="tira" viewBox="0 0 ${n} 14" preserveAspectRatio="none" role="img" aria-label="${k ? pl(k, 'día con algo que revisar', 'días con algo que revisar') : 'Ningún día con problemas'}"><rect width="${n}" height="14" class="t0"/>${cortes.map(x => `<rect x="${x}" width=".8" height="14" class="t1"/>`).join('')}${Object.entries(m).map(([i, e]) => `<rect x="${i - .5}" width="2" height="14" class="${e}"/>`).join('')}</svg>`;
}
function cabecera() {
  const c = act(), [t, d] = tipo(c); $('nav').innerHTML = VISTAS.map(([k, n]) => `<button role="tab" data-v="${k}" aria-selected="${k === E.vista}">${n}</button>`).join('');
  $('actual').hidden = ['inicio', 'generar', 'mio', 'reglas', 'contadores'].includes(E.vista); $('a-tipo').textContent = `${t}, ${c.anyo}`; $('a-nombre').textContent = c.nombre; $('a-desc').textContent = d; $('estado').innerHTML = pill(audita(c)); $('a-tira').innerHTML = tira(c); $('borrar').hidden = !mios.includes(c); if ($('borrar').dataset.de !== c.id) { $('borrar').dataset.de = c.id; delete $('borrar').dataset.ok; $('borrar').textContent = 'Eliminar'; }
}
const ir = v => { if (location.hash.slice(1) === v) ruta(); else location.hash = v; };
const abreCal = (id, v = 'calendario') => { E.id = id; E.atras = []; ponLS('cpbv-ultimo', id); cerrar(); if (v === 'calendario') E.panel = !esMovil(); ir(v); scrollTo(0, 0); }; // en ordenador, la revisión se abre al lado
$('nav').onclick = e => { const v = e.target.dataset.v; if (v) ir(v); };
$('a-cambiar').onclick = () => ir('inicio');

/* ---------- cuadrante ---------- */
function casosPorDia(a) { const m = {}; for (const r of a.reglas) if (r.estado !== 'ok') for (const c of r.casos) if (c.f) (m[c.f] = m[c.f] || []).push([r, c]); return m; }
function vistaCuadro() {
  const c = act(), a = audita(c), P = M.preparar(c), y = c.anyo, mal = casosPorDia(a), yo = E.ver, turno = yo ? yo[0].toUpperCase() : '', esSub = yo.length === 3;
  const sen = new Set((c.senalados || []).map(x => FX.idx(x.f))), cl = i => P.negro[i] || sen.has(i) ? 'n' : P.rojo[i] ? 'r' : '';
  const mioT = i => yo && c.titular[i] === turno, mioR = i => yo && c.refuerzo[i] && (esSub ? c.refuerzo[i] === yo : c.refuerzo[i][0].toUpperCase() === turno);
  const v0 = $('ver').innerHTML; if (!v0) $('ver').innerHTML = '<option value="">Todo el servicio</option>' + T.map(t => `<optgroup label="Turno ${t}"><option value="${t}">Turno ${t} completo</option>${M.subindices(t).map(s => `<option value="${s}">${s}</option>`).join('')}</optgroup>`).join('');
  $('ver').value = yo; const cu = document.body.classList; cu.toggle('per', !!yo);

  const col = i => i; let h = `<table class="cuad"><thead><tr><th class="m"></th>${Array.from({ length: 37 }, (_, k) => `<th${k % 7 > 4 ? ' class="f"' : ''}>${DS[k % 7]}</th>`).join('')}</tr></thead>`, i0 = 0, mv = '';
  for (let m = 0; m < 12; m++) {
    const nd = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), w = FX.semana(y, i0), R = ['', '', ''];
    for (let k = 0; k < 37; k++) { const i = i0 + k - w; if (k < w || k >= w + nd) { R[0] += '<td class="o"></td>'; R[1] += '<td class="o"></td>'; R[2] += '<td class="o"></td>'; continue; }
      const f = FX.fecha(y, i), q = cl(i), z = mal[f] ? ' mal' : ''; R[0] += `<td class="${q}">${i - i0 + 1}</td>`;
      R[1] += `<td class="${q}${mioT(i) ? ' yo' : ''}${z}" data-i="${i}">${c.titular[i]}</td>`; R[2] += `<td class="${q}${mioR(i) ? ' yo' : ''}" data-i="${i}">${c.refuerzo[i] || ''}</td>`; }
    /* franjas de vacaciones; si dos turnos coinciden, dos filas */
    const filas = []; for (const v of c.vacaciones) { const p = Math.max(FX.idx(v.ini), i0), u = Math.min(FX.idx(v.fin), i0 + nd - 1); if (p > u) continue; let k = filas.findIndex(L => L.every(z => p > z[1] || u < z[0])); if (k < 0) k = filas.push([]) - 1; filas[k].push([p, u, v.turno]); }
    if (!filas.length) filas.push([]);
    h += `<tbody${m === 7 ? ' class="corte"' : ''}><tr class="d"><th class="m" scope="row">${MES[m]}</th>${R[0]}</tr><tr class="t"><th class="m">Turno</th>${R[1]}</tr><tr class="x"><th class="m">Refuerzo</th>${R[2]}</tr>`;
    for (const L of filas) { L.sort((a, b) => a[0] - b[0]); let k = 0, s = ''; for (const [p, u, t] of L) { const c0 = p - i0 + w; if (c0 > k) s += '<td></td>'.repeat(c0 - k); s += `<td colspan="${u - p + 1}" class="v${t.toLowerCase()}">${u - p > 1 ? 'Vac ' + t : t}</td>`; k = c0 + u - p + 1; } s += '<td></td>'.repeat(37 - k); h += `<tr class="v"><th class="m">Vacaciones</th>${s}</tr>`; }
    h += '</tbody>';
    mv += `<div class="mes"><h3>${MES[m]}</h3><div class="g">${DS.map(d => `<b>${d}</b>`).join('')}${w ? `<span style="grid-column:span ${w}"></span>` : ''}${Array.from({ length: nd }, (_, d) => { const i = i0 + d, vt = T.find(t => P.vac[t][i]); return `<button data-i="${i}" class="${cl(i)}${mioT(i) || mioR(i) ? ' yo' : ''}${mal[FX.fecha(y, i)] ? ' mal' : ''}" aria-label="${larga(FX.fecha(y, i))}"><small>${d + 1}</small><strong>${c.titular[i]}</strong><em>${c.refuerzo[i] || ''}</em>${vt ? `<span class="v${vt.toLowerCase()}" style="font-size:11px;border-radius:2px;padding:1px 4px">V ${vt}</span>` : ''}</button>`; }).join('')}</div></div>`;
    i0 += nd;
  }
  $('cuadro').innerHTML = h + '</table>'; $('meses').innerHTML = mv;
  $('imp').innerHTML = `<h2>Calendario general de guardias ${y}</h2><p>${esc(c.nombre)}${c.estado === 'aprobado' ? '' : ' · Propuesta de trabajo, no es un documento oficial'}${yo ? ' · ' + (esSub ? 'subíndice ' : 'turno ') + yo : ''}</p>`;
  const ob = M.guardiasObjetivo(Object.assign({}, M.REGLAS, c.reglas)), ft = c.fallas && c.fallas.turnos ? `Noche de Fallas (19 de marzo, ${M.horasFallas(c.fallas).texto}): refuerzan los turnos ${c.fallas.turnos.join(', ')}.` : '';
  $('imp-nota').innerHTML = `<p><b>Nota.</b> Cada persona hace ${ob} guardias de 24 h: las de su turno y los refuerzos de su subíndice (en minúscula). Aparte van las guardias de formación y de asuntos propios. ${ft} Días negros en negro; sábados, domingos y festivos en rojo.</p>${textoCompensa(c, true)}`;
  let lead = '';
  if (yo) { const k = a.contadores.turnos[turno]; if (esSub) { const s = a.contadores.sub[yo] || { dias: [], rojos: 0 }; lead = `${yo}: ${k.titulares} guardias del turno ${turno} y ${pl(s.dias.length, 'refuerzo', 'refuerzos')} (${s.dias.map(i => FX.corta(FX.fecha(y, i))).join(', ') || 'ninguno'}). En sábado, domingo, festivo o día negro: ${k.rojos + s.rojos}. Días de vacaciones: ${k.vacDias}.`; }
    else lead = `Turno ${turno}: ${k.titulares} guardias, ${k.rojos} en día rojo (sábado, domingo, festivo o día negro), ${pl(k.negros.length, 'día negro', 'días negros')}${k.negros.length ? ' (' + k.negros.map(FX.corta).join(', ') + ')' : ''} y ${k.vacDias} días de vacaciones.`; }
  $('cal-lead').textContent = lead; $('cal-lead').hidden = !lead; $('x-ics').hidden = !esSub; $('deshacer').disabled = !E.atras.length; $('x-print').hidden = !!(window.claude && window.claude.use);
  $('leyenda').innerHTML = '<span><i style="background:var(--rojo)"></i>Sábado, domingo o festivo</span><span><i style="background:var(--negro)"></i>Día negro</span><span><i style="box-shadow:inset 0 0 0 2px #f2a600"></i>Día con algún punto a revisar</span><span>Toca un día para verlo o cambiarlo</span>' + (ft ? `<span>${ft}</span>` : '') + (yo ? '<span><i style="background:var(--sel)"></i>Guardia</span><span><i style="background:#6a4ce2"></i>Refuerzo</span>' : '');
}
$('ver').onchange = e => { E.ver = e.target.value; vistaCalendario(); };
for (const id of ['cuadro', 'meses']) $(id).onclick = e => { const d = e.target.closest('[data-i]'); if (d) abrir(+d.dataset.i); };

/* ---------- ficha del día y edición ---------- */
function abrir(i) {
  E.dia = i; const c = act(), a = audita(c), P = M.preparar(c), f = FX.fecha(c.anyo, i), vac = T.filter(t => P.vac[t][i]), casos = casosPorDia(a)[f] || [];
  $('ficha').hidden = false;
  $('ficha').innerHTML = `<div style="display:flex;justify-content:space-between;gap:10px;align-items:start"><h2 style="font-size:24px">${larga(f)[0].toUpperCase() + larga(f).slice(1)}</h2><button class="b" id="cierra" aria-label="Cerrar">Cerrar</button></div>
  <dl>${P.nombre[i] ? `<dt>Festivo</dt><dd>${esc(P.nombre[i])}</dd>` : ''}<dt>De guardia</dt><dd>Turno ${c.titular[i]}</dd><dt>Refuerzo</dt><dd>${c.refuerzo[i] || 'Ninguno'}</dd><dt>De vacaciones</dt><dd>${vac.length ? 'Turno ' + vac.join(' y ') : 'Nadie'}</dd></dl>
  ${casos.map(([r, k]) => `<p class="nota${r.estado === 'falla' ? ' error' : ''}">${esc(k.t)}</p>`).join('')}
  <h3>Cambiar este día</h3><div class="dos"><label class="campo">Turno de guardia<select id="e-t">${T.map(t => `<option${t === c.titular[i] ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="campo">Refuerzo<select id="e-r"><option value="">Ninguno</option>${T.map(t => `<optgroup label="Turno ${t}">${M.subindices(t).map(s => `<option${s === c.refuerzo[i] ? ' selected' : ''}>${s}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
  <div class="dos"><label class="campo">Intercambiar con el día<input type="date" id="e-f" min="${c.anyo}-01-01" max="${c.anyo}-12-31"></label><label class="campo">Qué se intercambia<select id="e-q"><option value="t">Turno</option><option value="r">Refuerzo</option></select></label></div>
  <button class="b pri" id="e-ok">Intercambiar</button>
  ${f.slice(5) === '03-19' ? `<fieldset class="fallas"><legend>Turnos que refuerzan esta noche (${M.horasFallas(c.fallas).texto})</legend>${T.map(t => `<label><input type="checkbox" data-t="${t}"${c.fallas?.turnos?.includes(t) ? ' checked' : ''}> ${t}</label>`).join('')}</fieldset>` : ''}
  ${casos.length ? '<button class="b" id="e-arregla">Buscar un cambio que lo arregle</button>' : ''}
  <p class="peq mut">${mios.includes(c) ? 'Los cambios se guardan en este navegador.' : 'Al cambiar algo se crea una copia tuya. El original no se toca.'}</p>`;
  if ($('e-arregla')) $('e-arregla').onclick = () => { cerrar(); abreAsistente(); pregunta(`Arregla el ${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1].toLowerCase()}`); };
  $('cierra').onclick = cerrar; $('e-t').onchange = e => cambia(k => { k.titular = k.titular.slice(0, i) + e.target.value + k.titular.slice(i + 1); }); $('e-r').onchange = e => cambia(k => { k.refuerzo[i] = e.target.value || null; });
  const ff = document.querySelector('#ficha .fallas'); if (ff) ff.onchange = () => { const L1 = [...ff.querySelectorAll('input:checked')].map(x => x.dataset.t); cambia(k => { k.fallas = { ...(k.fallas || {}), f: c.anyo + '-03-19', turnos: L1.length ? L1 : null, horas: L1.length ? (k.fallas && k.fallas.horas) || 9 : null }; }); };
  $('e-ok').onclick = () => { const v = $('e-f').value; if (!v || +v.slice(0, 4) !== c.anyo) return aviso('Elige una fecha del mismo año.'); const j = FX.idx(v), q = $('e-q').value; if (j === i) return;
    cambia(k => { if (q === 't') { const s = k.titular.split('');[s[i], s[j]] = [s[j], s[i]]; k.titular = s.join(''); } else [k.refuerzo[i], k.refuerzo[j]] = [k.refuerzo[j], k.refuerzo[i]]; }); };
}
const cerrar = () => { $('ficha').hidden = true; E.dia = null; };
function cambia(fn) {
  let c = act();
  if (!mios.includes(c)) { c = JSON.parse(JSON.stringify(c)); c.id = 'mio-' + Date.now(); c.fuente = `Copia editada a mano de «${c.nombre}».`; c.nombre = 'Copia de ' + c.nombre; c.estado = 'borrador'; c.origen = 'copia'; mios.push(c); E.id = c.id; E.atras = []; }
  const antes = audita(c).resumen; E.atras.push({ titular: c.titular, refuerzo: c.refuerzo.slice(), fallas: JSON.parse(JSON.stringify(c.fallas || null)) }); fn(c); c.v = (c.v || 0) + 1; guarda(); pinta(); if (E.dia !== null) abrir(E.dia);
  const d = audita(c).resumen; aviso(d.fallan > antes.fallan ? 'Ese cambio incumple una norma. Mira «Revisión» o pulsa Deshacer.' : d.fallan + d.avisan < antes.fallan + antes.avisan ? 'El calendario mejora.' : 'Cambio hecho.');
}
$('deshacer').onclick = () => { const c = act(); if (!mios.includes(c)) { E.atras = []; return pinta(); } const p = E.atras.pop(); if (p) { Object.assign(c, p); c.v = (c.v || 0) + 1; guarda(); pinta(); if (E.dia !== null) abrir(E.dia); } };
$('borrar').onclick = () => { const c = act(); if (!$('borrar').dataset.ok) { $('borrar').dataset.ok = 1; $('borrar').textContent = '¿Seguro? Eliminar'; setTimeout(() => { delete $('borrar').dataset.ok; $('borrar').textContent = 'Eliminar'; }, 3000); return; } delete $('borrar').dataset.ok; $('borrar').textContent = 'Eliminar'; quitaCal(c.id); abreCal(FIJOS[0].id, 'inicio'); };

/* ---------- exportar ---------- */
$('menu').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') $('menu').open = false; }); document.addEventListener('click', e => { if (!e.target.closest('#menu')) $('menu').open = false; });
const nomFich = c => 'Calendario ' + c.anyo + ' ' + c.nombre.normalize('NFD').replace(/[^\w .-]/g, '').slice(0, 60);
$('x-excel').onclick = () => { const c = act(); descarga(nomFich(c) + '.xlsx', window.Excel.calendario(M, c, audita(c)), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); };
$('x-json').onclick = () => descarga(nomFich(act()) + '.json', JSON.stringify(act(), null, 1), 'application/json');
$('x-print').onclick = () => window.print();
$('x-ics').onclick = () => bajaIcs(act(), E.ver);
function bajaIcs(c, s) { const t = s[0].toUpperCase(), ev = [], D = i => FX.fecha(c.anyo, 0) && new Date(Date.UTC(c.anyo, 0, 1) + i * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  c.titular.split('').forEach((x, i) => { const r = c.refuerzo[i] === s; if (x === t || r) ev.push(`BEGIN:VEVENT\r\nUID:${c.anyo}-${i}-${s}@calendario-cpbv\r\nDTSTAMP:${c.anyo}0101T000000Z\r\nDTSTART:${D(i)}T080000\r\nDTEND:${D(i + 1)}T080000\r\nSUMMARY:${r ? 'Refuerzo ' + s : 'Guardia turno ' + t}\r\nEND:VEVENT`); });
  c.vacaciones.filter(v => v.turno === t).forEach((v, k) => ev.push(`BEGIN:VEVENT\r\nUID:${c.anyo}-vac${k}-${s}@calendario-cpbv\r\nDTSTAMP:${c.anyo}0101T000000Z\r\nDTSTART;VALUE=DATE:${D(FX.idx(v.ini))}\r\nDTEND;VALUE=DATE:${D(FX.idx(v.fin) + 1)}\r\nSUMMARY:Vacaciones\r\nEND:VEVENT`));
  descarga(`Guardias ${c.anyo} ${s}.ics`, `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Calendario CPBV//ES\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`, 'text/calendar'); }

/* ---------- revisión ---------- */
function vistaRevision() {
  const c = act(), a = audita(c), r = a.resumen, bloque = (g, tit, sub) => { const L = a.reglas.filter(x => x.grupo === g), o = { falla: 0, aviso: 1, ok: 2 }; L.sort((p, q) => o[p.estado] - o[q.estado]);
    return `<div class="cab"><h2>${tit}</h2><span class="mut">${sub}</span></div>` + L.map(x => { const cab = `<span class="pill ${x.estado}">${icono[x.estado]} ${{ ok: 'Correcto', aviso: 'A revisar', falla: 'Incumple' }[x.estado]}</span><span class="tx"><b>${esc(x.nombre)}</b><small>${x.estado === 'ok' ? esc(x.resumen) : esc(x.base)}</small></span><span class="res">${x.estado === 'ok' ? '' : esc(x.resumen)}</span>`;
      return `<div class="regla">${x.casos.length ? `<details><summary>${cab}</summary><p class="pide">${esc(AYUDA[x.id] || '')} <span class="mut">Fuente: ${esc(x.base)}.</span></p>${x.estado === 'ok' ? '' : `<p class="pide"><b>Qué puedes hacer:</b> ${esc(REMEDIO[x.id] || REMEDIO.general)}</p>`}<ul>${x.casos.map(k => `<li>${k.f && +k.f.slice(0, 4) === c.anyo ? `<button class="ir" data-ir="${FX.idx(k.f)}">${FX.corta(k.f)}</button>` : '<span></span>'}<span>${esc(k.t)}</span></li>`).join('')}</ul></details>` : `<details><summary>${cab}</summary><p class="pide">${esc(AYUDA[x.id] || '')} <span class="mut">Fuente: ${esc(x.base)}.</span></p></details>`}</div>`; }).join(''); };
  const pv = previos(c.anyo);
  $('v-revision').innerHTML = `<div class="rev-cab"><span>Revisión</span><button class="b" id="r-cerrar">Cerrar</button></div><h2>${r.fallan ? pl(r.fallan, 'norma incumplida', 'normas incumplidas') + ' y ' : ''}${r.avisan ? pl(r.avisan, 'punto de reparto a revisar', 'puntos de reparto a revisar') : r.fallan ? 'reparto correcto' : 'Cumple todas las comprobaciones'}</h2>
  <p class="lead mut" style="margin-top:6px">${c.reglas ? `Jornada usada en este calendario: ${String(c.reglas.jornada).replace('.', ',')} h, ${c.reglas.formacion} guardias de formación y ${c.reglas.agp} de asuntos propios. ` : ''}${r.total} comprobaciones persona a persona (90 posiciones, ${FX.diasAnyo(c.anyo)} días). ${pv.length ? 'Años anteriores tenidos en cuenta: ' + pv.map(x => esc(x.nombre)).join(', ') + '.' : ''}</p>
  ${pv.length ? textoCompensa(c) : `<p class="nota">No está cargado el calendario de ${c.anyo - 1}. Sin él no se puede comprobar si alguien repite Navidad, Fallas o festivos, ni si el reparto compensa. <button class="ir" data-ini="1">Cargarlo</button></p>`}
  ${r.fallan + r.avisan ? `<div class="arregla"><div><h3>¿Tengo que hacer algo?</h3><p>${r.fallan ? 'Sí con las normas: un calendario que las incumple no vale. ' : 'No es obligatorio: las normas se cumplen. '}${r.avisan ? 'Los puntos de reparto son mejoras de justicia entre turnos. ' : ''}La aplicación puede intentarlo por ti en una copia, sin tocar este calendario. Dentro de cada punto pone qué lo provoca y cómo se cambia.</p></div><button class="b pri" id="r-arregla">Arreglar lo que se pueda</button></div><p id="r-estado" class="mut" role="status">${esc(E.avisoArreglo && E.avisoArreglo.id === c.id ? E.avisoArreglo.t : '')}</p>` : ''}
  ${bloque('norma', 'Normas', 'Si falla una, el calendario está mal')}${bloque('equidad', 'Reparto', 'Criterios de equidad entre turnos y personas')}`;
}
/* Arreglo automático, siempre sobre una copia. */
function arregla() {
  const c = act(), prev = previos(c.anyo), antes = audita(c).resumen, b = $('r-arregla'), di = t => { const e = $('r-estado'); if (e) e.textContent = t; }; if (obreros.length) return aviso('Hay otra búsqueda en marcha.'); b.disabled = true; di('Probando cambios… Puede tardar un minuto.');
  let w; try { w = nuevoObrero(); } catch (x) { return di('Este navegador no lo permite.'); } obreros = [w]; const fin = () => { w.terminate(); obreros = []; };
  w.onerror = () => { fin(); di('Se ha parado por un error del navegador.'); b.disabled = false; };
  w.onmessage = e => { const d = e.data; if (d.queda !== undefined) return di(`Probando cambios… ${pl(d.queda, 'caso pendiente', 'casos pendientes')}.`); fin(); if (d.err || d.cal.sinCambios) { b.disabled = false; return di('No he encontrado ningún cambio que lo mejore sin estropear otra cosa. Con estas vacaciones y los años anteriores, esto es lo mejor que sale. Para ir más allá, genera uno nuevo en «Generador de calendarios».'); }
    const n = d.cal, q = M.diferencias(c, n), nuevo = !mios.includes(c); n.id = 'mio-' + Date.now(); n.nombre = c.nombre.replace(/ \(arreglado\)$/, '') + ' (arreglado)'; n.origen = 'copia'; n.estado = 'borrador'; n.fuente = `Copia de «${c.nombre}» arreglada por la aplicación.`; n.reglas = c.reglas; const r = M.auditar(n, prev, reglasDe(n)).resumen; mios.push(n); guarda(); cache.clear();
    const t = `Antes: ${pl(antes.fallan, 'norma incumplida', 'normas incumplidas')} y ${pl(antes.avisan, 'punto', 'puntos')} a revisar. Ahora: ${r.fallan} y ${r.avisan}. He cambiado ${pl(q.titulares, 'día', 'días')} de turno y ${q.refuerzos} de refuerzo${n.ajustes?.length ? `, y un día las vacaciones de ${lista([...new Set(n.ajustes.map(x => x.turno))])}` : ''}.${r.fallan + r.avisan > 4 ? ' Queda bastante: sale mejor generar uno nuevo partiendo de este, en «Generador de calendarios».' : r.fallan + r.avisan ? ' Lo que queda no se puede mejorar sin estropear otra cosa.' : ''}`; E.avisoArreglo = { id: n.id, t }; abreCal(n.id, 'revision'); };
  w.postMessage({ k: 0, tipo: 'arregla', cfg: { ...c, reglas: reglasDe(c) }, prev, op: { ms: 75000 } });
}
$('v-revision').onclick = e => { if (e.target.id === 'r-cerrar') { E.panel = false; return pintaPanel(); } if (e.target.id === 'r-arregla') return arregla(); if (e.target.dataset.ini) return ir('inicio'); const b = e.target.closest('[data-ir]'); if (b) { ir('calendario'); abrir(+b.dataset.ir); } };

/* ---------- contadores ---------- */
/* Compensación con los años anteriores, contada para que se entienda. */
function textoCompensa(c, impreso) {
  const pv = previos(c.anyo); if (!pv.length) return ''; const L = M.compensacion(c, pv).filter(x => x.texto), ys = pv.map(x => x.anyo).reverse(), a = ys.length > 1 ? ys[0] + ' a ' + ys.at(-1) : ys[0];
  if (impreso) return L.length ? `<p><b>Compensación con ${a}.</b> ${L.map(x => `Turno ${x.turno}: ${esc(x.texto)}.`).join(' ')}</p>` : '';
  return `<details class="comp-exp"><summary>Por qué unos turnos hacen más que otros este año</summary><p>El reparto se mira sumando los años, no uno suelto. A quien le tocó más en ${a} le toca menos ahora, y al revés.</p>${L.length ? `<ul>${L.map(x => `<li>${punto(x.turno)}<b>Turno ${x.turno}</b>: ${esc(x.texto)}.</li>`).join('')}</ul>` : `<p>${a} quedó equilibrado y no hay nada que compensar.</p>`}</details>`;
}
const punto = t => `<i class="punto" style="background:var(--t${t})"></i>`;
function pendientes(c, a) {
  const ob = M.guardiasObjetivo(Object.assign({}, M.REGLAS, c.reglas)), k = a.contadores, L = [];
  for (const t of T) { const falta = []; for (const s of M.subindices(t)) { const d = ob - k.turnos[t].titulares - (k.sub[s] ? k.sub[s].dias.length : 0); if (d) falta.push([s, d]); } L.push([t, falta]); } return { ob, L };
}
function detalleCal(c) {
  const a = audita(c), K = a.contadores.turnos, A = a.acumulado, pv = previos(c.anyo), P = pendientes(c, a), med = k => T.reduce((s, t) => s + k(t), 0) / 6, raro = (v, m, d) => Math.abs(v - m) > d ? ' class="mal"' : '';
  const nT = Math.round(FX.diasAnyo(c.anyo) / 6);
  const COL = [['Guardias de turno', 'Días del año que ese turno está de guardia. Lo normal son 60 o 61.'], ['Refuerzos por persona', 'Guardias sueltas que hace cada persona además de las de su turno.'], ['Total por persona', `Guardias de turno más refuerzos. Tiene que dar ${P.ob} a todo el mundo.`], ['Sábados', 'Guardias de turno que caen en sábado.'], ['Domingos', 'Guardias de turno que caen en domingo.'], ['Festivos entre semana', 'Festivos, días negros y 20 de marzo que no caen en sábado ni domingo.'], ['Días rojos', 'La suma: sábados, domingos, festivos, días negros y el 20 de marzo. Cuanto más parecidos, más justo.'], ['Días negros', 'Cuántos hace de los seis: Año Nuevo, Reyes, San José, Nochebuena, Navidad y Nochevieja.'], ['Vacaciones (días)', 'Días naturales de vacaciones en el año. Tienen que ser iguales para todos.'], ['De ellas, julio y agosto', 'Cuántos de esos días caen en julio o agosto.']];
  const tabla = `<p class="mut sub">Una fila por turno. En otro color, lo que se aparta de los demás. Pasa por encima de un título, o tócalo, para ver qué cuenta.</p><div class="scroll"><table class="tb"><thead><tr><th>Turno</th>${COL.map(x => `<th><span class="def" tabindex="0" data-tip="${x[1]}">${x[0]}</span></th>`).join('')}</tr></thead><tbody>${T.map(t => { const k = K[t], rp = k.refuerzos / 15; return `<tr><td>${punto(t)}${t}</td><td${raro(k.titulares, nT, 1)}>${k.titulares}</td><td>${Number.isInteger(rp) ? rp : rp.toFixed(1).replace('.', ',')}</td><td${k.titulares + rp === P.ob ? '' : ' class="mal"'}>${+(k.titulares + rp).toFixed(1)} de ${P.ob}</td><td${raro(k.sabados, med(q => K[q].sabados), 1.7)}>${k.sabados}</td><td${raro(k.domingos, med(q => K[q].domingos), 1.7)}>${k.domingos}</td><td>${k.festivos}</td><td>${k.rojos}</td><td>${k.negros.length}</td><td${raro(k.vacDias, Math.max(...T.map(q => K[q].vacDias)), 0)}>${k.vacDias}</td><td>${k.vacVerano}</td></tr>`; }).join('')}</tbody></table></div>`;
  const falta = P.L.filter(x => x[1].length), pend = `<div class="cab"><h2>¿Le falta o le sobra alguna guardia a alguien?</h2></div>` + (falta.length ? falta.map(([t, L]) => `<p style="padding:6px 0;border-top:1px solid var(--line)">${punto(t)}<b>Turno ${t}</b>: ${L.map(([s, d]) => `${s} ${d > 0 ? (d === 1 ? 'le falta 1 guardia' : `le faltan ${d}`) : (d === -1 ? 'le sobra 1' : `le sobran ${-d}`)}`).join(' · ')}</p>`).join('') : `<p>No. Las 90 personas tienen sus ${P.ob} guardias.</p>`);
  /* refuerzos por mes */
  const rm = a.contadores.meses.refuerzos, dm = MES.map((_, k) => new Date(Date.UTC(c.anyo, k + 1, 0)).getUTCDate()), lleno = k => rm[k] >= dm[k], temp = [4, 5, 6, 7, 8].every(lleno);
  const g3 = columnas(rm, MES.map(x => x[0]), 'Refuerzos por mes', { fuerte: lleno, tip: i => `${MES[i]}: ${rm[i]} refuerzos de ${dm[i]} días`, sub: 'Cuántos días de cada mes hay alguien de refuerzo.', ley: `<span><i style="background:${RAMPA[4]}"></i>${temp ? 'Todos los días del mes: de mayo a septiembre, la temporada forestal' : 'Todos los días del mes'}</span>` });
  /* sábados y domingos de cada turno */
  const gFin = tramosH(T.map(t => ({ et: 'Turno ' + t, v: [K[t].sabados, K[t].domingos, K[t].festivos] })), ['Sábados', 'Domingos', 'Festivos entre semana'], 'Fines de semana y festivos de cada turno', { media: true, sub: 'Guardias de turno en día rojo, por tipo. Lo justo es que las seis barras acaben cerca de la línea.' });
  /* refuerzos en día rojo por persona */
  const subs = T.flatMap(t => M.subindices(t)), cuenta = [0, 1, 2, 3].map(k => subs.filter(q => Math.min(3, (a.contadores.sub[q] || { rojos: 0 }).rojos) === k)), media = subs.reduce((x, q) => x + ((a.contadores.sub[q] || { rojos: 0 }).rojos), 0) / subs.length;
  const gRoj = columnas(cuenta.map(L => L.length), ['Ninguno', '1', '2', '3 o más'], 'Refuerzos en día rojo por persona', { fuerte: k => k >= 2, tip: k => `${cuenta[k].length} personas con ${['ningún refuerzo', '1 refuerzo', '2 refuerzos', '3 o más refuerzos'][k]} en sábado, domingo o festivo${k >= 2 && cuenta[k].length ? ': ' + cuenta[k].join(', ') : ''}`, sub: `Cuántas personas tienen 0, 1, 2 o 3 refuerzos en sábado, domingo o festivo. Sale a ${String(Math.round(media * 10) / 10).replace('.', ',')} por persona: ${Math.floor(media) === Math.ceil(media) ? `lo justo es que todos tengan ${media}` : `lo justo es que casi todos tengan ${Math.floor(media)} o ${Math.ceil(media)}`}.`, ley: cuenta[2].length + cuenta[3].length ? `<span><i style="background:${RAMPA[4]}"></i>Dos o más: ${[...cuenta[3], ...cuenta[2]].join(', ')}</span>` : '' });
  /* descanso entre guardias de cada persona (de su turno y sus refuerzos) */
  const gap = porTurno(t => { const v = [0, 0, 0, 0]; for (const q of M.subindices(t)) { const d = []; for (let i = 0; i < c.titular.length; i++) if (c.titular[i] === t) d.push(i); d.push(...((a.contadores.sub[q] || { dias: [] }).dias)); d.sort((x, y) => x - y); for (let i = 1; i < d.length; i++) { const l = d[i] - d[i - 1] - 1; v[l <= 1 ? 0 : l === 2 ? 1 : l === 3 ? 2 : 3]++; } } return v; });
  const gDes = tramosH(T.map(t => ({ et: 'Turno ' + t, v: gap[t] })), ['1 día libre o menos', '2 días', '3 días', '4 o más: lo normal'], 'Días libres entre una guardia y la siguiente', { pct: true, col: [RAMPA[5], RAMPA[4], RAMPA[2], 'var(--rb)'], fin: f => `${Math.round(100 * (f.v[0] + f.v[1]) / Math.max(1, f.v.reduce((x, y) => x + y, 0)))} %`, sub: 'Contando las guardias de su turno y sus refuerzos, persona a persona. Con seis turnos lo normal son 5 días libres, o 4 cuando un turno está de vacaciones; 3 o menos suele ser por un refuerzo. El número es el porcentaje de descansos de 2 días o menos.' });
  /* refuerzos de cada persona */
  const S = q => a.contadores.sub[q] || { dias: [], rojos: 0, r24: 0 }, sep = q => { let m = 999; for (let i = 1; i < q.dias.length; i++) m = Math.min(m, q.dias[i] - q.dias[i - 1]); return m; }, es = M.subindices('A').map(q => q.slice(1));
  const op = {
    cuantos: ['Cuántos hace', k => k.dias.length, 'cuántos refuerzos hace esa persona en todo el año', v => v === 3 ? 0 : v === 4 ? 1 : 3, [[0, '3 refuerzos'], [1, '4 refuerzos: su turno hace una guardia menos'], [3, 'otra cantidad: revisar']]],
    rojos: ['En día rojo', k => k.rojos, 'cuántos de sus refuerzos caen en sábado, domingo o festivo', v => Math.min(3, v), [[0, 'ninguno'], [1, '1'], [2, '2'], [3, '3 o más']], 'Lo justo es que todos tengan el mismo número, o uno de diferencia.'],
    r24: ['Con poco descanso', k => k.r24, 'cuántos de sus refuerzos tienen una guardia de su turno muy cerca, con un solo día libre por medio o ninguno', v => Math.min(3, v), [[0, 'ninguno'], [1, '1'], [2, '2'], [3, '3 o más']], 'Cuanto más bajo, mejor. Con seis turnos no se puede dejar a todos en cero.'],
    sep: ['Días entre refuerzos', sep, 'los días que pasan entre sus dos refuerzos más seguidos', v => v >= 60 ? 0 : v >= 45 ? 2 : 3, [[0, '60 días o más: bien'], [2, 'de 45 a 59: justo'], [3, 'menos de 45: muy seguidos']], 'Por ejemplo, 75 quiere decir que nunca tiene dos refuerzos con menos de 75 días de diferencia.'] };
  if (!op[E.calor]) E.calor = 'cuantos'; const [tt, fv, que, nivel, ley, nota] = op[E.calor], sel = E.subSel && S(E.subSel).dias.length ? E.subSel : 'a11', ks = S(sel), tn = sel[0].toUpperCase();
  const detalle = `<div class="persona"><b>${sel}</b> es la persona ${sel.slice(1)} del turno ${tn}. Hace ${K[tn].titulares} guardias con su turno y ${pl(ks.dias.length, 'refuerzo', 'refuerzos')}:<ul>${ks.dias.map(i => { const f = FX.fecha(c.anyo, i), rj = M.preparar(c).rojo[i], cerca = [-2, -1, 1, 2].filter(q => c.titular[i + q] === tn); return `<li>${larga(f)}${rj ? ', día rojo' : ''}${cerca.length ? `, con poco descanso: su turno está de guardia el ${lista(cerca.map(q => FX.corta(FX.fecha(c.anyo, i + q))))}` : ''}</li>`; }).join('')}</ul><button class="b" data-sub="${sel}">Ver su calendario</button></div>`;
  const g4 = `<div class="ancho"><h3>Refuerzos de cada persona</h3><p class="peq mut">Cada casilla es una persona. La fila es su turno y la columna, su número: fila A y columna 11 es a11. Elige qué quieres mirar:</p><div class="barra" style="margin:10px 0 0">${Object.entries(op).map(([k, o]) => `<button class="b peq" data-calor="${k}" aria-pressed="${k === E.calor}">${o[0]}</button>`).join('')}</div>
  <p class="explica"><b>El número es ${que}.</b> ${nota || ''}</p><div class="calor"><span></span>${es.map(x => `<span>${x}</span>`).join('')}${T.map(t => `<span>${t}</span>` + M.subindices(t).map(q => { const v = fv(S(q)); return `<button class="n${nivel(v)}${q === sel ? ' sel' : ''}" data-persona="${q}" aria-label="${q}: ${v === 999 ? 'un solo refuerzo' : v}">${v === 999 ? '–' : v}</button>`; }).join('')).join('')}</div>
  <div class="leyenda">${ley.map(([n, x]) => `<span><i class="n${n}"></i>${x}</span>`).join('')}</div>${detalle}</div>`;
  const mt = `<div class="cab"><h2>Guardias de turno por mes</h2></div>` + mapaCalor((t, k) => K[t].meses[k], '', { unidad: 'guardias', aria: 'Guardias de turno por mes', sub: 'Cuántas guardias hace cada turno cada mes, sin contar refuerzos. Lo normal son 5 o 6; más claro, menos guardias: suele ser un mes con vacaciones.' });
  const vc = `<div class="cab"><h2>Vacaciones y descanso alrededor</h2></div><p class="mut sub">La última columna cuenta todos los días seguidos sin guardia de turno: los de vacaciones y los libres de antes y de después.</p><div class="scroll"><table class="tb"><thead><tr><th>Turno</th><th>Periodo</th><th>Días</th><th>Días seguidos sin guardia de turno</th></tr></thead><tbody>${a.vacaciones.slice().sort((p, q) => p.turno < q.turno ? -1 : p.turno > q.turno ? 1 : p.ini < q.ini ? -1 : 1).map(v => `<tr><td>${punto(v.turno)}${v.turno}</td><td>${FX.corta(v.ini)} a ${FX.corta(v.fin)}</td><td>${v.dias}</td><td>${v.libres === null ? 'sigue en enero' : v.libres}</td></tr>`).join('')}</tbody></table></div>`;
  const cmp = pv.length ? `<div class="cab"><h2>Compensación con ${pv.map(x => x.anyo).reverse().join(' y ')}</h2></div><p class="mut">Lo justo es que se igualen las sumas, no cada año por separado.</p><div class="scroll"><table class="tb"><thead><tr><th>Turno</th><th>Días rojos antes</th><th>Días rojos ${c.anyo}</th><th>Suma</th><th>Días negros antes</th><th>Días negros ${c.anyo}</th><th>Suma</th></tr></thead><tbody>${M.compensacion(c, pv).map(x => `<tr><td>${punto(x.turno)}${x.turno}</td><td>${x.rojosAntes}</td><td>${x.rojos}</td><td><b>${x.rojosAntes + x.rojos}</b></td><td>${x.negrosAntes}</td><td>${x.negros}</td><td><b>${x.negrosAntes + x.negros}</b></td></tr>`).join('')}</tbody></table></div>${textoCompensa(c)}` : '';
  $('an-detalle').innerHTML = `<h2>Contadores de ${esc(c.nombre)}</h2><dl class="glosa"><div><dt>Guardia de turno</dt><dd>La de 24 horas que hace el turno entero.</dd></div><div><dt>Refuerzo</dt><dd>Una guardia de más que hace una sola persona con otro turno.</dd></div><div><dt>Día rojo</dt><dd>Sábado, domingo, festivo, día negro o 20 de marzo.</dd></div><div><dt>Día negro</dt><dd>Año Nuevo, Reyes, San José, Nochebuena, Navidad y Nochevieja.</dd></div></dl>${tabla}${cmp}${pend}<div class="graf">${gFin}${gRoj}${gDes}${g3}${g4}</div>${mt}${vc}`;
}
$('v-contadores').onclick = e => { const pe = e.target.closest('[data-persona]'); if (pe) { E.subSel = pe.dataset.persona; return vistaContadores(); } const k = e.target.dataset.calor, s = e.target.dataset.sub; if (k) { E.calor = k; vistaContadores(); } if (s) { if (E.anDet && busca(E.anDet)) { E.id = E.anDet; E.atras = []; } E.ver = s; ir('calendario'); } };

/* ---------- comparar ---------- */
const guardiasDe = (c, s) => [...c.titular].map((t, i) => t === s[0].toUpperCase() || c.refuerzo[i] === s ? i : -1).filter(i => i >= 0), queRefuerza = c => c.fallas?.turnos ? lista(c.fallas.turnos) : 'sin indicar';
/* La diferencia entre dos calendarios, dicha con palabras y ejemplos antes que con la tabla de reglas. */
function enClaro(c, o) {
  const n = c.titular.length, d = M.diferencias(c, o).titulares, A = audita(c), B = audita(o), y = c.anyo, vk = v => v.turno + v.ini + v.fin, mv = c.vacaciones.filter(v => !o.vacaciones.some(w => vk(w) === vk(v))).length, rf = x => x.refuerzo.filter(Boolean).length, mira = k => (x, z) => x.reglas.filter(r => r.estado !== 'ok' && z.reglas.find(q => q.id === r.id).estado === 'ok');
  const arregla = mira()(B, A), empeora = mira()(A, B), li = L => `<ul>${L.map(r => `<li><button class="txt" data-globo="${esc((L === arregla ? o : c).id)}|${r.id}">${esc(r.nombre)}</button></li>`).join('')}</ul>`, dias = c.negros.concat(c.senalados || []).filter(x => x.f.slice(0, 4) == y).sort((p, q) => p.f < q.f ? -1 : 1), s = E.subComp || '', g = s ? [guardiasDe(o, s), guardiasDe(c, s)] : null, ig = g ? g[1].filter(i => g[0].includes(i)).length : 0, lis = L => MES.map((m, k) => { const x = L.filter(i => FX.mesDe(y, i) === k); return `<td>${x.map(i => +FX.fecha(y, i).slice(8)).join(', ') || '–'}</td>`; });
  return `<div class="claro"><h2>${esc(c.nombre)} frente a ${esc(o.nombre)}</h2>
  <div class="dosc"><div><h3>Qué es igual</h3><p>${rf(c) === rf(o) ? `Los refuerzos del año (${rf(c)}) y las` : 'Las'} guardias que hace cada persona. ${mv ? `También las vacaciones, menos ${pl(mv, 'periodo que cambia', 'periodos que cambian')} de fechas.` : 'También las vacaciones.'}</p>
  <h3>Qué es distinto</h3><p>Quién está de guardia cada día. De los ${n} días del año, en <b>${n - d}</b> trabaja el mismo turno en los dos calendarios y en <b>${d}</b> trabaja otro.</p>
  <div class="scroll"><table class="tb"><thead><tr><th>Por ejemplo</th><th>${esc(o.nombre)}</th><th>${esc(c.nombre)}</th></tr></thead><tbody>${dias.map(x => { const i = FX.idx(x.f), a = o.titular[i], b = c.titular[i]; return `<tr><td>${esc(x.n.replace(/ \(.*/, ''))} (${FX.corta(x.f)})</td><td>${a}</td><td>${a === b ? b : `<b>${b}</b>`}</td></tr>`; }).join('')}<tr><td>Refuerzan la noche de Fallas</td><td>${queRefuerza(o)}</td><td>${queRefuerza(c)}</td></tr></tbody></table></div></div>
  <div>${arregla.length ? `<h3>Qué falla en ${esc(o.nombre)} y en ${esc(c.nombre)} no</h3>${li(arregla)}` : ''}${empeora.length ? `<h3>Qué falla en ${esc(c.nombre)} y en ${esc(o.nombre)} no</h3>${li(empeora)}` : ''}${!arregla.length && !empeora.length ? '<p>Los dos fallan en las mismas reglas.</p>' : ''}</div></div>
  <div class="barra"><label for="sub-c">Ver cómo cambia lo de una persona</label><select id="sub-c"><option value="">Elige subíndice</option>${T.map(t => `<optgroup label="Turno ${t}">${M.subindices(t).map(x => `<option${x === s ? ' selected' : ''}>${x}</option>`).join('')}</optgroup>`).join('')}</select>${g ? `<span>${s}: ${ig} de sus ${g[1].length} guardias caen el mismo día y ${g[1].length - ig} cambian.</span>` : ''}</div>
  ${g ? `<div class="scroll"><table class="tb"><thead><tr><th>Guardias de ${s}</th>${MES.map(m => `<th>${m.slice(0, 3)}</th>`).join('')}</tr></thead><tbody><tr><td>${esc(o.nombre)}</td>${lis(g[0]).join('')}</tr><tr><td>${esc(c.nombre)}</td>${lis(g[1]).join('')}</tr></tbody></table></div>` : ''}</div>`;
}
function vistaComparar() {
  const c = act(), L = todos().filter(x => x.anyo === c.anyo), a = L.map(audita), ids = a[0].reglas.map(r => r.id), ref = L.find(x => x.estado === 'aprobado') || L[0];
  const o = E.comp && L.some(x => x.id === E.comp) ? busca(E.comp) : L.find(x => x !== c && x.estado === 'aprobado') || L.find(x => x !== c && x.id === 'cpbv-2027-recomendado') || L.find(x => x !== c); let dif = '';
  if (o) { const D = []; for (let i = 0; i < c.titular.length; i++) if (c.titular[i] !== o.titular[i] || (c.refuerzo[i] || '') !== (o.refuerzo[i] || '')) D.push(i); const d = M.diferencias(c, o);
    dif = `<div class="barra"><label for="otro">${esc(c.nombre)} frente a</label><select id="otro">${L.filter(x => x !== c).map(x => `<option value="${esc(x.id)}"${x === o ? ' selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></div>
    <details class="mas"><summary>Ver los ${D.length} días en que cambia el turno o el refuerzo</summary><div class="scroll"><table class="tb"><thead><tr><th>Día</th><th>Turno: ${esc(o.nombre)}</th><th>Turno: ${esc(c.nombre)}</th><th>Refuerzo antes</th><th>Refuerzo ahora</th></tr></thead><tbody>${D.map(i => `<tr><td><button class="ir" data-ir="${i}">${larga(FX.fecha(c.anyo, i))}</button></td><td>${o.titular[i]}</td><td>${c.titular[i] !== o.titular[i] ? `<b>${c.titular[i]}</b>` : c.titular[i]}</td><td>${o.refuerzo[i] || '–'}</td><td>${(c.refuerzo[i] || '') !== (o.refuerzo[i] || '') ? `<b>${c.refuerzo[i] || '–'}</b>` : c.refuerzo[i] || '–'}</td></tr>`).join('')}</tbody></table></div></details>`; }
  const nuevo = o && c.estado === 'aprobado' && o.estado !== 'aprobado';
  $('v-comparar').innerHTML = `${o ? enClaro(nuevo ? o : c, nuevo ? c : o) + dif : ''}<div class="cab"><h2>Todos los de ${c.anyo}, regla a regla</h2></div><p class="lead mut" style="margin-top:6px">Cada número son los casos que no cumplen esa regla. Pasa por encima, o tócalo, para ver qué pide la regla y a quién afecta.</p>
  <div class="scroll comp" style="margin-top:14px"><table class="tb"><thead><tr><th>Regla</th>${L.map(x => `<th${x === c ? ' class="este"' : ''}><button class="txt" data-abre="${esc(x.id)}">${esc(x.nombre)}</button><small>${tipo(x)[0]}${x === c ? '. Lo estás mirando' : ''}</small></th>`).join('')}</tr></thead><tbody>
  <tr class="sum"><td>Resultado</td>${a.map(x => `<td>${pill(x)}</td>`).join('')}</tr>
  ${ids.map((id, k) => `<tr><td class="rg"><button class="txt" data-globo="|${id}">${esc(a[0].reglas[k].nombre)}</button></td>${a.map(x => { const r = x.reglas.find(q => q.id === id); return `<td><button class="pill ${r.estado}" data-globo="${esc(L[a.indexOf(x)].id)}|${id}">${r.estado !== 'ok' && r.casos.length ? r.casos.length : icono[r.estado]}</button></td>`; }).join('')}</tr>`).join('')}
  <tr><td style="white-space:normal">Refuerzos con 48 h o más de descanso a cada lado</td>${a.map(x => `<td>${x.resumen.refuerzos - x.resumen.r24} de ${x.resumen.refuerzos}</td>`).join('')}</tr>
  <tr><td style="white-space:normal">Días en que trabaja otro turno que en ${esc(ref.nombre)}</td>${L.map(x => `<td>${x === ref ? '–' : M.diferencias(x, ref).titulares}</td>`).join('')}</tr></tbody></table></div>`;
  if (o) $('sub-c').onchange = e => { E.subComp = e.target.value; vistaComparar(); };
  if (o) $('otro').onchange = e => { E.comp = e.target.value; vistaComparar(); };
}
$('v-comparar').onclick = e => { const b = e.target.closest('[data-ir]'), o = e.target.closest('[data-abre]'); if (o) abreCal(o.dataset.abre); if (b) { ir('calendario'); abrir(+b.dataset.ir); } };

/* ---------- crear un año ---------- */
let G = null, obreros = [];
const lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L.at(-1);
const diasDe = y => MES.map((_, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate());
const totalRef = () => 90 * M.guardiasObjetivo({ ...M.REGLAS, jornada: G.jornada, formacion: G.formacion, agp: G.agp }) - 15 * FX.diasAnyo(G.anyo);
/* Lleva doce números a un total sin salirse de los días de cada mes. */
function cuadra(v, total, y) { const D = diasDe(y), r = v.map((x, m) => Math.max(0, Math.min(D[m], Math.round(x)))); for (let k = 0; k < 800; k++) { const d = total - r.reduce((a, b) => a + b); if (!d) break; const L = r.map((x, m) => [d > 0 ? D[m] - x : x === D[m] ? 0 : x, m]).filter(q => q[0] > 0).sort((a, b) => b[0] - a[0]); if (!L.length) { if (d > 0) break; r[r.indexOf(Math.max(...r))]--; continue; } r[L[0][1]] += Math.sign(d); } return r; }
function refPor(modo) {
  const t = Math.max(0, totalRef()), y = G.anyo; if (!t) return Array(12).fill(0); if (modo === 'mano') return G.ref; if (modo === 'base' && G.partir) return M.contadores(busca(G.partir)).meses.refuerzos.slice();
  if (modo === 'aprobado') { const a = todos().filter(c => c.estado === 'aprobado').sort((p, q) => q.anyo - p.anyo)[0]; return cuadra(M.contadores(a).meses.refuerzos, t, y); }
  if (modo === 'igual') return cuadra(diasDe(y).map(d => Math.floor(t * d / FX.diasAnyo(y))), t, y); return M.refuerzosPorTemporada(y, t);
}
function nuevoG(anyo, base) {
  let puesto = null;
  const ant = base || previos(anyo)[0] || todos().slice().sort((a, b) => Math.abs(a.anyo - anyo) - Math.abs(b.anyo - anyo))[0], mismo = ant.anyo === anyo;
  G = { anyo, nombre: 'Generado ' + anyo, jornada: ant.reglas?.jornada || RU.jornada || M.REGLAS.jornada, formacion: RU.formacion ?? 2, agp: RU.agp ?? 2, acumular: true, sin: false, modo: 'temporada', ref: null, ritmo: 1, descanso: 1, intentos: 'normal', partir: '', cuantos: 1, ajustar: true,
    vac: mismo ? ant.vacaciones.map(v => ({ ...v })) : (puesto = mejorPuesto(ant, anyo)).vacaciones, ajustes: puesto?.cambios || [], fest: mismo ? ant.festivos.map(x => ({ ...x })) : M.festivosPorDefecto(anyo), neg: mismo ? ant.negros.map(x => ({ ...x })) : M.negrosPorDefecto(anyo), sen: [{ f: anyo + '-03-20', n: 'Día siguiente a San José' }] };
  G.ref = refPor('temporada'); G.tipo = M.tipoCalendario(ant).tipo === '1-4' && !mismo ? '1-4' : 'mixto'; if (G.tipo === '1-4') pon14();
}
/* Tipo de 2026: el programa elige el orden de los bloques y de ahí salen las vacaciones. */
function pon14() { const p = M.prepararAnyo14(G.anyo, previos(G.anyo)); G.orden = p.orden; G.vac = p.vacaciones; G.ajustes = []; }
/* Puesto de vacaciones que mejor encaja con los días negros y la cremà de este año y los siguientes. */
function mejorPuesto(ant, y) { const p = previos(y); if (p[0] && p[0].anyo === y - 1) try { return M.planificar(y, null, p, { ancho: 60 }); } catch (e) { /* se rota sin más */ } return { vacaciones: M.vacacionesRotadas(ant, y, Math.max(1, Math.abs(y - ant.anyo) % 6 || 1)) }; }
const NIV = { 0: 'Poca', 1: 'Normal', 2.5: 'Mucha' };
/* Qué años cuentan para repartir, y qué falta. */
function panelHistoria() {
  const h = historia(G.anyo), a = G.anyo - 1, op = todos().filter(c => c.anyo === a);
  if (h.falta.includes(a)) return `<div class="falta"><h3>Falta el calendario de ${a}</h3><p>Para repartir ${G.anyo} hay que saber qué trabajó cada turno en ${a}. Sin él, alguien podría repetir Navidad o Fallas dos años seguidos y no se compensaría nada.${h.falta.length > 1 ? ` También faltan ${h.falta.filter(y => y !== a).join(' y ')}: empieza por el más antiguo.` : ''}</p>
    <div class="barra"><button class="b pri" data-crear="${h.falta[0]}">Crear antes ${h.falta[0]}</button><button class="b" data-ini="1">Subir el de ${h.falta[0]}</button></div><label class="marca"><input type="checkbox" id="g-sin"${G.sin ? ' checked' : ''}> Seguir sin ${a}. Entiendo que no se comprobará nada entre años.</label></div>`;
  if (!op.length) return `<div class="falta"><p>No hay ningún año anterior a ${G.anyo} cargado. El reparto será justo dentro del año, pero no podrá compensar nada. <button class="ir" data-ini="1">Subir uno</button></p></div>`;
  const sel = c => { const y = c.anyo, ops = todos().filter(x => x.anyo === y); return `<label class="campo">Calendario de ${y} que cuenta<select${y === a ? ' id="g-hist"' : ''} data-hy="${y}">${ops.map(x => `<option value="${esc(x.id)}"${x.id === c.id ? ' selected' : ''}>${esc(x.nombre)} (${tipo(x)[0].toLowerCase()})</option>`).join('')}</select></label>`; };
  return `<div class="cuentan cuentan2"><div class="hist2">${h.cals.slice(0, 2).map(sel).join('')}</div><p class="peq mut">El reparto suma ${h.cals.map(c => `${esc(c.nombre)}`).join(' y ')}. ${h.cals[0].estado === 'aprobado' ? 'Es el oficial.' : op.some(c => c.estado === 'aprobado') ? 'Has elegido uno que no es el oficial: compensará días que quizá no se trabajen así.' : `Todavía no hay uno aprobado de ${a}. Si cambia, habrá que repetir este reparto.`}${h.falta.length ? ` Antes falta ${h.falta.join(' y ')}, así que no se mira más atrás.` : ''}</p></div>`;
}
function panelRefuerzos() {
  const t = totalRef(), s = G.ref.reduce((a, b) => a + b), D = diasDe(G.anyo); if (t <= 0) return '';
  return `<div class="cab"><h3>Refuerzos de cada mes</h3></div><label class="campo" style="max-width:420px">Cómo repartirlos<select id="g-modo">${[['temporada', 'Temporada forestal completa y algo más en invierno'], ['aprobado', 'Como el último firmado'], ['igual', 'Igual todo el año'], ...(G.partir ? [['base', 'Como el calendario del que partes']] : []), ...(G.modo === 'mano' ? [['mano', 'A mano']] : [])].map(([k, n]) => `<option value="${k}"${G.modo === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
  <div class="refmes">${G.ref.map((v, m) => `<label><i style="height:${Math.round(64 * v / D[m])}px"></i><input inputmode="numeric" value="${v}" data-ref="${m}" aria-label="Refuerzos en ${MES[m].toLowerCase()}"><span>${MES[m].slice(0, 3)}</span></label>`).join('')}</div>
  <p class="peq ${s === t ? 'mut' : 'alerta'}">Suman ${s} de ${t}. ${s === t ? 'Puedes cambiar cualquier mes.' : `<button class="ir" id="g-cuadra">Cuadrar</button>`}</p>`;
}
/* Entre qué horas al año se puede generar con estas cifras (lo calcula el motor con las mismas comprobaciones que el generador). */
const miles = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const horas = j => { const [e, d] = String(j).split('.'); return miles(+e) + (d ? ',' + d : ''); };
function margen(anyos, r) { const L = anyos.map(y => M.margenJornada(y, { ...M.REGLAS, ...r })), junta = k => L.every(m => m[k]) ? { min: Math.max(...L.map(m => m[k].min)), max: Math.min(...L.map(m => m[k].max)) } : null;
  const m = { temporada: junta('temporada'), general: junta('general') }; ['temporada', 'general'].forEach(k => { if (m[k] && m[k].min >= m[k].max) m[k] = null; }); return m; }
function textoMargen(m, r, soloTemp) { const hasta = q => `entre ${miles(q.min)} y ${horas(q.max - .1)} h`, pie = `Con ${r.formacion} ${r.formacion === 1 ? 'guardia' : 'guardias'} de formación y ${r.agp} de asuntos propios. Cuenta en guardias de 24 h: cada 24 h de más o de menos es una guardia.`;
  if (!m.general) return 'Con estas cifras de formación y asuntos propios no hay ninguna jornada con la que se pueda generar.';
  if (soloTemp) return m.temporada ? `Varios años seguidos se reparten siempre con refuerzo todos los días de verano: se puede generar ${hasta(m.temporada)}. ${pie}` : `Varios años seguidos se reparten siempre con refuerzo todos los días de verano, y con estas cifras no cabe. ${pie}`;
  return m.temporada ? `Se puede generar ${hasta(m.temporada)} con refuerzo todos los días de verano (lo de serie). Con otro reparto de refuerzos por mes, desde ${miles(m.general.min)} h, aunque por debajo de ${miles(m.temporada.min)} h no hay refuerzos para todo el verano y quedan avisos de reparto. ${pie}` : `Se puede generar ${hasta(m.general)}. ${pie}`; }
/* Aviso antes de generar si con esta jornada no va a poder. modo: 'temporada' (refuerzo diario en verano), 'general' (otro reparto), 'serie' (varios años: siempre temporada) o 'base' (cambiar lo mínimo de otro: mismos refuerzos que ese). */
function fueraMargen(j, m, modo, r, base) {
  if (!(j > 0)) return '<p class="nota" id="g-fuera">Escribe las horas de trabajo al año.</p>';
  const ob = M.guardiasObjetivo({ ...M.REGLAS, ...r, jornada: j }), q = modo === 'general' ? m.general : m.temporada, di = t => `<p class="nota" id="g-fuera">No se puede generar con ${horas(j)} h. ${t}.</p>`;
  if (!m.general || j < m.general.min) return di(`Salen ${miles(ob)} guardias por persona, y no llegan a las 60 o 61 del ritmo de seis turnos. Haría falta otro turno, compensar guardias o pagarlas`);
  if (j >= m.general.max) return di(`Salen ${miles(ob)} guardias por persona, y sobran refuerzos para los días que pueden llevarlos (ni días negros ni el 19 y el 20 de marzo)`);
  if (modo === 'base') return base && base.total !== base.quiere ? di(`Para cambiar lo mínimo de «${base.nombre}» hacen falta sus mismas guardias por persona (${base.ob}); con ${horas(j)} h salen ${ob}. Pon su jornada o parte de cero`) : '';
  if (q && j >= q.min && j < q.max) return '';
  return di(modo === 'serie' ? 'Varios años seguidos se reparten siempre con refuerzo todos los días de verano, y con esta jornada salen menos refuerzos que días de mayo a septiembre. Sube las horas o genera los años de uno en uno'
    : 'Salen menos refuerzos que días de mayo a septiembre, y con «Temporada forestal completa» no caben. Elige otro reparto de refuerzos por mes o sube las horas'); }
function vistaGenerar() {
  if (!G) { const u = Math.max(...todos().filter(c => c.estado === 'aprobado').map(c => c.anyo)); nuevoG(u + 1, todos().find(c => c.anyo === u + 1)); }
  const nd = v => FX.idx(v.fin) - FX.idx(v.ini) + 1, tot = T.map(t => [t, G.vac.filter(v => v.turno === t && v.ini && v.fin).reduce((s, v) => s + Math.max(0, nd(v)), 0), G.vac.filter(v => v.turno === t).length]), obj = M.guardiasObjetivo({ ...M.REGLAS, jornada: G.jornada, formacion: G.formacion, agp: G.agp });
  const serie = G.cuantos > 1, hasta = G.anyo + G.cuantos - 1, rg = { formacion: G.formacion, agp: G.agp }, mg = margen(Array.from({ length: G.cuantos }, (_, k) => G.anyo + k), rg); const nivel = (id, n, v) => `<label class="campo">${n}<select id="${id}">${Object.entries(NIV).map(([k, x]) => `<option value="${k}"${+k === v ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
  const fl = (L, k) => L.map((x, i) => `<div class="f n"><input type="date" value="${esc(x.f)}" data-l="${k}" data-k="f" data-n="${i}" aria-label="Fecha"><input value="${esc(x.n)}" data-l="${k}" data-k="n" data-n="${i}" aria-label="Nombre"><button class="b" style="padding:0" data-q="${k}" data-n="${i}" aria-label="Quitar">×</button></div>`).join('');
  $('v-generar').innerHTML = `<h2>Generador de calendarios</h2><p class="lead mut">El programa reparte los turnos y los refuerzos, comprueba las reglas y ordena los resultados del mejor al peor. Usa las cifras de la página «Reglas».</p>
  <div class="form"><label class="campo">Año<input type="number" id="g-anyo" min="2020" max="2100" value="${G.anyo}"></label><label class="campo">Tipo de calendario<select id="g-tipo"><option value="mixto"${G.tipo !== '1-4' ? ' selected' : ''}>Como 2027 (3 periodos)</option><option value="1-4"${G.tipo === '1-4' ? ' selected' : ''}>Como 2026 (bloques de 14 días)</option></select></label><label class="campo">Nombre<input id="g-nombre" maxlength="60" value="${esc(G.nombre)}"></label>
  <label class="campo">Cuántos años seguidos<select id="g-cuantos">${Array.from({ length: 10 }, (_, k) => `<option value="${k + 1}"${G.cuantos === k + 1 ? ' selected' : ''}>${k ? `${k + 1} (de ${G.anyo} a ${G.anyo + k})` : 'Solo ' + G.anyo}</option>`).join('')}</select>${G.cuantos > 6 ? '<small class="peq mut">Con más de seis años seguidos, alguno puede acabar con dos días negros de diferencia entre turnos (sumando ese año y los cinco anteriores). Sale como aviso en la revisión.</small>' : ''}</label>
  ${serie || G.tipo === '1-4' ? '' : `<label class="campo">Punto de partida<select id="g-partir"><option value="">Desde cero</option>${todos().filter(c => c.anyo === G.anyo).map(c => `<option value="${esc(c.id)}"${G.partir === c.id ? ' selected' : ''}>Cambiar lo mínimo de ${esc(c.nombre)}</option>`).join('')}</select></label>`}
  <label class="campo">Búsqueda<select id="g-intentos">${(serie ? [['rapido', 'Rápida (1 o 2 minutos por año)'], ['normal', 'Normal (unos minutos por año)']] : [['rapido', 'Rápida (1 o 2 minutos)'], ['normal', 'Normal (unos minutos)'], ['fondo', 'A fondo (hasta media hora)']]).map(([k, n]) => `<option value="${k}"${G.intentos === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <p class="peq mut ayuda-g"><b>Búsqueda.</b> Cuanto más larga, más combinaciones prueba. La rápida suele bastar; si deja algún aviso, prueba la normal${serie ? '' : ' o, si sigue, la de a fondo'}. Si ninguna sale sin avisos, la aplicación sigue buscando un rato más por su cuenta.</p>
  ${panelHistoria()}
  ${fueraMargen(G.jornada, mg, totalRef() <= 0 ? 'general' : serie ? 'serie' : G.modo === 'base' && G.partir ? 'base' : G.modo === 'temporada' ? 'temporada' : 'general', rg, G.modo === 'base' && G.partir && busca(G.partir) ? (b => ({ nombre: b.nombre, total: totalRef(), quiere: b.refuerzo.filter(Boolean).length, ob: M.guardiasObjetivo({ ...M.REGLAS, ...(b.reglas || {}) }) }))(busca(G.partir)) : null)}<div class="barra"><button class="b pri" id="g-ir">Generar ${serie ? `de ${G.anyo} a ${hasta}` : G.anyo}</button><button class="b" id="g-parar" hidden>Parar</button><span class="mut" id="g-estado">${obj} guardias por persona.</span></div>
  <div class="prog" id="g-prog" hidden><i></i></div><div id="g-error"></div><div id="g-res"></div>
  ${serie ? `<div class="pasos"><h3>Cómo se encadenan los años</h3><ul><li>Cada año se reparte sumando lo que hizo cada turno en los anteriores.</li><li>Quien está de guardia un día negro o un festivo no repite ese día en los dos años siguientes. Quien hace el 19 o el 20 de marzo no hace ninguno de los dos.</li><li>Las vacaciones pasan de un turno a otro. En seis años, cada turno pasa por todos los puestos, salvo que haga falta repetir uno para que cuadre lo demás.</li><li>Festivos, días negros y refuerzos por mes son los habituales. Para cambiarlos, genera los años de uno en uno.</li></ul></div>` : ''}<div class="dosc"><div>${serie ? '' : panelRefuerzos()}<div class="cab"><h3>Preferencias</h3></div><div class="form" style="margin-top:4px">${nivel('g-ritmo', 'Regularidad del turno', G.ritmo)}${nivel('g-descanso', 'Descanso de 48 h junto a refuerzos', G.descanso)}</div><p class="peq mut"><b>Regularidad del turno:</b> cuánto se cuida que cada turno trabaje siempre cada seis días, sin saltos de cinco o de siete. «Poca» deja más libertad para cuadrar lo demás; «Mucha» casi no toca el ritmo. <b>Descanso de 48 h junto a refuerzos:</b> cuánto se procura que un refuerzo no quede pegado a la guardia del propio turno, con un solo día libre en medio. No son reglas: solo deciden qué se prefiere cuando hay que elegir.</p>
  <label class="marca"><input type="checkbox" id="g-acumular"${G.acumular ? ' checked' : ''}> Compensar lo trabajado en años anteriores</label>
  <details class="mas"><summary>Jornada</summary><div class="form"><label class="campo">Horas al año<input type="number" step="0.5" id="g-jornada" value="${G.jornada}"></label><label class="campo">Guardias de formación<input type="number" id="g-formacion" min="0" max="6" value="${G.formacion}"></label><label class="campo">Guardias por asuntos propios<input type="number" id="g-agp" min="0" max="6" value="${G.agp}"></label></div><p class="peq mut" id="g-margen">${textoMargen(mg, rg, serie)} Con 35 h semanales serían unas 1.523,7 h: salen 59 guardias, menos que las 60 o 61 del ritmo de seis turnos.${FX.diasAnyo(G.anyo) === 366 ? ' Año bisiesto: el año tiene un día más y cada turno hace 61 guardias de ritmo; con 64 por persona quedan 3 refuerzos. Sumar 24 h más no cabe: sobrarían refuerzos.' : ''}</p></details>
  ${serie || G.tipo === '1-4' ? '' : `<label class="marca"><input type="checkbox" id="g-ajustar"${G.ajustar ? ' checked' : ''}> Mover un día las vacaciones si hace falta para que todos los turnos tengan las mismas</label>`}
  ${serie ? '' : `<details class="mas"><summary>Días negros (${G.neg.length})</summary><div class="lista">${fl(G.neg, 'neg')}</div><button class="b" data-add="neg">Añadir</button></details>
  <details class="mas"><summary>Festivos (${G.fest.length})</summary><div class="lista">${fl(G.fest, 'fest')}</div><button class="b" data-add="fest">Añadir</button></details>`}</div>
  ${G.tipo === '1-4' ? panel14(serie) : serie ? '' : `<div><div class="cab"><h3>Vacaciones</h3></div><p class="peq mut">${tot.map(([t, d, n]) => `${t}: ${d} días en ${n}`).join(', ')}.</p>${new Set(tot.map(x => x[1])).size > 1 ? `<p class="peq alerta">No todos los turnos tienen los mismos días. ${G.ajustar ? 'Se igualarán solas al generar, moviendo un día lo que haga falta.' : 'Ajusta las fechas si quieres que salga sin avisos.'}</p>` : ''}<div class="barra"><button class="b" id="g-rotar">Pasar cada turno al puesto siguiente</button><button class="b" id="g-mas">Añadir periodo</button></div>
  <div class="lista">${G.vac.map((v, i) => filaVac(v, i, 'data-l="vac"', 'data-q="vac"', v.ini && v.fin ? nd(v) + ' días' : '')).join('')}</div></div>`}</div>`;
  resultados();
}
/* En el tipo de 2026, lo que depende solo del orden fijo de los bloques no se puede quitar y no se sigue buscando por eso. */
const puntosG = a => M.puntos(G.tipo !== '1-4' ? a : { ...a, reglas: a.reglas.filter(r => !ESQ14.includes(r.id)) });
function panel14(serie) {
  const v = G.vac.slice().sort((a, b) => a.ini < b.ini ? -1 : 1);
  return `<div><div class="cab"><h3>Bloques y vacaciones</h3></div><p class="peq">Bloques de 14 días, de jueves a miércoles. En cada uno, un turno está fuera: normalmente 6 días de descanso y 8 de vacaciones. Los otros cinco se turnan: cada día trabaja el que más tiempo lleva sin guardia. En Navidad trabajan los seis.</p>
  ${serie ? '<p class="peq mut">El orden de los bloques lo elige el programa cada año, para no repetir la cremà ni los festivos y para igualar sábados y domingos.</p>' : `<p class="peq">Orden de los bloques, elegido por el programa: <b>${G.orden.join(' · ')}</b>. Procura no repetir la cremà ni los festivos de los años anteriores e igualar sábados, domingos y días rojos. Si no se puede, sale como aviso.</p>
  <p class="peq mut">Si las vacaciones de un bloque cogen el 19 o el 20 de marzo, se adelantan para que acaben el 18, como hizo el servicio en 2026 (si no caben, se quedan donde están y sale aviso). El turno que está fuera no hace refuerzos en sus días de descanso ni va a Fallas. Alrededor del 19 de marzo solo quedan dos turnos libres: para que vayan tres a Fallas, va también el que sale de guardia esa mañana (aviso inevitable).</p>
  <p class="peq mut"><b>Límites de este tipo.</b> El orden de los bloques es fijo, así que algunos criterios pueden no poder cumplirse: festivos que se repiten, días rojos acumulados o fines de semana. Esos avisos se marcan como inevitables.</p>
  <details class="mas"><summary>Vacaciones de cada turno (4 periodos de 8 días)</summary><div class="scroll"><table class="cifras-t"><thead><tr><th>Turno</th><th>Periodos</th></tr></thead><tbody>${T.map(t => `<tr><td><b>${t}</b></td><td>${v.filter(q => q.turno === t).map(q => `${FX.corta(q.ini)} a ${FX.corta(q.fin)}`).join(' · ')}</td></tr>`).join('')}</tbody></table></div></details>`}</div>`;
}
const filaVac = (v, i, a, q, n) => `<div class="f"><select ${a} data-k="turno" data-n="${i}" aria-label="Turno">${T.map(t => `<option${t === v.turno ? ' selected' : ''}>${t}</option>`).join('')}</select><input type="date" value="${esc(v.ini)}" ${a} data-k="ini" data-n="${i}" aria-label="Desde"><input type="date" value="${esc(v.fin)}" ${a} data-k="fin" data-n="${i}" aria-label="Hasta"><span class="peq mut">${n}</span><button class="b" style="padding:0" ${q} data-n="${i}" aria-label="Quitar">×</button></div>`;
const abiertos = () => [...document.querySelectorAll('#v-generar details')].map(d => d.open), repinta = () => { const o = abiertos(), habia = obreros.length; if (habia) parar(''); vistaGenerar(); if (habia) $('g-estado').textContent = 'Búsqueda parada: has cambiado los datos.'; document.querySelectorAll('#v-generar details').forEach((d, i) => d.open = o[i]); };
$('v-generar').onchange = e => { const x = e.target, d = x.dataset, id = x.id; if (d.l) { (d.l === 'vac' ? G.vac : G[d.l])[d.n][d.k] = x.value; if (d.l === 'vac') repinta(); return; }
  if (id === 'g-anyo') { const y = +x.value; if (y >= 2020 && y <= 2100) { const n = todos().find(c => c.anyo === y), tp = G.tipo; nuevoG(y, n); if (tp === '1-4') { G.tipo = '1-4'; pon14(); } repinta(); } return; }
  if (id === 'g-tipo') { G.tipo = x.value; if (G.tipo === '1-4') pon14(); else { const tp = G.tipo; nuevoG(G.anyo, todos().find(c => c.anyo === G.anyo && M.tipoCalendario(c).tipo !== '1-4')); G.tipo = tp; } G.partir = ''; return repinta(); } if (x.dataset.hy) { ponCuenta(+x.dataset.hy, x.value); return repinta(); } if (id === 'g-cuantos') { G.cuantos = +x.value; if (G.cuantos > 1) { G.partir = ''; if (G.intentos === 'fondo') G.intentos = 'normal'; } return repinta(); } if (id === 'g-ajustar') { G.ajustar = x.checked; return repinta(); } if (id === 'g-sin') { G.sin = x.checked; return repinta(); } if (id === 'g-partir') { G.partir = x.value; if (G.modo !== 'mano') G.modo = x.value ? 'base' : 'temporada'; G.ref = refPor(G.modo); return repinta(); } if (id === 'g-modo') { G.modo = x.value; if (G.modo !== 'mano') G.ref = refPor(G.modo); return repinta(); } if (d.ref) { G.ref[+d.ref] = Math.max(0, Math.min(31, Math.round(+x.value || 0))); G.modo = 'mano'; return repinta(); }
  const k = id.slice(2); if (k === 'acumular') G.acumular = x.checked; else if (['jornada', 'formacion', 'agp', 'ritmo', 'descanso'].includes(k)) { G[k] = +x.value; if (k !== 'ritmo' && k !== 'descanso') { G.ref = refPor(G.modo === 'mano' ? 'temporada' : G.modo); repinta(); } } else if (k in G) G[k] = x.value; };
$('v-generar').onclick = e => { const x = e.target, d = x.dataset; if (d.q) { (d.q === 'vac' ? G.vac : G[d.q]).splice(+d.n, 1); return repinta(); } if (d.add) { G[d.add].push({ f: G.anyo + '-01-02', n: '' }); return repinta(); }
  if (x.id === 'g-mas') { G.vac.push({ turno: 'A', ini: G.anyo + '-01-10', fin: G.anyo + '-01-17' }); return repinta(); } if (x.id === 'g-rotar') { const f = { anyo: G.anyo, vacaciones: G.vac }; G.vac = M.vacacionesRotadas(f, G.anyo); return repinta(); }
  if (d.abre) return abreCal(d.abre); if (x.id === 'g-cuadra') { G.ref = cuadra(G.ref, totalRef(), G.anyo); G.modo = 'mano'; return repinta(); } if (d.ini) return ir('inicio'); if (d.crear) { { const q = G?.cuantos || 1; nuevoG(+d.crear); G.cuantos = q; } return repinta(); } if (x.id === 'g-ir') return lanzar(); if (x.id === 'g-parar') return parar('Búsqueda parada.');
  if (d.bajarSerie) return bajaVarios(E.serieL || [], 'ambos');
  if (d.cand) { const c = E.cand[+d.cand]; if (!mios.includes(c)) { mios.push(c); guarda(); } abreCal(c.id, d.a); } };
function parar(t) { obreros.forEach(w => w.terminate()); obreros = []; if ($('g-ir')) { $('g-ir').disabled = false; $('g-parar').hidden = true; $('g-prog').hidden = true; if (t) $('g-estado').textContent = t; } }
const CODIGO = `;onmessage=e=>{const{k,tipo,y,cfg,prev,op,sig}=e.data;const av=(p,t)=>postMessage({k,p,t});try{
  if(tipo==='arregla')return postMessage({k,cal:Motor.arreglar(cfg,prev,{ms:op.ms,avance:q=>postMessage({k,queda:q})})});
  const base=tipo==='anyo'?Object.assign(cfg.tipo==='1-4'?Motor.prepararAnyo14(y,prev):Motor.prepararAnyo(y,prev,sig),cfg):cfg;
  postMessage({k,cal:Motor.generarLimpio(base,prev,Object.assign(op,{avance:av}))})}catch(x){postMessage({k,err:x.message})}}`;
const nuevoObrero = () => { const u = URL.createObjectURL(new Blob([$('motor').textContent + CODIGO], { type: 'text/javascript' })), w = new Worker(u); URL.revokeObjectURL(u); return w; };
const manos = () => Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
const BUSCA = { rapido: [2, { intentos: 4, pasos: 400000, pasos2: 1500000, vueltas: 2 }], normal: [4, { intentos: 6, pasos: 700000, pasos2: 3000000, vueltas: 3 }], fondo: [8, { intentos: 12, pasos: 1300000, pasos2: 7000000, vueltas: 4 }] };
/* Hace n intentos con semillas distintas. Si uno sale limpio y basta con uno, para. Si ninguno sale limpio, sigue buscando un rato más, con un tope de intentos y de minutos. */
function intenta(n0, mensaje, { basta, limpio, avance, listo, falla }) {
  let n = n0; const tope = Math.max(12, 3 * n0), hasta = Date.now() + ({ 2: 7, 4: 12 }[n0] || 20) * 6e4; // minutos que se alarga como mucho (con las normas de Fallas y días negros, más o menos la mitad de los intentos salen limpios)
  const hechos = Array(n).fill(0), s0 = Math.floor(Math.random() * 1e6), L = []; let sig = 0, fin = 0;
  const libres = [], da = w => { if (sig >= n) libres.push(w); else { const k = sig++; w.postMessage({ ...mensaje, k, op: { ...mensaje.op, semilla: s0 + k * 31 } }); } }, acaba = () => { obreros.forEach(w => w.terminate()); obreros = []; listo(L); };
  for (let q = 0; q < Math.min(n, manos()); q++) {
    let w; try { w = nuevoObrero(); } catch (x) { return falla('Este navegador no permite generar aquí.'); } w.onerror = () => falla('El generador se ha parado por un error del navegador.');
    w.onmessage = e => { const d = e.data; if (d.err) return falla(d.err); if (d.cal) { hechos[d.k] = 1; fin++; L.push(d.cal); if (fin === n && n < tope && Date.now() < hasta && !L.some(limpio)) { n = Math.min(tope, n + Math.max(1, obreros.length)); while (hechos.length < n) hechos.push(0); for (const w of libres.splice(0)) da(w); } avance(hechos.reduce((a, b) => a + b) / n, L); if (fin === n || basta && basta(d.cal)) return acaba(); da(w); } else { hechos[d.k] = Math.min(.99, d.p); avance(hechos.reduce((a, b) => a + b) / n, L); } };
    obreros.push(w); da(w);
  }
}
const notaPrev = p => p.length ? ' contando ' + lista(p.slice(0, 5).map(x => '«' + x.nombre + '»')) : ' sin contar ningún año anterior';
const enMarcha = si => { $('g-ir').disabled = si; $('g-parar').hidden = !si; $('g-prog').hidden = !si; };
function lanzar() {
  const err = t => { parar(''); $('g-error').innerHTML = `<p class="nota error">${esc(t)}</p>`; }; $('g-error').innerHTML = '';
  const h = historia(G.anyo); if (h.falta.includes(G.anyo - 1) && !G.sin) return err(`Falta el calendario de ${G.anyo - 1}. Cárgalo o créalo antes, o marca que quieres seguir sin él.`);
  const extra = Object.fromEntries(Object.entries(RU).filter(([q]) => !['jornada', 'formacion', 'agp'].includes(q))), reglas = G.jornada !== M.REGLAS.jornada || G.formacion !== 2 || G.agp !== 2 || Object.keys(extra).length ? { jornada: G.jornada, formacion: G.formacion, agp: G.agp, ...extra } : undefined, W = M.PESOS; if (G.cuantos > 1) return lanzarSerie(reglas, err);
  for (const v of G.vac) if (!v.ini || !v.fin || v.ini > v.fin || +v.ini.slice(0, 4) !== G.anyo || +v.fin.slice(0, 4) !== G.anyo) return err(`Revisa las vacaciones del turno ${v.turno}: las fechas deben ser de ${G.anyo} y estar en orden.`);
  for (const x of G.neg.concat(G.fest)) if (!/^\d{4}-\d\d-\d\d$/.test(x.f) || +x.f.slice(0, 4) !== G.anyo) return err(`Hay un festivo o día negro con una fecha que no es de ${G.anyo}.`);
  if (!T.every(t => G.vac.some(v => v.turno === t))) return err('Todos los turnos necesitan al menos un periodo de vacaciones.');
  const tr = totalRef(), sr = G.ref.reduce((a, b) => a + b); if (tr > 0 && sr !== tr) return err(`Los refuerzos por mes suman ${sr} y tienen que sumar ${tr}. Pulsa «Cuadrar» para ajustarlos.`);
  G.nombre = $('g-nombre').value.trim() || 'Generado ' + G.anyo; const prev = previos(G.anyo), base = G.partir ? busca(G.partir) : null, [n, op] = BUSCA[G.intentos];
  const pesos = base ? { cambio: 14, rojosAcumulados: 1, findes: .5, festivos: .5, repetirFestivo: 3, descansoCorto: .3, refRojos: 1, refCuatr: 1, hueco: 300, huecos: 0, ritmo: 1.6, findesSeguidos: 10, diasSemana: .1 } : { ritmo: Math.max(.4, G.ritmo), descansoCorto: W.descansoCorto * Math.max(.2, G.descanso) };
  const cfg = { anyo: G.anyo, nombre: G.nombre, vacaciones: G.vac.map(v => ({ ...v })).sort((a, b) => a.ini < b.ini ? -1 : 1), ajustes: (G.ajustes || []).filter(q => G.vac.some(v => v.turno === q.turno && v.ini === q.ahora[0] && v.fin === q.ahora[1])), festivos: G.fest, negros: [...G.neg].sort((a, b) => a.f < b.f ? -1 : 1), senalados: G.sen, acumular: G.acumular, reglas, refMes: tr <= 0 ? Array(12).fill(0) : G.modo !== 'base' ? G.ref.slice() : undefined }, sello = Date.now(), suelo = M.negrosForzados(G.anyo, prev) ? 21 : 0;
  if (G.tipo === '1-4') { const p = M.prepararAnyo14(G.anyo, prev, G.orden); Object.assign(cfg, { tipo: '1-4', orden: p.orden, vacaciones: p.vacaciones, descansos: p.descansos, fijos: p.fijos, ajustes: [] }); }
  E.cand = []; E.serie = null; resultados(); enMarcha(true);
  const pone = L => { E.cand = L.map((c, k) => { if (!c.origen) { c.id = `gen-${sello}-${k}`; c.origen = 'generado'; c.estado = 'propuesta'; c.fuente = `Generado con esta aplicación${notaPrev(prev)}. No es oficial.`; c.nombre = n > 1 ? `${cfg.nombre} (${k + 1})` : cfg.nombre; if (reglas) c.reglas = reglas; } return c; }).sort((a, b) => M.puntos(audita(a)) - M.puntos(audita(b)) || (a.coste.titulares + a.coste.refuerzos) - (b.coste.titulares + b.coste.refuerzos)); resultados(); };
  const sube = (p, L) => { $('g-prog').firstElementChild.style.width = 100 * p + '%'; $('g-estado').textContent = `Buscando… ${Math.round(100 * p)} %. ${pl(L.length, 'calendario listo', 'calendarios listos')}${L.length >= n ? '. Sigo buscando uno sin avisos' : ` de ${n}`}`; if (L.length !== E.cand.length) pone(L.slice()); }; sube(0, []);
  intenta(n, { cfg, prev, op: { ...op, base, pesos, ajustar: G.ajustar } }, { limpio: c => base || puntosG(M.auditar(c, prev, c.reglas)) <= suelo, avance: sube, falla: err, listo: L => { pone(L.slice()); const r = audita(E.cand[0]).resumen; parar(r.fallan ? 'Ninguno cumple todas las normas. Prueba con una búsqueda más larga o revisa las vacaciones.' : r.avisan ? `El primero es el mejor. Cumple todas las normas y le ${r.avisan === 1 ? 'queda 1 punto' : `quedan ${r.avisan} puntos`} de reparto. ${cierre([E.cand[0]])}` : 'Listo. El primero cumple todo.'); } });
}
/* Varios años seguidos: cada uno cuenta con los anteriores. */
function lanzarSerie(reglas, err) {
  const y0 = G.anyo, N = G.cuantos, sello = Date.now(), hechos = [], [n, op] = BUSCA[G.intentos], pesos = { ritmo: Math.max(.4, G.ritmo), descansoCorto: M.PESOS.descansoCorto * Math.max(.2, G.descanso) }, prev0 = previos(y0); if (!prev0.length) return err('Para generar varios años seguidos hace falta al menos el calendario del año anterior.');
  E.cand = []; E.serie = null; resultados(); enMarcha(true);
  const barra = p => { $('g-prog').firstElementChild.style.width = 100 * (hechos.length + p) / N + '%'; $('g-estado').textContent = `Repartiendo ${y0 + hechos.length} (${hechos.length + 1} de ${N})… ${Math.round(100 * p)} %`; };
  const uno = () => {
    const y = y0 + hechos.length, prev = hechos.slice().reverse().concat(prev0).slice(0, 5), suelo = M.negrosForzados(y, prev) ? 21 : 0, bien = c => puntosG(M.auditar(c, prev, c.reglas)) <= suelo; barra(0);
    intenta(n, { tipo: 'anyo', y, sig: N - hechos.length - 1, cfg: { nombre: 'Generado ' + y, acumular: G.acumular, ...(G.tipo === '1-4' ? { tipo: '1-4' } : {}), ...(reglas ? { reglas } : {}) }, prev, op: { ...op, pesos } }, { basta: bien, limpio: bien, avance: barra, falla: err, listo: L => {
      const c = L.map(x => [M.puntos(M.auditar(x, prev, x.reglas)), x]).sort((a, b) => a[0] - b[0])[0][1]; Object.assign(c, { id: `gen-${sello}-${y}`, nombre: `Generado ${y} (serie ${y0}-${y0 + N - 1})`, origen: 'generado', estado: 'propuesta', fuente: `Generado en serie${notaPrev(prev)}. No es oficial.` }); if (reglas) c.reglas = reglas; hechos.push(c);
      E.serie = hechos.map(x => x.id); mios.push(c); cuenta[y] = c.id; ponLS('cpbv-cuenta-v1', cuenta); cache.clear(); guarda(); resultados(); if (hechos.length < N) return uno();
      const m = hechos.filter(x => M.puntos(audita(x))).length; parar(m ? `${N} años generados, ${N - m} sin ningún aviso. ${cierre(hechos)}` : `${N} años generados. Todos cumplen todo.`); } });
  }; uno();
}
/* Vacaciones que se han movido un día para igualar los turnos. */
const movidas = c => c.ajustes?.length ? 'Vacaciones ajustadas para que todos tengan los mismos días: ' + c.ajustes.map(q => `${q.turno}, del ${FX.corta(q.ahora[0])} al ${FX.corta(q.ahora[1])} (iba del ${FX.corta(q.antes[0])} al ${FX.corta(q.antes[1])})`).join('; ') + '.' : '';
/* Qué le queda a un calendario y por qué. */
const forzado = c => { const k = 'f|' + c.anyo + '|' + previos(c.anyo).map(x => x.id + (x.v || 0)); if (!cache.has(k)) cache.set(k, M.negrosForzados(c.anyo, previos(c.anyo), c.vacaciones)); return cache.get(k); };
/* En el tipo de 2026 el orden de los bloques es fijo: lo que depende solo de él no se puede quitar retocando días. */
const ESQ14 = ['fallas-salida', 'festivo-repetido', 'rojos-acumulado', 'finde', 'findes-seguidos'], es14 = c => M.tipoCalendario(c).tipo === '1-4';
const quedan = c => audita(c).reglas.filter(r => r.estado !== 'ok').map(r => ({ r, sin: M.NEGRAS.includes(r.id) && forzado(c), fijo14: es14(c) && ESQ14.includes(r.id) }));
const NOTA14 = { 'fallas-salida': 'No se puede evitar con este tipo de calendario: el 18, el 19 y el 20 de marzo trabajan tres turnos y otro está fuera, así que solo quedan dos libres; para que vayan tres, va el que sale de guardia.', general: 'Viene del orden fijo de los bloques: no se puede quitar cambiando días sin romper ese orden.' };
const NOTAFIJA = (y, k) => k === 'vacaciones' ? `No se puede evitar con estas vacaciones: por cómo quedó ${y - 1}, repartir los días negros de ${y} deja siempre algún aviso de días negros.` : `No se puede evitar: por cómo quedó ${y - 1}, repartir los días negros de ${y} deja siempre un aviso, estén las vacaciones en el puesto que estén.`;
const pega = c => { const L = quedan(c); return L.length ? `<ul class="peq queda">${L.map(({ r, sin, fijo14 }) => `<li><b>${esc(r.nombre)}.</b> ${esc(r.casos[0]?.t || r.resumen)}${r.casos.length > 1 ? ` (y ${r.casos.length - 1} ${r.casos.length > 2 ? 'casos' : 'caso'} más)` : ''}. ${sin ? NOTAFIJA(c.anyo, forzado(c)) : fijo14 ? esc(NOTA14[r.id] || NOTA14.general) : esc(REMEDIO[r.id] || REMEDIO.general)}</li>`).join('')}</ul>` : ''; };
const cierre = L => { const Q = L.map(quedan), m = Q.filter(q => q.length).length, f = Q.filter(q => q.length && q.every(x => x.sin || x.fijo14)).length; return !m ? '' : m === f ? (Q.some(q => q.some(x => x.fijo14)) ? 'Lo que queda pendiente no se puede evitar: viene de años anteriores o del orden fijo de los bloques. Debajo tienes el motivo.' : 'Lo que queda pendiente no se puede evitar: viene de cómo quedaron los años anteriores. Debajo tienes el motivo.') : 'Debajo tienes lo que queda y cómo quitarlo. Una búsqueda más larga suele resolverlo.'; };
function resultados() {
  const e = $('g-res'); if (!e) return; if (E.serie) { e.innerHTML = tablaSerie(E.serie.map(busca).filter(Boolean)); return; }
  e.innerHTML = E.cand.slice(0, 6).map((c, i) => { const a = audita(c), r = a.resumen, n = T.map(t => a.acumulado[t].rojos); return `<div class="cand"><div><b>${esc(c.nombre)}</b> ${pill(a)}<div class="peq mut">Días rojos de cada turno, sumando los años: de ${Math.min(...n)} a ${Math.max(...n)}. ${movidas(c)}</div>${pega(c)}</div><div class="barra" style="margin:0"><button class="b" data-cand="${i}" data-a="calendario">Abrir</button><button class="b" data-cand="${i}" data-a="revision">Revisión</button></div></div>`; }).join('');
}
/* Quién hace cada día especial, año a año. */
function tablaSerie(L) {
  if (!L.length) return ''; E.serieL = L; const y0 = L[0].anyo, todosL = previos(y0).slice(0, 2).reverse().concat(L), D = [['01-01', 'Año Nuevo'], ['01-06', 'Reyes'], ['03-19', 'Cremà'], ['03-20', '20 de marzo'], ['12-24', 'Noche­buena'], ['12-25', 'Navidad'], ['12-31', 'Noche­vieja']], A = audita(L.at(-1)).acumulado, q = (c, m) => c.titular[FX.idx(c.anyo + '-' + m)];
  return `<div class="cab"><h3>Años generados</h3></div><p class="mut">Qué turno está de guardia cada día especial. Los de fondo gris ya estaban y sirven de partida.</p><div class="scroll"><table class="tb serie"><thead><tr><th>Año</th>${D.map(x => `<th>${x[1]}</th>`).join('')}<th>Resultado</th><th></th></tr></thead><tbody>${todosL.map(c => `<tr${L.includes(c) ? '' : ' class="previo"'}><td><b>${c.anyo}</b></td>${D.map(x => `<td>${punto(q(c, x[0]))}${q(c, x[0])}</td>`).join('')}<td>${pill(audita(c))}</td><td><button class="b" data-abre="${esc(c.id)}">Abrir</button></td></tr>`).join('')}</tbody></table></div>
  ${L.filter(c => quedan(c).length).map(c => `<h4>Lo que queda en ${c.anyo}</h4>${pega(c)}`).join('')}<details class="mas"><summary>Vacaciones de cada turno</summary><div class="scroll"><table class="tb"><thead><tr><th>Año</th>${T.map(t => `<th>Turno ${t}</th>`).join('')}</tr></thead><tbody>${L.map(c => `<tr><td>${c.anyo}</td>${T.map(t => `<td>${c.vacaciones.filter(v => v.turno === t).map(v => `${FX.corta(v.ini)} a ${FX.corta(v.fin)}`).join('<br>')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${L.filter(c => c.ajustes?.length).map(c => `<p class="peq mut">${c.anyo}. ${movidas(c)}</p>`).join('')}</details><p class="mut" style="margin-top:12px">Suma de todos los años cargados hasta ${L.at(-1).anyo}. Lo justo es que las seis columnas acaben casi iguales.</p><div class="scroll"><table class="tb"><thead><tr><th></th>${T.map(t => `<th>Turno ${t}</th>`).join('')}</tr></thead><tbody><tr><td>Días negros</td>${T.map(t => `<td>${A[t].negros}</td>`).join('')}</tr><tr><td>Días rojos</td>${T.map(t => `<td>${A[t].rojos}</td>`).join('')}</tr></tbody></table></div><p class="peq mut">Ya están guardados en «Calendarios». Cada año cuenta para repartir el siguiente.</p><div class="barra"><button class="b pri" data-bajar-serie="1">Descargar los ${L.length} años (Excel y copia para la aplicación)</button></div>`;
}

/* ---------- navegación ---------- */
/* Cuadrante con la revisión desplegable a la derecha. */
function vistaCalendario() { vistaCuadro(); pintaPanel(); }
function pintaPanel() {
  const c = act(), a = audita(c), [k, t] = estadoDe(a), b = $('b-rev'); b.className = 'b rev ' + k; b.innerHTML = `${E.panel ? 'Ocultar la revisión' : 'Revisión'} <span>${icono[k]} ${t}</span>`; b.setAttribute('aria-expanded', !!E.panel);
  $('v-revision').hidden = !E.panel; $('v-calendario').classList.toggle('con-panel', !!E.panel); if (E.panel) vistaRevision();
}
$('b-rev').onclick = () => { E.panel = !E.panel; pintaPanel(); };
/* Tema claro u oscuro (antracita). */
const ponTema = t => { document.documentElement.dataset.theme = t; ponLS('cpbv-tema', t); $('b-tema').textContent = t === 'dark' ? 'Claro' : 'Oscuro'; $('b-tema').setAttribute('aria-label', t === 'dark' ? 'Pasar al tema claro' : 'Pasar al tema oscuro'); const m = $('mas-tema'); if (m) m.textContent = t === 'dark' ? 'Tema claro' : 'Tema oscuro'; };
ponTema(leeLS('cpbv-tema', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('b-tema').onclick = () => ponTema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
/* Varios calendarios de una vez: un .zip con un Excel y una copia de cada uno. */
function bajaVarios(L, que) {
  if (!L.length) return aviso('Marca al menos un calendario.'); const F = [], xl = c => [nomFich(c) + '.xlsx', window.Excel.calendario(M, c, audita(c))], js = c => [nomFich(c) + '.json', JSON.stringify(c, null, 1)];
  for (const c of L) { if (que !== 'json') F.push(xl(c)); if (que !== 'excel') F.push(js(c)); }
  if (F.length === 1) return descarga(F[0][0], F[0][1], /xlsx$/.test(F[0][0]) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/json');
  descarga(L.length === 1 ? nomFich(L[0]) + '.zip' : `Calendarios ${Math.min(...L.map(c => c.anyo))}-${Math.max(...L.map(c => c.anyo))}.zip`, window.Excel.zip(F), 'application/zip');
}
const PINTA = { mio: vistaMio, inicio: vistaInicio, calendario: vistaCalendario, contadores: vistaContadores, reglas: vistaReglas, comparar: vistaComparar, generar: vistaGenerar };
function pinta() { ponLS('cpbv-ultimo', E.id); cabecera(); Object.keys(PINTA).forEach(k => $('v-' + k).hidden = k !== E.vista); pintaAbajo(); if (E.vista !== 'generar' || !obreros.length) PINTA[E.vista](); if (E.vista !== 'calendario') vistaCalendario(); sugerencias(); }
function ruta() { let h = location.hash.slice(1); if (h === 'revision') { h = 'calendario'; E.panel = true; } E.vista = Object.hasOwn(PINTA, h) ? h : yo && esMovil() ? 'mio' : 'inicio'; $('mas').hidden = true; cierraGlobo(); if (E.vista !== 'calendario') cerrar(); pinta(); }
addEventListener('hashchange', ruta); addEventListener('keydown', e => { if (e.key === 'Escape') { cierraGlobo(); cerrar(); cierraAsistente(); } });
/* ayuda al pasar por encima */
const tip = $('tip'); function muestra(e) { const x = e.target.closest && e.target.closest('[data-tip]'); if (!x) { if (!tAviso) tip.style.display = 'none'; return; } clearTimeout(tAviso); tAviso = 0; const r = x.getBoundingClientRect(); tip.textContent = x.dataset.tip; tip.style.cssText = 'display:block'; const w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (r.top > 80 ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + 'px'; }
document.addEventListener('mouseover', muestra); document.addEventListener('focusin', muestra);
