const M = window.Motor, FX = M.fechas, T = M.TURNOS, $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'], DS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const larga = f => { const y = +f.slice(0, 4), i = FX.idx(f); return `${DIAS[FX.semana(y, i)]} ${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1].toLowerCase()}`; };
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

/* ---------- estado ---------- */
const FIJOS = JSON.parse($('datos').textContent), CLAVE = 'cpbv-calendarios-v1', leeLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, ponLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: vale para esta visita */ } };
let mios = []; try { mios = (JSON.parse(localStorage.getItem(CLAVE)) || []).map(limpia).filter(Boolean); } catch (e) { mios = []; }
const E = { id: leeLS('cpbv-ultimo', 'cpbv-2027-aprobado'), vista: 'inicio', ver: '', dia: null, atras: [], comp: null, calor: 'rojos', cand: [] };
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(mios)); } catch (e) { aviso('Este navegador no deja guardar. Usa Descargar, «Copia para esta aplicación», para no perder los cambios.'); } };
const todos = () => FIJOS.concat(mios), busca = id => todos().find(c => c.id === id), act = () => busca(E.id) || FIJOS[0];
/* Un calendario importado o guardado se reconstruye campo a campo: lo que no tenga la forma correcta se descarta. No puede traer normas relajadas, solo la jornada. */
function limpia(c) {
  try {
    if (!c || !Number.isInteger(c.anyo) || c.anyo < 2000 || c.anyo > 2100) return null; const n = FX.diasAnyo(c.anyo), f = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x && +x.slice(0, 4) === c.anyo;
    if (typeof c.titular !== 'string' || c.titular.length !== n || !/^[A-F]+$/.test(c.titular) || !Array.isArray(c.refuerzo) || c.refuerzo.length !== n || !c.refuerzo.every(r => r === null || typeof r === 'string' && /^[a-f][1-5][1-3]$/.test(r))) return null;
    if (!Array.isArray(c.vacaciones) || !c.vacaciones.every(v => T.includes(v.turno) && f(v.ini) && f(v.fin) && v.ini <= v.fin)) return null;
    const txt = (x, d) => typeof x === 'string' ? x.slice(0, 160) : d, dias = L => Array.isArray(L) ? L.filter(x => x && f(x.f)).map(x => ({ f: x.f, n: txt(x.n, '') })) : [];
    if (!dias(c.negros).length || !dias(c.festivos).length) return null;
    const num = (x, a, b) => typeof x === 'number' && x >= a && x <= b, r = c.reglas, ft = c.fallas && Array.isArray(c.fallas.turnos) && c.fallas.turnos.every(t => T.includes(t)) ? c.fallas.turnos.slice() : null;
    const k = { id: /^(mio|gen)-[\w-]+$/.test(c.id) ? c.id : 'mio-' + Date.now(), nombre: txt(c.nombre, 'Importado').slice(0, 80), anyo: c.anyo, estado: ['borrador', 'aprobado'].includes(c.estado) ? c.estado : 'propuesta', origen: ['subido', 'copia', 'generado'].includes(c.origen) ? c.origen : /^gen-/.test(c.id) ? 'generado' : c.estado === 'borrador' ? 'copia' : 'subido', fuente: txt(c.fuente, ''), titular: c.titular, refuerzo: c.refuerzo.slice(),
      vacaciones: c.vacaciones.map(v => ({ turno: v.turno, ini: v.ini, fin: v.fin })), festivos: dias(c.festivos), negros: dias(c.negros), senalados: dias(c.senalados), fallas: { f: c.anyo + '-03-19', turnos: ft, horas: c.fallas && num(c.fallas.horas, 0, 24) ? c.fallas.horas : null } };
    if (r && num(r.jornada, 500, 3000) && num(r.formacion, 0, 6) && num(r.agp, 0, 6)) k.reglas = { jornada: r.jornada, formacion: r.formacion, agp: r.agp };
    M.auditar(k, []); return k;
  } catch (e) { return null; }
}
/* De cada año cuenta un solo calendario: el que elija la persona; si no elige, el aprobado. */
const cuenta = leeLS('cpbv-cuenta-v1', {}), historia = anyo => M.historia(todos(), anyo, cuenta), previos = anyo => historia(anyo).cals;
const ponCuenta = (y, id) => { cuenta[y] = id; ponLS('cpbv-cuenta-v1', cuenta); cache.clear(); };
/* Qué es cada calendario, dicho en claro. */
const FIJO = {
  'cpbv-2027-recomendado': ['Nuestra propuesta', 'El firmado, rehecho sin errores: cumple las normas y todos los criterios de reparto, y compensa lo que cada turno trabajó en 2026. No es oficial.'],
  'cpbv-2027-aprobado': ['Firmado', 'El calendario oficial de 2027: Decreto 2026-1770, de 18 de diciembre de 2026.'],
  'cpbv-2027-propuesta-b13': ['Propuesta anterior', 'La B-1.3, una de las que se manejaron antes de aprobar el calendario.'],
  'cpbv-2027-propuesta-a1': ['Propuesta anterior', 'La A-1, una de las que se manejaron antes de aprobar el calendario.'],
  'cpbv-2026': ['Firmado', 'El calendario oficial de 2026. Sirve de punto de partida para repartir 2027.'] };
const tipo = c => FIJO[c.id] || (c.origen === 'generado' ? ['Generado', c.fuente || 'Lo ha hecho el generador de esta aplicación.'] : c.origen === 'copia' ? ['Tu copia', c.fuente || 'Copia que has editado a mano.'] : c.estado === 'aprobado' ? ['Firmado, subido por ti', c.fuente || 'Lo has subido tú como calendario oficial.'] : ['Subido por ti', c.fuente || 'Calendario que has cargado en este navegador.']);
const cache = new Map(); const audita = c => { const p = previos(c.anyo), k = c.id + '|' + p.map(x => x.id) + '|' + (c.v || 0); if (!cache.has(k)) cache.set(k, M.auditar(c, p, c.reglas)); return cache.get(k); };

