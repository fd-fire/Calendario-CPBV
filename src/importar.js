/* ---------- calendarios: elegir, subir y decidir cuál cuenta ---------- */
let L = null; // lectura en curso: {r, nombre, estado, hechas:Set, origen}
const PDF_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const viejo = c => /^cpbv-2027-propuesta/.test(c.id) && c.id !== E.id;
function vistaInicio() {
  const fila = c => { const [t, d] = tipo(c), b = `<button class="cal${c.id === E.id ? ' este' : ''}" data-abre="${esc(c.id)}"><span class="cal-t">${esc(t)}</span><span class="cal-n"><b>${esc(c.nombre)}</b><small>${esc(d)}</small></span>${pill(audita(c))}${tira(c)}</button>`;
    return mios.includes(c) ? `<div class="fila-cal">${b}<button class="quitar" data-quitar="${esc(c.id)}" aria-label="Eliminar ${esc(c.nombre)}">Eliminar</button></div>` : b; };
  const cs = todos(), ys = [...new Set(cs.map(c => c.anyo))], mn = Math.min(...ys), mx = Math.max(...ys), out = [];
  for (let y = mx + 1; y >= mn; y--) {
    const L1 = cs.filter(c => c.anyo === y).sort((a, b) => (b.estado === 'aprobado') - (a.estado === 'aprobado')); if (!L1.length) { out.push(`<div class="anyo vacio"><h3>${y}</h3><p>${y > mx ? 'Todavía no hay calendario.' : `Falta este año. Sin él no se puede repartir bien ${y + 1}.`}</p><button class="b" data-crear="${y}">Crear ${y}</button></div>`); continue; }
    const el = previos(y + 1)[0];
    out.push(`<div class="anyo"><div class="anyo-cab"><h3>${y}</h3>${L1.length > 1 ? `<label class="peq mut">Para repartir ${y + 1} cuenta <select data-cuenta="${y}">${L1.map(c => `<option value="${esc(c.id)}"${c === el ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>` : ''}</div>
    ${L1.filter(c => !viejo(c)).map(fila).join('')}${L1.some(viejo) ? `<details class="mas"><summary>Propuestas anteriores al decreto (${L1.filter(viejo).length})</summary>${L1.filter(viejo).map(fila).join('')}</details>` : ''}</div>`);
  }
  const pest = `<div class="pestanas" role="tablist"><button role="tab" data-tab="elegir" aria-selected="${E.tabIni !== 'bajar'}">Elegir o subir</button><button role="tab" data-tab="bajar" aria-selected="${E.tabIni === 'bajar'}">Descargar</button></div>`;
  if (E.tabIni === 'bajar') { const sel = E.selBajar || (E.selBajar = new Set()), n = cs.filter(c => sel.has(c.id)).length;
    $('v-inicio').innerHTML = `<h2>Calendarios</h2>${pest}<p class="lead mut">Marca los que quieras y elige el formato. Si son varios, se descargan juntos en un .zip.</p>
    <div class="barra"><button class="b" id="d-todos">${cs.filter(c => !viejo(c)).every(c => sel.has(c.id)) ? 'Desmarcar todos' : 'Marcar todos'}</button><label for="d-que">Formato</label><select id="d-que"><option value="excel"${E.queBajar === 'excel' ? ' selected' : ''}>Excel</option><option value="json"${E.queBajar === 'json' ? ' selected' : ''}>Copia para esta aplicación</option><option value="ambos"${E.queBajar === 'ambos' ? ' selected' : ''}>Las dos cosas</option></select><button class="b pri" id="d-bajar"${n ? '' : ' disabled'}>Descargar ${n ? pl(n, 'calendario', 'calendarios') : ''}</button></div>
    <p class="peq mut">El Excel lleva el cuadrante, los contadores y la revisión. La copia sirve para volver a subirlo aquí, en otro ordenador o móvil. Para un PDF, abre el calendario y usa «Descargar» › «Imprimir o guardar en PDF».</p>
    <div class="descargas">${[...new Set(cs.map(c => c.anyo))].sort((p, q) => q - p).map(y => `<div class="anyo-d"><h3>${y}</h3>${cs.filter(c => c.anyo === y && !viejo(c)).map(c => `<label class="marca"><input type="checkbox" data-bajar="${esc(c.id)}"${sel.has(c.id) ? ' checked' : ''}><span><b>${esc(c.nombre)}</b> <small>${esc(tipo(c)[0])}</small></span></label>`).join('')}</div>`).join('')}</div>`; return; }
  $('v-inicio').innerHTML = `<h2>¿Qué calendario quieres mirar?</h2>${pest}<p class="lead mut">Elige uno de la lista o sube el tuyo. Al abrirlo verás su cuadrante, con la revisión al lado.</p>
  <div class="ini"><div class="sube"><label class="zona" id="zona"><input type="file" id="fich" accept=".pdf,.xlsx,.json,image/*" multiple><b>Subir un calendario</b><span>PDF del decreto, captura o imagen del cuadrante, Excel, o una copia de esta aplicación. Suéltalo aquí o toca para elegirlo. También puedes pegar una captura con Ctrl+V.</span></label><p class="peq mut">Se lee en tu navegador. El fichero no se envía a ningún sitio.</p><div id="lectura"></div></div><div class="anyos">${out.join('')}</div></div>`;
  pintaLectura();
}
$('v-inicio').onclick = e => { const x = e.target.closest('button'); if (!x) return; const d = x.dataset;
  if (d.quitar) { // en dos toques, para no borrar sin querer
    const nom = x.getAttribute('aria-label').replace(/^(¿Seguro\? )?Eliminar /, '');
    if (!d.ok) { x.dataset.ok = Date.now(); x.textContent = '¿Seguro?'; x.setAttribute('aria-label', `¿Seguro? Eliminar ${nom}`); x.classList.add('seguro');
      setTimeout(() => { if (x.isConnected) { delete x.dataset.ok; x.textContent = 'Eliminar'; x.setAttribute('aria-label', `Eliminar ${nom}`); x.classList.remove('seguro'); } }, 3000); return; }
    if (Date.now() - +d.ok < 600) return; // un doble clic no borra: hay que leer «¿Seguro?»
    const sig = x.closest('.fila-cal')?.nextElementSibling?.querySelector('[data-abre]')?.dataset.abre, c = quitaCal(d.quitar);
    if (c) aviso(`Eliminado «${c.nombre}». Solo estaba en este navegador.`); vistaInicio();
    const f = (sig && document.querySelector(`[data-abre="${CSS.escape(sig)}"]`)) || document.querySelector('#v-inicio h2'); if (f) { if (!f.matches('button')) f.tabIndex = -1; f.focus(); } return; }
  if (d.tab) { E.tabIni = d.tab; return vistaInicio(); } if (x.id === 'd-todos') { const cs = todos().filter(c => !viejo(c)), S = E.selBajar; if (cs.every(c => S.has(c.id))) S.clear(); else cs.forEach(c => S.add(c.id)); return vistaInicio(); } if (x.id === 'd-bajar') return bajaVarios(todos().filter(c => E.selBajar.has(c.id)), E.queBajar || 'excel'); if (d.abre) return abreCal(d.abre, 'calendario'); if (d.crear) { nuevoG(+d.crear); return ir('generar'); } if (x.id === 'l-ok') return guardaLectura(); if (x.id === 'l-no') { L = null; return pintaLectura(); }
  if (d.bien) { L.hechas.add(d.bien); return pintaLectura(); } if (x.id === 'l-todas') { L.r.dudas.filter(q => q.p > 0).forEach(q => L.hechas.add(q.que + q.i)); return pintaLectura(); } if (d.qvac) { L.r.vacaciones.splice(+d.n, 1); return pintaLectura(); } if (x.id === 'l-mas') { L.r.vacaciones.push({ turno: 'A', ini: L.r.anyo + '-01-10', fin: L.r.anyo + '-01-17' }); return pintaLectura(); } };
$('v-inicio').onchange = e => { const x = e.target, d = x.dataset; if (d.bajar) { E.selBajar[x.checked ? 'add' : 'delete'](d.bajar); return vistaInicio(); } if (x.id === 'd-que') { E.queBajar = x.value; return; } if (x.id === 'fich') { const f = [...x.files]; x.value = ''; return subir(f); } if (d.cuenta) { ponCuenta(+d.cuenta, x.value); return vistaInicio(); }
  if (d.duda) { const i = +d.duda.slice(1); if (d.duda[0] === 't') L.r.titular = L.r.titular.slice(0, i) + x.value + L.r.titular.slice(i + 1); else L.r.refuerzo[i] = x.value || null; const q = L.r.dudas.find(q => q.que + q.i === d.duda); q.leido = x.value; L.hechas.add(d.duda); return pintaLectura(); }
  if (d.fallas) { L.fallas = T.filter(t => t === d.fallas ? x.checked : L.fallas?.includes(t)); return; }
  if (d.lvac) { L.r.vacaciones[+d.n][d.k] = x.value; return pintaLectura(); } if (x.id === 'l-nombre') L.nombre = x.value; if (x.id === 'l-tipo') L.estado = x.value; };
for (const t of ['dragover', 'dragleave', 'drop']) addEventListener(t, e => { if (![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); $('zona')?.classList.toggle('sobre', t === 'dragover'); if (t === 'drop') { if (E.vista !== 'inicio') ir('inicio'); subir([...e.dataTransfer.files]); } });
addEventListener('paste', e => { if (E.vista !== 'inicio' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const f = [...e.clipboardData.files], t = e.clipboardData.getData('text/plain'); if (f.length) { e.preventDefault(); subir(f); } else if (t.includes('\t')) { e.preventDefault(); const r = LeerExcel.leer([LeerExcel.deTexto(t)], cerca()); termina(r, 'Celdas pegadas', 'Celdas pegadas desde una hoja de cálculo.'); } });

const cerca = () => Math.max(...todos().map(c => c.anyo)), di = (t, k) => { const e = $('lectura'); if (e) e.innerHTML = `<p class="nota${k ? ' ' + k : ''}" role="status">${esc(t)}</p>`; }, respira = () => new Promise(r => setTimeout(r, 20));
const guion = u => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = mal; document.head.append(s); });
async function lectorPdf() { if (!window.pdfjsLib) { let base = 'vendor/'; try { await guion(base + 'pdf.min.js'); if (!window.pdfjsLib) throw 0; } catch (e) { base = PDF_CDN; await guion(base + 'pdf.min.js'); } window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js'; } return window.pdfjsLib; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }, pixeles = c => { const x = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, d: x.data, lienzo: c }; };
async function deImagen(f) { const b = await createImageBitmap(f), e = Math.min(1, 2600 / Math.max(b.width, b.height)), c = lienzo(b.width * e, b.height * e), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); return pixeles(c); }
let modelo = null, turnoLectura = 0;
async function subir(fs) {
  const yo = ++turnoLectura; L = null; if (!fs.length) return; if (E.vista !== 'inicio') ir('inicio'); const nom = fs[0].name || 'Captura pegada', para = () => yo !== turnoLectura;
  if (fs.length > 1 && !fs.every(f => /^image\//.test(f.type))) return di('Sube los ficheros de uno en uno. Solo se pueden subir juntas las imágenes de un mismo cuadrante.', 'error');
  try {
    if (/\.json$/i.test(nom)) { let c = null; try { c = limpia(JSON.parse(await fs[0].text())); } catch (e) { /* se avisa abajo */ } if (!c) return di('Ese fichero no es un calendario guardado con esta aplicación.', 'error'); c.id = 'mio-' + Date.now(); mios.push(c); guarda(); cache.clear(); return abreCal(c.id, 'revision'); }
    if (/\.xls$/i.test(nom)) return di('Es un Excel antiguo (.xls). Ábrelo y guárdalo como .xlsx, o sube una captura.', 'error');
    if (/\.xlsx$/i.test(nom)) { di('Leyendo el Excel…'); await respira(); return termina(LeerExcel.leer(await LeerExcel.hojas(await fs[0].arrayBuffer()), cerca()), nom, `Leído de «${nom}».`); }
    modelo = modelo || Leer.abreModelo(MODELO_LECTURA); const P = [];
    if (/\.pdf$/i.test(nom) || fs[0].type === 'application/pdf') {
      di('Preparando el lector de PDF…'); let lib; try { lib = await lectorPdf(); } catch (e) { return di('No se ha podido cargar el lector de PDF. Haz una captura del cuadrante y pégala aquí con Ctrl+V.', 'error'); }
      const doc = await lib.getDocument({ data: await fs[0].arrayBuffer(), isEvalSupported: false }).promise; let r = { error: 'No encuentro ningún cuadrante en el PDF.' };
      for (let k = 1; k <= Math.min(doc.numPages, 80); k++) { if (para()) return; di(`Buscando el cuadrante: página ${k} de ${doc.numPages}…`); const p = await doc.getPage(k), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 2700 / Math.max(v0.width, v0.height) }), c = lienzo(v.width, v.height); await p.render({ canvasContext: c.getContext('2d', { willReadFrequently: true }), viewport: v }).promise; const e = Leer.endereza(pixeles(c)); if (!e) continue; P.push({ im: e.im, g: e.g, nombre: 'página ' + k }); r = Leer.leer(P, modelo, cerca()); if (!r.error) break; }
      doc.destroy(); return termina(r, nom, r.paginas ? `Leído de «${nom}», ${r.paginas.join(' y ')}.` : '');
    }
    di('Leyendo la imagen…'); await respira(); for (const f of fs) P.push({ im: await deImagen(f), nombre: f.name || 'captura' }); if (para()) return; { const r = Leer.leer(P, modelo, cerca()); termina(r, nom, r.paginas ? `Leído de ${r.paginas.map(x => `«${x}»`).join(' y ')}.` : ''); }
  } catch (e) { di('No se ha podido leer ese fichero. ' + (/Excel/.test(e.message) ? e.message : 'Prueba con una captura del cuadrante o con el Excel.'), 'error'); }
}
function termina(r, nom, origen) { if (E.vista !== 'inicio') return; if (r.error) return di(r.error, 'error'); L = { r, nombre: 'Subido ' + r.anyo, estado: /decreto|dcalendario|aprobad/i.test(nom) ? 'aprobado' : 'propuesta', hechas: new Set(), origen }; pintaLectura(); $('lectura').scrollIntoView({ block: 'nearest' }); }
const recorte = q => { if (!q.im) return null; if (!q.im.lienzo) { q.im.lienzo = lienzo(q.im.w, q.im.h); q.im.lienzo.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(q.im.d.buffer, q.im.d.byteOffset, q.im.d.length), q.im.w, q.im.h), 0, 0); } const [x0, y0, x1, y1] = q.caja, mx = (x1 - x0) * .35, my = (y1 - y0) * .25, w = x1 - x0 + 2 * mx, h = y1 - y0 + 2 * my, c = lienzo(108, 108 * h / w), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(q.im.lienzo, x0 - mx, y0 - my, w, h, 0, 0, c.width, c.height); return c; };
const subs = T.flatMap(t => M.subindices(t));
function pintaLectura() {
  const e = $('lectura'); if (!e || !L) { if (e) e.innerHTML = ''; return; } const r = L.r, D = r.dudas.filter(q => !L.hechas.has(q.que + q.i)), n = r.titular.length, av = Leer.recuentos(r.titular, r.refuerzo).concat(r.avisos), y = e.querySelector('.dudas')?.scrollTop || 0;
  e.innerHTML = `<div class="leido"><h3>Calendario de ${r.anyo} leído</h3><p class="peq mut">${esc(L.origen)}</p>
  <ul class="hechos"><li>${n} días y ${r.refuerzo.filter(Boolean).length} refuerzos</li><li>Guardias por turno: ${T.map(t => t + ' ' + (r.titular.split(t).length - 1)).join(', ')}</li><li>${pl(r.vacaciones.length, 'periodo', 'periodos')} de vacaciones</li></ul>
  ${av.map(a => `<p class="nota">${esc(a)}</p>`).join('')}
  ${D.length ? `<h4>${pl(D.length, 'casilla dudosa', 'casillas dudosas')}</h4><p class="peq mut">Compara el recorte con lo que he leído y corrígelo si hace falta.</p><div class="dudas">${D.map(q => `<div class="duda"><span class="rec" data-r="${q.que + q.i}">${q.texto ? esc(q.texto) : ''}</span><label><small>${larga(FX.fecha(r.anyo, q.i)).replace(/ de /g, ' ')}</small><select data-duda="${q.que + q.i}" aria-label="${q.que === 't' ? 'Turno' : 'Refuerzo'} del ${larga(FX.fecha(r.anyo, q.i))}">${(q.que === 't' ? T : ['', ...subs]).map(s => `<option value="${s}"${s === (q.leido || '') ? ' selected' : ''}>${s || 'Sin refuerzo'}</option>`).join('')}</select></label><button class="b" data-bien="${q.que + q.i}">Está bien</button></div>`).join('')}</div>${D.some(q => q.p > 0) ? `<button class="b" id="l-todas">Dar por buenas las que quedan</button>` : ''}` : r.dudas.length ? '<p class="bien">Todas las casillas dudosas están revisadas.</p>' : '<p class="bien">Todas las casillas se han leído con seguridad.</p>'}
  <details class="mas"${r.vacaciones.length ? '' : ' open'}><summary>Vacaciones leídas</summary><div class="lista">${r.vacaciones.map((v, i) => filaVac(v, i, 'data-lvac="1"', 'data-qvac="1"', v.ini && v.fin ? FX.idx(v.fin) - FX.idx(v.ini) + 1 + ' días' : '')).join('')}</div><button class="b" id="l-mas">Añadir periodo</button></details>
  <fieldset class="fallas"><legend>Turnos que refuerzan la noche de Fallas (19 de marzo)</legend>${T.map(t => `<label><input type="checkbox" data-fallas="${t}"${L.fallas?.includes(t) ? ' checked' : ''}> ${t}</label>`).join('')}<p class="peq mut">No vienen en el cuadrante, sino en el texto del decreto. Si no lo sabes, déjalo en blanco y saldrá como «sin comprobar».</p></fieldset>
  <div class="form"><label class="campo">Nombre<input id="l-nombre" maxlength="60" value="${esc(L.nombre)}"></label><label class="campo">Qué es<select id="l-tipo"><option value="aprobado"${L.estado === 'aprobado' ? ' selected' : ''}>El firmado (aprobado) de ${r.anyo}</option><option value="propuesta"${L.estado === 'aprobado' ? '' : ' selected'}>Una propuesta</option></select></label></div>
  <div class="barra"><button class="b pri" id="l-ok">Guardar y revisar</button><button class="b" id="l-no">Descartar</button></div></div>`;
  for (const q of D) { const c = recorte(q), s = e.querySelector(`[data-r="${q.que + q.i}"]`); if (c && s) s.append(c); } const dd = e.querySelector('.dudas'); if (dd) dd.scrollTop = y;
}
function guardaLectura() {
  const pte = L.r.dudas.filter(q => !L.hechas.has(q.que + q.i)).length; if (pte) { aviso(`Antes de guardar, confirma ${pl(pte, 'la casilla dudosa', 'las casillas dudosas')}.`.replace(/confirma \d+ /, 'confirma ')); return document.querySelector('.dudas')?.scrollIntoView({ block: 'center' }); }
  const r = L.r, y = r.anyo, negros = M.negrosPorDefecto(y), esN = f => negros.some(x => x.f === f), fest = M.festivosPorDefecto(y); for (const f of r.rojos) if (!fest.some(x => x.f === f) && !esN(f)) fest.push({ f, n: 'Festivo en el cuadrante' });
  const sen = r.negros.filter(f => !esN(f)).map(f => ({ f, n: f.slice(5) === '03-20' ? 'Día siguiente a San José (en negro en el cuadrante)' : 'En negro en el cuadrante' })); if (!r.negros.length) sen.push({ f: y + '-03-20', n: 'Día siguiente a San José (en negro en el cuadrante)' });
  const c = limpia({ id: 'mio-' + Date.now(), nombre: L.nombre.trim() || 'Subido ' + y, anyo: y, estado: L.estado, origen: 'subido', fuente: L.origen, titular: r.titular, refuerzo: r.refuerzo, vacaciones: r.vacaciones, festivos: fest.sort((a, b) => a.f < b.f ? -1 : 1), negros, senalados: sen, fallas: { f: y + '-03-19', turnos: L.fallas?.length ? L.fallas : null, horas: L.fallas?.length ? 9 : null } });
  if (!c) return aviso('Revisa las fechas de las vacaciones: alguna no es válida.'); mios.push(c); guarda(); cache.clear(); L = null; abreCal(c.id, 'revision');
}

/* ---------- cuadro que explica una regla ---------- */
const globo = $('globo'); let fijo = false, tGlobo, dGlobo = null;
function abreGlobo(x, clava) {
  const [cid, rid] = x.dataset.globo.split('|'), c = cid ? busca(cid) : null, r = audita(c || act()).reglas.find(q => q.id === rid); if (!r) return; clearTimeout(tGlobo); fijo = clava; const n = r.casos.length;
  globo.innerHTML = `<b>${esc(r.nombre)}</b><p>${esc(AYUDA[rid] || '')}</p><p class="mut">Fuente: ${esc(r.base)}.</p>${c ? `<div class="casos"><span class="pill ${r.estado}">${icono[r.estado]} ${{ ok: 'Correcto', aviso: 'A revisar', falla: 'Incumple' }[r.estado]}</span> <span>${esc(c.nombre)}: ${esc(r.resumen)}</span>${n ? `<ul>${r.casos.slice(0, 6).map(k => `<li>${esc(k.t)}</li>`).join('')}${n > 6 ? `<li>y ${n - 6} más</li>` : ''}</ul>` : ''}</div>${clava ? `<button class="ir" data-ver="${esc(c.id)}">Abrir su revisión</button>` : ''}` : ''}`;
  dGlobo = x; globo.scrollTop = 0; globo.hidden = false; colocaGlobo();
}
/* Al lado del número, nunca encima: en el hueco más grande y con desplazamiento si no cabe. */
function colocaGlobo() {
  const q = dGlobo.getBoundingClientRect(); if (q.bottom < 0 || q.top > innerHeight) return cierraGlobo(); globo.style.maxHeight = 'none'; const w = globo.offsetWidth, h = globo.offsetHeight, ab = innerHeight - q.bottom - 16, ar = q.top - 16, baja = h <= ab || ab >= ar, alto = Math.min(h, Math.max(120, baja ? ab : ar));
  globo.style.maxHeight = alto + 'px'; globo.style.left = Math.max(8, Math.min(innerWidth - w - 8, q.left + q.width / 2 - w / 2)) + 'px'; globo.style.top = (baja ? q.bottom + 8 : q.top - alto - 8) + 'px';
}
const cierraGlobo = () => { globo.hidden = true; fijo = false; };
document.addEventListener('mouseover', e => { const x = e.target.closest?.('[data-globo]'); if (x) { if (!fijo) abreGlobo(x, false); } else if (!fijo && !globo.hidden && !e.target.closest?.('#globo')) { clearTimeout(tGlobo); tGlobo = setTimeout(() => fijo || cierraGlobo(), 120); } });
document.addEventListener('focusin', e => { const x = e.target.closest?.('[data-globo]'); if (x && !fijo) abreGlobo(x, false); });
document.addEventListener('click', e => { const x = e.target.closest('[data-globo]'), v = e.target.closest('[data-ver]'); if (v) { cierraGlobo(); return abreCal(v.dataset.ver, 'revision'); } if (x) { abreGlobo(x, true); if (e.detail === 0) globo.querySelector('[data-ver]')?.focus(); return; } if (!e.target.closest('#globo')) cierraGlobo(); });
addEventListener('scroll', e => { if (!globo.hidden && e.target !== globo) colocaGlobo(); }, true);
globo.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); const d = dGlobo; cierraGlobo(); d?.focus(); cierraGlobo(); } });