let tAviso; function aviso(t) { const e = $('tip'); e.textContent = t; e.style.cssText = 'display:block;left:50%;bottom:24px;transform:translateX(-50%)'; clearTimeout(tAviso); tAviso = setTimeout(() => e.style.display = 'none', 4200); }
async function descarga(nombre, datos, tipo) {
  try { if (window.claude && window.claude.use) { const d = await window.claude.use('downloads'); if (d) { await d.save({ filename: nombre, data: new Blob([datos], { type: tipo }) }); return; } } } catch (e) { aviso('No se ha guardado el fichero.'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([datos], { type: tipo })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- cabecera ---------- */
const VISTAS = [['inicio', 'Calendarios'], ['calendario', 'Cuadrante'], ['revision', 'Revisión'], ['contadores', 'Contadores'], ['comparar', 'Comparar'], ['generar', 'Crear un año']];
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
  $('actual').hidden = E.vista === 'inicio' || E.vista === 'generar'; $('a-tipo').textContent = `${t}, ${c.anyo}`; $('a-nombre').textContent = c.nombre; $('a-desc').textContent = d; $('estado').innerHTML = pill(audita(c)); $('a-tira').innerHTML = tira(c); $('borrar').hidden = !mios.includes(c); if ($('borrar').dataset.de !== c.id) { $('borrar').dataset.de = c.id; delete $('borrar').dataset.ok; $('borrar').textContent = 'Eliminar'; }
}
const ir = v => { if (location.hash.slice(1) === v) ruta(); else location.hash = v; };
const abreCal = (id, v = 'calendario') => { E.id = id; E.atras = []; ponLS('cpbv-ultimo', id); cerrar(); ir(v); scrollTo(0, 0); };
$('nav').onclick = e => { const v = e.target.dataset.v; if (v) ir(v); };
$('a-cambiar').onclick = () => ir('inicio');

/* ---------- cuadrante ---------- */
function casosPorDia(a) { const m = {}; for (const r of a.reglas) if (r.estado !== 'ok') for (const c of r.casos) if (c.f) (m[c.f] = m[c.f] || []).push([r, c]); return m; }
function vistaCalendario() {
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
  const ob = M.guardiasObjetivo(Object.assign({}, M.REGLAS, c.reglas)), ft = c.fallas && c.fallas.turnos ? `Noche de Fallas (19 de marzo, 9 h): refuerzan los turnos ${c.fallas.turnos.join(', ')}.` : '';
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
  ${f.slice(5) === '03-19' ? `<fieldset class="fallas"><legend>Turnos que refuerzan esta noche (9 h)</legend>${T.map(t => `<label><input type="checkbox" data-t="${t}"${c.fallas?.turnos?.includes(t) ? ' checked' : ''}> ${t}</label>`).join('')}</fieldset>` : ''}
  ${casos.length ? '<button class="b" id="e-arregla">Buscar un cambio que lo arregle</button>' : ''}
  <p class="peq mut">${mios.includes(c) ? 'Los cambios se guardan en este navegador.' : 'Al cambiar algo se crea una copia tuya. El original no se toca.'}</p>`;
  if ($('e-arregla')) $('e-arregla').onclick = () => { cerrar(); abreAsistente(); pregunta(`Arregla el ${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1].toLowerCase()}`); };
  $('cierra').onclick = cerrar; $('e-t').onchange = e => cambia(k => { k.titular = k.titular.slice(0, i) + e.target.value + k.titular.slice(i + 1); }); $('e-r').onchange = e => cambia(k => { k.refuerzo[i] = e.target.value || null; });
  const ff = document.querySelector('#ficha .fallas'); if (ff) ff.onchange = () => { const L1 = [...ff.querySelectorAll('input:checked')].map(x => x.dataset.t); cambia(k => { k.fallas = { f: c.anyo + '-03-19', turnos: L1.length ? L1 : null, horas: L1.length ? 9 : null }; }); };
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
$('deshacer').onclick = () => { const c = act(), p = E.atras.pop(); if (p) { Object.assign(c, p); c.v = (c.v || 0) + 1; guarda(); pinta(); if (E.dia !== null) abrir(E.dia); } };
$('borrar').onclick = () => { const c = act(); if (!$('borrar').dataset.ok) { $('borrar').dataset.ok = 1; $('borrar').textContent = '¿Seguro? Eliminar'; setTimeout(() => { delete $('borrar').dataset.ok; $('borrar').textContent = 'Eliminar'; }, 3000); return; } delete $('borrar').dataset.ok; $('borrar').textContent = 'Eliminar'; mios = mios.filter(x => x !== c); cache.clear(); guarda(); abreCal('cpbv-2027-aprobado', 'inicio'); };

/* ---------- exportar ---------- */
$('menu').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') $('menu').open = false; }); document.addEventListener('click', e => { if (!e.target.closest('#menu')) $('menu').open = false; });
const nomFich = c => 'Calendario ' + c.anyo + ' ' + c.nombre.normalize('NFD').replace(/[^\w .-]/g, '').slice(0, 60);
$('x-excel').onclick = () => { const c = act(); descarga(nomFich(c) + '.xlsx', window.Excel.calendario(M, c, audita(c)), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); };
$('x-json').onclick = () => descarga(nomFich(act()) + '.json', JSON.stringify(act(), null, 1), 'application/json');
$('x-print').onclick = () => window.print();
$('x-ics').onclick = () => { const c = act(), s = E.ver, t = s[0].toUpperCase(), ev = [], D = i => FX.fecha(c.anyo, 0) && new Date(Date.UTC(c.anyo, 0, 1) + i * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  c.titular.split('').forEach((x, i) => { const r = c.refuerzo[i] === s; if (x === t || r) ev.push(`BEGIN:VEVENT\r\nUID:${c.anyo}-${i}-${s}@calendario-cpbv\r\nDTSTAMP:${c.anyo}0101T000000Z\r\nDTSTART:${D(i)}T080000\r\nDTEND:${D(i + 1)}T080000\r\nSUMMARY:${r ? 'Refuerzo ' + s : 'Guardia turno ' + t}\r\nEND:VEVENT`); });
  c.vacaciones.filter(v => v.turno === t).forEach((v, k) => ev.push(`BEGIN:VEVENT\r\nUID:${c.anyo}-vac${k}-${s}@calendario-cpbv\r\nDTSTAMP:${c.anyo}0101T000000Z\r\nDTSTART;VALUE=DATE:${D(FX.idx(v.ini))}\r\nDTEND;VALUE=DATE:${D(FX.idx(v.fin) + 1)}\r\nSUMMARY:Vacaciones\r\nEND:VEVENT`));
  descarga(`Guardias ${c.anyo} ${s}.ics`, `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Calendario CPBV//ES\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`, 'text/calendar'); };

/* ---------- revisión ---------- */
function vistaRevision() {
  const c = act(), a = audita(c), r = a.resumen, bloque = (g, tit, sub) => { const L = a.reglas.filter(x => x.grupo === g), o = { falla: 0, aviso: 1, ok: 2 }; L.sort((p, q) => o[p.estado] - o[q.estado]);
    return `<div class="cab"><h2>${tit}</h2><span class="mut">${sub}</span></div>` + L.map(x => { const cab = `<span class="pill ${x.estado}">${icono[x.estado]} ${{ ok: 'Correcto', aviso: 'A revisar', falla: 'Incumple' }[x.estado]}</span><span class="tx"><b>${esc(x.nombre)}</b><small>${x.estado === 'ok' ? esc(x.resumen) : esc(x.base)}</small></span><span class="res">${x.estado === 'ok' ? '' : esc(x.resumen)}</span>`;
      return `<div class="regla">${x.casos.length ? `<details><summary>${cab}</summary><p class="pide">${esc(AYUDA[x.id] || '')} <span class="mut">Fuente: ${esc(x.base)}.</span></p><ul>${x.casos.map(k => `<li>${k.f && +k.f.slice(0, 4) === c.anyo ? `<button class="ir" data-ir="${FX.idx(k.f)}">${FX.corta(k.f)}</button>` : '<span></span>'}<span>${esc(k.t)}</span></li>`).join('')}</ul></details>` : `<details><summary>${cab}</summary><p class="pide">${esc(AYUDA[x.id] || '')} <span class="mut">Fuente: ${esc(x.base)}.</span></p></details>`}</div>`; }).join(''); };
  const pv = previos(c.anyo);
  $('v-revision').innerHTML = `<h2>${r.fallan ? pl(r.fallan, 'norma incumplida', 'normas incumplidas') + ' y ' : ''}${r.avisan ? pl(r.avisan, 'punto de reparto a revisar', 'puntos de reparto a revisar') : r.fallan ? 'reparto correcto' : 'Cumple todas las comprobaciones'}</h2>
  <p class="lead mut" style="margin-top:6px">${c.reglas ? `Jornada usada en este calendario: ${String(c.reglas.jornada).replace('.', ',')} h, ${c.reglas.formacion} guardias de formación y ${c.reglas.agp} de asuntos propios. ` : ''}${r.total} comprobaciones persona a persona (90 posiciones, ${FX.diasAnyo(c.anyo)} días). ${pv.length ? 'Años anteriores tenidos en cuenta: ' + pv.map(x => esc(x.nombre)).join(', ') + '.' : ''}</p>
  ${pv.length ? textoCompensa(c) : `<p class="nota">No está cargado el calendario de ${c.anyo - 1}. Sin él no se puede comprobar si alguien repite Navidad, Fallas o festivos, ni si el reparto compensa. <button class="ir" data-ini="1">Cargarlo</button></p>`}
  ${bloque('norma', 'Normas', 'Si falla una, el calendario está mal')}${bloque('equidad', 'Reparto', 'Criterios de equidad entre turnos y personas')}`;
}
$('v-revision').onclick = e => { if (e.target.dataset.ini) return ir('inicio'); const b = e.target.closest('[data-ir]'); if (b) { ir('calendario'); abrir(+b.dataset.ir); } };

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
function vistaContadores() {
  const c = act(), a = audita(c), K = a.contadores.turnos, A = a.acumulado, pv = previos(c.anyo), P = pendientes(c, a), med = k => T.reduce((s, t) => s + k(t), 0) / 6, raro = (v, m, d) => Math.abs(v - m) > d ? ' class="mal"' : '';
  const nT = Math.round(FX.diasAnyo(c.anyo) / 6);
  const tabla = `<div class="scroll"><table class="tb"><thead><tr><th>Turno</th><th>Guardias de turno</th><th>Refuerzos por persona</th><th>Total por persona</th><th>Sábados</th><th>Domingos</th><th>Festivos entre semana</th><th>Días rojos</th><th>Días negros</th><th>Vacaciones (días)</th><th>De ellas, julio y agosto</th></tr></thead><tbody>${T.map(t => { const k = K[t], rp = k.refuerzos / 15; return `<tr><td>${punto(t)}${t}</td><td${raro(k.titulares, nT, 1)}>${k.titulares}</td><td>${Number.isInteger(rp) ? rp : rp.toFixed(1).replace('.', ',')}</td><td${k.titulares + rp === P.ob ? '' : ' class="mal"'}>${+(k.titulares + rp).toFixed(1)} de ${P.ob}</td><td${raro(k.sabados, med(q => K[q].sabados), 1.7)}>${k.sabados}</td><td${raro(k.domingos, med(q => K[q].domingos), 1.7)}>${k.domingos}</td><td>${k.festivos}</td><td>${k.rojos}</td><td>${k.negros.length}</td><td${raro(k.vacDias, Math.max(...T.map(q => K[q].vacDias)), 0)}>${k.vacDias}</td><td>${k.vacVerano}</td></tr>`; }).join('')}</tbody></table></div>`;
  const falta = P.L.filter(x => x[1].length), pend = `<div class="cab"><h2>Lo que falta por colocar</h2></div>` + (falta.length ? falta.map(([t, L]) => `<p style="padding:6px 0;border-top:1px solid var(--line)">${punto(t)}<b>Turno ${t}</b>: ${L.map(([s, d]) => `${s} ${d > 0 ? (d === 1 ? 'le falta 1 guardia' : `le faltan ${d}`) : (d === -1 ? 'le sobra 1' : `le sobran ${-d}`)}`).join(' · ')}</p>`).join('') : `<p>Nada pendiente: las 90 posiciones tienen sus ${P.ob} guardias.</p>`);
  /* rojos acumulados */
  const anyos = pv.slice().reverse().concat([c]), ser = anyos.map(x => M.contadores(x, previos(x.anyo)[0]).turnos), mx = Math.max(...T.map(t => A[t].rojos));
  const colorA = i => i === anyos.length - 1 ? 'var(--serie)' : 'var(--serie0)';
  const g1 = `<div><h3>Días rojos, ${anyos.map(x => x.anyo).join(' + ')}</h3><p class="peq mut">Guardias de turno en sábado, domingo, festivo o día negro. Lo justo es que las seis barras acaben igual.</p><div class="barras">${T.map(t => `<div><span>Turno ${t}</span><div class="pista" tabindex="0" data-tip="${anyos.map((x, i) => `${x.anyo}: ${ser[i][t].rojos}`).join('\n')}\nTotal: ${A[t].rojos}">${ser.map((s, i) => `<i style="width:${100 * s[t].rojos / mx}%;background:${colorA(i)}"></i>`).join('')}</div><span>${A[t].rojos}</span></div>`).join('')}</div>${anyos.length > 1 ? `<div class="leyenda">${anyos.map((x, i) => `<span><i style="background:${colorA(i)}"></i>${x.anyo}</span>`).join('')}</div>` : ''}</div>`;
  /* días negros */
  const md = c.negros.map(x => x.f.slice(5)), g2 = `<div><h3>Quién hace cada día negro</h3><div class="scroll"><table class="tb negros" style="display:table"><thead><tr><th>Día</th>${anyos.map(x => `<th>${x.anyo}</th>`).join('')}</tr></thead><tbody>${c.negros.map((n, j) => `<tr><td>${esc(n.n)} (${FX.corta(n.f)})</td>${anyos.map(x => { const q = x.negros.find(z => z.f.slice(5) === md[j]); return `<td>${q ? `<b>${x.titular[FX.idx(q.f)]}</b>` : '–'}</td>`; }).join('')}</tr>`).join('')}<tr class="sum"><td>Acumulado</td><td colspan="${anyos.length}">${T.map(t => t + ' ' + A[t].negros).join(' · ')}</td></tr></tbody></table></div></div>`;
  /* refuerzos por mes */
  const rm = a.contadores.meses.refuerzos, mm = Math.max(...rm, 1), g3 = `<div><h3>Refuerzos por mes</h3><p class="peq mut">Días del mes con un refuerzo asignado.</p><div class="cols">${rm.map((v, i) => `<div tabindex="0" data-tip="${MES[i]}: ${v} refuerzos"><div style="display:block;height:auto;text-align:center;width:100%">${v}<i style="height:${Math.round(138 * v / mm)}px;margin:auto"></i></div></div>`).join('')}</div><div class="colx">${MES.map(x => `<span>${x[0]}</span>`).join('')}</div></div>`;
  /* mapa por subíndice */
  const op = { rojos: ['En día rojo', s => s.rojos, 3], r24: ['Con 24 h o menos de descanso al lado', s => s.r24, 4], sep: ['Días entre refuerzos (mínimo)', s => { let m = 999; for (let i = 1; i < s.dias.length; i++) m = Math.min(m, s.dias[i] - s.dias[i - 1]); return m; }, -1] }, [tt, fv, tope] = op[E.calor], es = M.subindices('A').map(s => s.slice(1));
  const S = s => a.contadores.sub[s] || { dias: [], rojos: 0, r24: 0 }, tono = v => tope > 0 ? v / tope : v >= 60 ? .12 : v >= 45 ? .5 : 1;
  const g4 = `<div><h3>Refuerzos de cada subíndice</h3><div class="barra" style="margin:8px 0 0">${Object.entries(op).map(([k, o]) => `<button class="b peq" data-calor="${k}" aria-pressed="${k === E.calor}">${o[0]}</button>`).join('')}</div><div class="calor"><span></span>${es.map(x => `<span>${x}</span>`).join('')}${T.map(t => `<span>${t}</span>` + M.subindices(t).map(s => { const k = S(s), v = fv(k), z = Math.min(1, tono(v)); return `<button data-sub="${s}" data-tip="${s}: ${k.dias.map(i => FX.corta(FX.fecha(c.anyo, i))).join(', ')}\nEn rojo: ${k.rojos}. Con 24 h o menos: ${k.r24}" style="background:color-mix(in srgb,var(--serie) ${Math.round(8 + 82 * z)}%,var(--bg));color:${z > .55 ? '#fff' : 'var(--ink)'}">${v === 999 ? '–' : v}</button>`; }).join('')).join('')}</div><p class="peq mut" style="margin-top:8px">${tt}. Toca un subíndice para ver su calendario.</p></div>`;
  const mt = `<div class="cab"><h2>Guardias de turno por mes</h2></div><div class="scroll"><table class="tb"><thead><tr><th>Turno</th>${MES.map(x => `<th>${x.slice(0, 3)}</th>`).join('')}</tr></thead><tbody>${T.map(t => `<tr><td>${punto(t)}${t}</td>${K[t].meses.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const vc = `<div class="cab"><h2>Vacaciones y descanso alrededor</h2></div><div class="scroll"><table class="tb"><thead><tr><th>Turno</th><th>Periodo</th><th>Días</th><th>Días seguidos sin guardia de turno</th></tr></thead><tbody>${a.vacaciones.slice().sort((p, q) => p.turno < q.turno ? -1 : p.turno > q.turno ? 1 : p.ini < q.ini ? -1 : 1).map(v => `<tr><td>${punto(v.turno)}${v.turno}</td><td>${FX.corta(v.ini)} a ${FX.corta(v.fin)}</td><td>${v.dias}</td><td>${v.libres === null ? 'sigue en enero' : v.libres}</td></tr>`).join('')}</tbody></table></div>`;
  const cmp = pv.length ? `<div class="cab"><h2>Compensación con ${pv.map(x => x.anyo).reverse().join(' y ')}</h2></div><p class="mut">Lo justo es que se igualen las sumas, no cada año por separado.</p><div class="scroll"><table class="tb"><thead><tr><th>Turno</th><th>Días rojos antes</th><th>Días rojos ${c.anyo}</th><th>Suma</th><th>Días negros antes</th><th>Días negros ${c.anyo}</th><th>Suma</th></tr></thead><tbody>${M.compensacion(c, pv).map(x => `<tr><td>${punto(x.turno)}${x.turno}</td><td>${x.rojosAntes}</td><td>${x.rojos}</td><td><b>${x.rojosAntes + x.rojos}</b></td><td>${x.negrosAntes}</td><td>${x.negros}</td><td><b>${x.negrosAntes + x.negros}</b></td></tr>`).join('')}</tbody></table></div>${textoCompensa(c)}` : '';
  $('v-contadores').innerHTML = `<h2>Contadores por turno</h2>${tabla}${cmp}${pend}<div class="graf">${g1}${g2}${g3}${g4}</div>${mt}${vc}`;
}
$('v-contadores').onclick = e => { const k = e.target.dataset.calor, s = e.target.dataset.sub; if (k) { E.calor = k; vistaContadores(); } if (s) { E.ver = s; ir('calendario'); } };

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
const diasDe = y => MES.map((_, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate());
const totalRef = () => 90 * M.guardiasObjetivo({ ...M.REGLAS, jornada: G.jornada, formacion: G.formacion, agp: G.agp }) - 15 * FX.diasAnyo(G.anyo);
/* Lleva doce números a un total sin salirse de los días de cada mes. */
function cuadra(v, total, y) { const D = diasDe(y), r = v.map((x, m) => Math.max(0, Math.min(D[m], Math.round(x)))); for (let k = 0; k < 800; k++) { const d = total - r.reduce((a, b) => a + b); if (!d) break; const L = r.map((x, m) => [d > 0 ? D[m] - x : x === D[m] ? 0 : x, m]).filter(q => q[0] > 0).sort((a, b) => b[0] - a[0]); if (!L.length) { if (d > 0) break; r[r.indexOf(Math.max(...r))]--; continue; } r[L[0][1]] += Math.sign(d); } return r; }
function refPor(modo) {
  const t = Math.max(0, totalRef()), y = G.anyo; if (modo === 'mano') return G.ref; if (modo === 'base' && G.partir) return M.contadores(busca(G.partir)).meses.refuerzos.slice();
  if (modo === 'aprobado') { const a = todos().filter(c => c.estado === 'aprobado').sort((p, q) => q.anyo - p.anyo)[0]; return cuadra(M.contadores(a).meses.refuerzos, t, y); }
  if (modo === 'igual') return cuadra(diasDe(y).map(d => Math.floor(t * d / FX.diasAnyo(y))), t, y); return M.refuerzosPorTemporada(y, t);
}
function nuevoG(anyo, base) {
  const ant = base || previos(anyo)[0] || todos().slice().sort((a, b) => Math.abs(a.anyo - anyo) - Math.abs(b.anyo - anyo))[0], mismo = ant.anyo === anyo;
  G = { anyo, nombre: 'Generado ' + anyo, jornada: ant.reglas?.jornada || M.REGLAS.jornada, formacion: 2, agp: 2, acumular: true, sin: false, modo: 'temporada', ref: null, ritmo: 1, descanso: 1, intentos: 'normal', partir: '',
    vac: mismo ? ant.vacaciones.map(v => ({ ...v })) : M.vacacionesRotadas(ant, anyo, Math.max(1, Math.abs(anyo - ant.anyo))), fest: mismo ? ant.festivos.map(x => ({ ...x })) : M.festivosPorDefecto(anyo), neg: mismo ? ant.negros.map(x => ({ ...x })) : M.negrosPorDefecto(anyo), sen: [{ f: anyo + '-03-20', n: 'Día siguiente a San José' }] };
  G.ref = refPor('temporada');
}
const NIV = { 0: 'Poca', 1: 'Normal', 2.5: 'Mucha' };
/* Qué años cuentan para repartir, y qué falta. */
function panelHistoria() {
  const h = historia(G.anyo), a = G.anyo - 1, op = todos().filter(c => c.anyo === a);
  if (h.falta.includes(a)) return `<div class="falta"><h3>Falta el calendario de ${a}</h3><p>Para repartir ${G.anyo} hay que saber qué trabajó cada turno en ${a}. Sin él, alguien podría repetir Navidad o Fallas dos años seguidos y no se compensaría nada.${h.falta.length > 1 ? ` También faltan ${h.falta.filter(y => y !== a).join(' y ')}: empieza por el más antiguo.` : ''}</p>
    <div class="barra"><button class="b pri" data-crear="${h.falta[0]}">Crear antes ${h.falta[0]}</button><button class="b" data-ini="1">Subir el de ${h.falta[0]}</button></div><label class="marca"><input type="checkbox" id="g-sin"${G.sin ? ' checked' : ''}> Seguir sin ${a}. Entiendo que no se comprobará nada entre años.</label></div>`;
  if (!op.length) return `<div class="falta"><p>No hay ningún año anterior a ${G.anyo} cargado. El reparto será justo dentro del año, pero no podrá compensar nada. <button class="ir" data-ini="1">Subir uno</button></p></div>`;
  return `<div class="cuentan"><label class="campo">Calendario de ${a} que cuenta<select id="g-hist">${op.map(c => `<option value="${esc(c.id)}"${c.id === h.cals[0].id ? ' selected' : ''}>${esc(c.nombre)} (${tipo(c)[0].toLowerCase()})</option>`).join('')}</select></label><p class="peq mut">El reparto suma ${h.cals.map(c => `${esc(c.nombre)}`).join(' y ')}. ${h.cals[0].estado === 'aprobado' ? 'Es el oficial.' : op.some(c => c.estado === 'aprobado') ? 'Has elegido uno que no es el oficial: compensará días que quizá no se trabajen así.' : `Todavía no hay uno aprobado de ${a}. Si cambia, habrá que repetir este reparto.`}${h.falta.length ? ` Antes falta ${h.falta.join(' y ')}, así que no se mira más atrás.` : ''}</p></div>`;
}
function panelRefuerzos() {
  const t = totalRef(), s = G.ref.reduce((a, b) => a + b), D = diasDe(G.anyo); if (t <= 0) return '';
  return `<div class="cab"><h3>Refuerzos de cada mes</h3></div><label class="campo" style="max-width:420px">Cómo repartirlos<select id="g-modo">${[['temporada', 'Temporada forestal completa y algo más en invierno'], ['aprobado', 'Como el último aprobado'], ['igual', 'Igual todo el año'], ...(G.partir ? [['base', 'Como el calendario del que partes']] : []), ...(G.modo === 'mano' ? [['mano', 'A mano']] : [])].map(([k, n]) => `<option value="${k}"${G.modo === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
  <div class="refmes">${G.ref.map((v, m) => `<label><i style="height:${Math.round(64 * v / D[m])}px"></i><input inputmode="numeric" value="${v}" data-ref="${m}" aria-label="Refuerzos en ${MES[m].toLowerCase()}"><span>${MES[m].slice(0, 3)}</span></label>`).join('')}</div>
  <p class="peq ${s === t ? 'mut' : 'alerta'}">Suman ${s} de ${t}. ${s === t ? 'Puedes cambiar cualquier mes.' : `<button class="ir" id="g-cuadra">Cuadrar</button>`}</p>`;
}
function vistaGenerar() {
  if (!G) { const u = Math.max(...todos().filter(c => c.estado === 'aprobado').map(c => c.anyo)); nuevoG(u + 1, todos().find(c => c.anyo === u + 1)); }
  const nd = v => FX.idx(v.fin) - FX.idx(v.ini) + 1, tot = T.map(t => [t, G.vac.filter(v => v.turno === t && v.ini && v.fin).reduce((s, v) => s + Math.max(0, nd(v)), 0), G.vac.filter(v => v.turno === t).length]), obj = M.guardiasObjetivo({ ...M.REGLAS, jornada: G.jornada, formacion: G.formacion, agp: G.agp });
  const nivel = (id, n, v) => `<label class="campo">${n}<select id="${id}">${Object.entries(NIV).map(([k, x]) => `<option value="${k}"${+k === v ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
  const fl = (L, k) => L.map((x, i) => `<div class="f n"><input type="date" value="${esc(x.f)}" data-l="${k}" data-k="f" data-n="${i}" aria-label="Fecha"><input value="${esc(x.n)}" data-l="${k}" data-k="n" data-n="${i}" aria-label="Nombre"><button class="b" style="padding:0" data-q="${k}" data-n="${i}" aria-label="Quitar">×</button></div>`).join('');
  $('v-generar').innerHTML = `<h2>Crear el calendario de un año</h2><p class="lead mut">El programa reparte los turnos y los refuerzos, comprueba las reglas y ordena los resultados del mejor al peor.</p>
  <div class="form"><label class="campo">Año<input type="number" id="g-anyo" min="2020" max="2100" value="${G.anyo}"></label><label class="campo">Nombre<input id="g-nombre" maxlength="60" value="${esc(G.nombre)}"></label>
  <label class="campo">Punto de partida<select id="g-partir"><option value="">Desde cero</option>${todos().filter(c => c.anyo === G.anyo).map(c => `<option value="${esc(c.id)}"${G.partir === c.id ? ' selected' : ''}>Cambiar lo mínimo de ${esc(c.nombre)}</option>`).join('')}</select></label>
  <label class="campo">Búsqueda<select id="g-intentos">${[['rapido', 'Rápida (1 o 2 minutos)'], ['normal', 'Normal (unos minutos)'], ['fondo', 'A fondo (hasta media hora)']].map(([k, n]) => `<option value="${k}"${G.intentos === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
  ${panelHistoria()}
  <div class="barra"><button class="b pri" id="g-ir">Generar ${G.anyo}</button><button class="b" id="g-parar" hidden>Parar</button><span class="mut" id="g-estado">${obj} guardias por persona.</span></div>
  <div class="prog" id="g-prog" hidden><i></i></div><div id="g-error"></div><div id="g-res"></div>
  <div class="dosc"><div>${panelRefuerzos()}<div class="cab"><h3>Preferencias</h3></div><div class="form" style="margin-top:4px">${nivel('g-ritmo', 'Regularidad del turno', G.ritmo)}${nivel('g-descanso', 'Descanso de 48 h junto a refuerzos', G.descanso)}</div>
  <label class="marca"><input type="checkbox" id="g-acumular"${G.acumular ? ' checked' : ''}> Compensar lo trabajado en años anteriores</label>
  <details class="mas"><summary>Jornada</summary><div class="form"><label class="campo">Horas al año<input type="number" step="0.5" id="g-jornada" value="${G.jornada}"></label><label class="campo">Guardias de formación<input type="number" id="g-formacion" min="0" max="6" value="${G.formacion}"></label><label class="campo">Guardias por asuntos propios<input type="number" id="g-agp" min="0" max="6" value="${G.agp}"></label></div><p class="peq mut">Con 35 h semanales serían unas 1.523,7 h: salen 59 guardias, menos que las 60 o 61 del ritmo de seis turnos. El generador avisa si no cabe.${FX.diasAnyo(G.anyo) === 366 ? ' Año bisiesto: el acuerdo añade una guardia; para contarla, suma 24 h a las horas.' : ''}</p></details>
  <details class="mas"><summary>Días negros (${G.neg.length})</summary><div class="lista">${fl(G.neg, 'neg')}</div><button class="b" data-add="neg">Añadir</button></details>
  <details class="mas"><summary>Festivos (${G.fest.length})</summary><div class="lista">${fl(G.fest, 'fest')}</div><button class="b" data-add="fest">Añadir</button></details></div>
  <div><div class="cab"><h3>Vacaciones</h3></div><p class="peq mut">${tot.map(([t, d, n]) => `${t}: ${d} días en ${n}`).join(', ')}.</p>${new Set(tot.map(x => x[1])).size > 1 ? '<p class="peq alerta">No todos los turnos tienen los mismos días. Ajusta las fechas si quieres que salga sin avisos.</p>' : ''}<div class="barra"><button class="b" id="g-rotar">Pasar cada turno al puesto siguiente</button><button class="b" id="g-mas">Añadir periodo</button></div>
  <div class="lista">${G.vac.map((v, i) => filaVac(v, i, 'data-l="vac"', 'data-q="vac"', v.ini && v.fin ? nd(v) + ' días' : '')).join('')}</div></div></div>`;
  resultados();
}
const filaVac = (v, i, a, q, n) => `<div class="f"><select ${a} data-k="turno" data-n="${i}" aria-label="Turno">${T.map(t => `<option${t === v.turno ? ' selected' : ''}>${t}</option>`).join('')}</select><input type="date" value="${esc(v.ini)}" ${a} data-k="ini" data-n="${i}" aria-label="Desde"><input type="date" value="${esc(v.fin)}" ${a} data-k="fin" data-n="${i}" aria-label="Hasta"><span class="peq mut">${n}</span><button class="b" style="padding:0" ${q} data-n="${i}" aria-label="Quitar">×</button></div>`;
const abiertos = () => [...document.querySelectorAll('#v-generar details')].map(d => d.open), repinta = () => { const o = abiertos(), habia = obreros.length; if (habia) parar(''); vistaGenerar(); if (habia) $('g-estado').textContent = 'Búsqueda parada: has cambiado los datos.'; document.querySelectorAll('#v-generar details').forEach((d, i) => d.open = o[i]); };
$('v-generar').onchange = e => { const x = e.target, d = x.dataset, id = x.id; if (d.l) { (d.l === 'vac' ? G.vac : G[d.l])[d.n][d.k] = x.value; if (d.l === 'vac') repinta(); return; }
  if (id === 'g-anyo') { const y = +x.value; if (y >= 2020 && y <= 2100) { const n = todos().find(c => c.anyo === y); nuevoG(y, n); repinta(); } return; } if (id === 'g-hist') { ponCuenta(G.anyo - 1, x.value); return repinta(); } if (id === 'g-sin') { G.sin = x.checked; return repinta(); } if (id === 'g-partir') { G.partir = x.value; if (G.modo !== 'mano') G.modo = x.value ? 'base' : 'temporada'; G.ref = refPor(G.modo); return repinta(); } if (id === 'g-modo') { G.modo = x.value; if (G.modo !== 'mano') G.ref = refPor(G.modo); return repinta(); } if (d.ref) { G.ref[+d.ref] = Math.max(0, Math.min(31, Math.round(+x.value || 0))); G.modo = 'mano'; return repinta(); }
  const k = id.slice(2); if (k === 'acumular') G.acumular = x.checked; else if (['jornada', 'formacion', 'agp', 'ritmo', 'descanso'].includes(k)) { G[k] = +x.value; if (k !== 'ritmo' && k !== 'descanso') { G.ref = refPor(G.modo === 'mano' ? 'temporada' : G.modo); repinta(); } } else if (k in G) G[k] = x.value; };
$('v-generar').onclick = e => { const x = e.target, d = x.dataset; if (d.q) { (d.q === 'vac' ? G.vac : G[d.q]).splice(+d.n, 1); return repinta(); } if (d.add) { G[d.add].push({ f: G.anyo + '-01-02', n: '' }); return repinta(); }
  if (x.id === 'g-mas') { G.vac.push({ turno: 'A', ini: G.anyo + '-01-10', fin: G.anyo + '-01-17' }); return repinta(); } if (x.id === 'g-rotar') { const f = { anyo: G.anyo, vacaciones: G.vac }; G.vac = M.vacacionesRotadas(f, G.anyo); return repinta(); }
  if (x.id === 'g-cuadra') { G.ref = cuadra(G.ref, totalRef(), G.anyo); return repinta(); } if (d.ini) return ir('inicio'); if (d.crear) { nuevoG(+d.crear); return repinta(); } if (x.id === 'g-ir') return lanzar(); if (x.id === 'g-parar') return parar('Búsqueda parada.');
  if (d.cand) { const c = E.cand[+d.cand]; if (!mios.includes(c)) { mios.push(c); guarda(); } abreCal(c.id, d.a); } };
function parar(t) { obreros.forEach(w => w.terminate()); obreros = []; if ($('g-ir')) { $('g-ir').disabled = false; $('g-parar').hidden = true; $('g-prog').hidden = true; if (t) $('g-estado').textContent = t; } }
function lanzar() {
  const err = t => { $('g-error').innerHTML = `<p class="nota error">${esc(t)}</p>`; }; $('g-error').innerHTML = '';
  for (const v of G.vac) if (!v.ini || !v.fin || v.ini > v.fin || +v.ini.slice(0, 4) !== G.anyo || +v.fin.slice(0, 4) !== G.anyo) return err(`Revisa las vacaciones del turno ${v.turno}: las fechas deben ser de ${G.anyo} y estar en orden.`);
  for (const x of G.neg.concat(G.fest)) if (!/^\d{4}-\d\d-\d\d$/.test(x.f) || +x.f.slice(0, 4) !== G.anyo) return err(`Hay un festivo o día negro con una fecha que no es de ${G.anyo}.`);
  if (!T.every(t => G.vac.some(v => v.turno === t))) return err('Todos los turnos necesitan al menos un periodo de vacaciones.');
  const h = historia(G.anyo); if (h.falta.includes(G.anyo - 1) && !G.sin) return err(`Falta el calendario de ${G.anyo - 1}. Cárgalo o créalo antes, o marca que quieres seguir sin él.`); const tr = totalRef(), sr = G.ref.reduce((a, b) => a + b); if (tr > 0 && sr !== tr) return err(`Los refuerzos por mes suman ${sr} y tienen que sumar ${tr}. Pulsa «Cuadrar» para ajustarlos.`);
  G.nombre = $('g-nombre').value.trim() || 'Generado ' + G.anyo; const prev = previos(G.anyo), base = G.partir ? busca(G.partir) : null, [n, op] = { rapido: [2, { intentos: 4, pasos: 400000, pasos2: 1500000 }], normal: [4, { intentos: 8, pasos: 900000, pasos2: 4000000 }], fondo: [10, { intentos: 14, pasos: 1500000, pasos2: 8000000 }] }[G.intentos];
  const reglas = G.jornada !== M.REGLAS.jornada || G.formacion !== 2 || G.agp !== 2 ? { jornada: G.jornada, formacion: G.formacion, agp: G.agp } : undefined, W = M.PESOS, pesos = base ? { cambio: 14, rojosAcumulados: 1, findes: .5, festivos: .5, repetirFestivo: 3, descansoCorto: .3, refRojos: 1, refCuatr: 1, hueco: 300, huecos: 0, ritmo: 1.6, findesSeguidos: 10, diasSemana: .1 } : { ritmo: Math.max(.4, G.ritmo), descansoCorto: W.descansoCorto * Math.max(.2, G.descanso) };
  const ns = [...G.neg].sort((a, b) => a.f < b.f ? -1 : 1), cfg = { anyo: G.anyo, nombre: G.nombre, vacaciones: G.vac.map(v => ({ ...v })).sort((a, b) => a.ini < b.ini ? -1 : 1), festivos: G.fest, negros: ns, senalados: G.sen, acumular: G.acumular, reglas, refMes: tr > 0 && G.modo !== 'base' ? G.ref.slice() : undefined };
  E.cand = []; resultados(); $('g-ir').disabled = true; $('g-parar').hidden = false; $('g-prog').hidden = false; const hechos = Array(n).fill(0), s0 = Math.floor(Math.random() * 1e6); let sig = 0, fin = 0;
  const url = URL.createObjectURL(new Blob([$('motor').textContent + `;onmessage=e=>{const{k,cfg,prev,op}=e.data;try{op.avance=(p,t)=>postMessage({k,p,t});postMessage({k,cal:Motor.generar(cfg,prev,op)})}catch(x){postMessage({k,err:x.message})}}`], { type: 'text/javascript' }));
  const sube = () => { const p = hechos.reduce((a, b) => a + b) / n; $('g-prog').firstElementChild.style.width = 100 * p + '%'; $('g-estado').textContent = `Buscando… ${Math.round(100 * p)} %. ${pl(E.cand.length, 'calendario listo', 'calendarios listos')} de ${n}`; };
  const da = w => { if (sig >= n) return; const k = sig++; w.postMessage({ k, cfg, prev, op: { ...op, semilla: s0 + k, base, pesos } }); };
  for (let q = 0; q < Math.min(n, Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1))); q++) {
    let w; try { w = new Worker(url); } catch (x) { return parar('Este navegador no permite generar aquí.'); }
    w.onerror = () => { parar(''); err('El generador se ha parado por un error del navegador.'); };
    w.onmessage = e => { const d = e.data; if (d.err) { parar(''); return err(d.err); } if (d.cal) { const c = d.cal; c.id = `gen-${Date.now()}-${d.k}`; c.origen = 'generado'; c.estado = 'propuesta'; c.fuente = `Generado con esta aplicación${prev.length ? ' contando ' + prev.map(x => '«' + x.nombre + '»').join(' y ') : ' sin contar ningún año anterior'}. No es oficial.`; c.nombre = n > 1 ? `${cfg.nombre} (${d.k + 1})` : cfg.nombre; if (reglas) c.reglas = reglas; E.cand.push(c); hechos[d.k] = 1; fin++; E.cand.sort((a, b) => { const p = audita(a).resumen, r = audita(b).resumen; return p.fallan - r.fallan || p.avisan - r.avisan || (a.coste.titulares + a.coste.refuerzos) - (b.coste.titulares + b.coste.refuerzos); }); resultados(); sube(); if (fin === n) parar(audita(E.cand[0]).resumen.fallan ? 'Ninguno cumple todas las normas. Prueba con una búsqueda más larga o revisa las vacaciones.' : `${pl(n, 'calendario generado', 'calendarios generados')}. El primero es el mejor.`); else da(w); } else { hechos[d.k] = Math.min(.99, d.p); sube(); } };
    obreros.push(w); da(w);
  }
  sube();
}
function resultados() { const e = $('g-res'); if (!e) return; e.innerHTML = E.cand.map((c, i) => { const a = audita(c), r = a.resumen, n = T.map(t => a.acumulado[t].rojos); return `<div class="cand"><div><b>${esc(c.nombre)}</b> ${pill(a)}<div class="peq mut">Días rojos acumulados por turno: de ${Math.min(...n)} a ${Math.max(...n)}. Refuerzos con 48 h de descanso: ${r.refuerzos - r.r24} de ${r.refuerzos}.</div></div><div class="barra" style="margin:0"><button class="b" data-cand="${i}" data-a="calendario">Abrir</button><button class="b" data-cand="${i}" data-a="revision">Revisión</button></div></div>`; }).join(''); }

/* ---------- navegación ---------- */
const PINTA = { inicio: vistaInicio, calendario: vistaCalendario, revision: vistaRevision, contadores: vistaContadores, comparar: vistaComparar, generar: vistaGenerar };
function pinta() { ponLS('cpbv-ultimo', E.id); cabecera(); VISTAS.forEach(([k]) => $('v-' + k).hidden = k !== E.vista); if (E.vista !== 'generar' || !obreros.length) PINTA[E.vista](); if (E.vista !== 'calendario') vistaCalendario(); sugerencias(); }
function ruta() { const h = location.hash.slice(1); E.vista = PINTA[h] ? h : 'inicio'; cierraGlobo(); if (E.vista !== 'calendario') cerrar(); pinta(); }
addEventListener('hashchange', ruta); addEventListener('keydown', e => { if (e.key === 'Escape') { cierraGlobo(); cerrar(); cierraAsistente(); } });
/* ayuda al pasar por encima */
const tip = $('tip'); function muestra(e) { const x = e.target.closest && e.target.closest('[data-tip]'); if (!x) { if (!tAviso) tip.style.display = 'none'; return; } clearTimeout(tAviso); tAviso = 0; const r = x.getBoundingClientRect(); tip.textContent = x.dataset.tip; tip.style.cssText = 'display:block'; const w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (r.top > 80 ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + 'px'; }
document.addEventListener('mouseover', muestra); document.addEventListener('focusin', muestra);
