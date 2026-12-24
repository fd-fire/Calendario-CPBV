/* ---------- análisis de datos: los calendarios que elija la persona, en su orden ---------- */
const NEG = ['01-01', '01-06', '03-19', '12-24', '12-25', '12-31'], NOMNEG = { '01-01': 'Año Nuevo', '01-06': 'Reyes', '03-19': 'Cremà', '12-24': 'Nochebuena', '12-25': 'Navidad', '12-31': 'Nochevieja', '03-20': 'Día siguiente a la cremà' };
const quien = (c, m) => c.titular[FX.idx(c.anyo + '-' + m)];
const porTurno = f => Object.fromEntries(T.map(t => [t, f(t)]));
const rango = o => Math.max(...Object.values(o)) - Math.min(...Object.values(o));
const tv = t => `var(--t${t})`;

/* Quesito: reparto entre turnos de un total. Lleva letra y número en cada porción, y la tabla al lado. */
function quesito(datos, titulo, unidad) {
  const tot = T.reduce((s, t) => s + datos[t], 0); if (!tot) return `<p class="mut">Sin datos.</p>`;
  const R = 70, r = 42, cx = 110, cy = 100; let a0 = -Math.PI / 2; const pz = [], et = [];
  for (const t of T) { const v = datos[t]; if (!v) continue; const a1 = a0 + 2 * Math.PI * v / tot, g = a1 - a0 > Math.PI ? 1 : 0, p = (a, q) => [cx + q * Math.cos(a), cy + q * Math.sin(a)].map(x => x.toFixed(1)).join(' ');
    pz.push(v === tot ? `<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${tv(t)}" stroke-width="${R - r}"><title>Turno ${t}: ${v} ${unidad}</title></circle>` : `<path d="M${p(a0, R)} A${R} ${R} 0 ${g} 1 ${p(a1, R)} L${p(a1, r)} A${r} ${r} 0 ${g} 0 ${p(a0, r)}Z" fill="${tv(t)}" stroke="var(--bg)" stroke-width="2"><title>Turno ${t}: ${v} ${unidad}</title></path>`);
    const am = (a0 + a1) / 2, [x, y] = [cx + (R + 14) * Math.cos(am), cy + (R + 14) * Math.sin(am)]; et.push(`<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="${Math.cos(am) > .3 ? 'start' : Math.cos(am) < -.3 ? 'end' : 'middle'}" class="et-q"><tspan font-weight="700">${t}</tspan> ${v}</text>`); a0 = a1; }
  const med = tot / 6, L = T.map(t => [t, datos[t], datos[t] - med]);
  return `<figure class="q"><figcaption>${titulo}</figcaption><svg viewBox="0 0 220 200" role="img" aria-label="${esc(titulo)}: ${T.map(t => t + ' ' + datos[t]).join(', ')}">${pz.join('')}${et.join('')}<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="tot-q">${tot}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="sub-q">${unidad}</text></svg>
  <table class="tb mini"><tbody>${L.map(([t, v, d]) => `<tr><td>${punto(t)}Turno ${t}</td><td>${v}</td><td class="${Math.abs(d) > 1 ? 'mal' : 'mut'}">${d > 0 ? '+' : d < 0 ? '−' : ''}${(Math.round(Math.abs(d) * 10) / 10).toString().replace('.', ',')}</td></tr>`).join('')}</tbody></table><p class="peq mut">La última columna es la diferencia con la media (${(Math.round(med * 10) / 10).toString().replace('.', ',')}).</p></figure>`;
}

/* Evolución sumada año a año: una línea por turno, con su letra al final. */
/* Lo que lleva cada turno sumando los calendarios elegidos: una barra por turno, un tramo por calendario. Lo justo: barras iguales. */
const RAMPA = [0, 1, 2, 3, 4, 5].map(k => `var(--r${k})`); // en app.css, con su versión para el modo oscuro
function sumaBarras(f, sel, titulo, nombres) {
  const W = 520, fila = 24, m = { l: 62, r: 40, t: 8 }, H = m.t + T.length * fila + 4, val = Object.fromEntries(T.map(t => [t, sel.map(c => f(c, t))])), tot = t => val[t].reduce((a, b) => a + b, 0), mx = Math.max(1, ...T.map(tot)), X = v => v * (W - m.l - m.r) / mx, media = T.reduce((a, t) => a + tot(t), 0) / T.length;
  const barras = T.map((t, k) => { let x = m.l; const y = m.t + k * fila; return `<text x="${m.l - 8}" y="${y + 15}" text-anchor="end" class="eje">Turno ${t}</text>` + val[t].map((v, i) => { const w = X(v), r = `<rect x="${x.toFixed(1)}" y="${y + 3}" width="${Math.max(0, w - 2).toFixed(1)}" height="${fila - 8}" style="fill:${RAMPA[i % RAMPA.length]}"><title>Turno ${t}, ${esc(nombres[i])}: ${v}</title></rect>`; x += w; return r; }).join('') + `<text x="${(x + 6).toFixed(1)}" y="${y + 15}" class="et-l">${tot(t)}</text>`; }).join('');
  const lm = `<line x1="${(m.l + X(media)).toFixed(1)}" x2="${(m.l + X(media)).toFixed(1)}" y1="${m.t - 2}" y2="${H - 2}" stroke="currentColor" stroke-dasharray="3 3" opacity=".55"/>`;
  const ley = `<p class="peq mut ley-sum">${nombres.map((n, i) => `<span><i style="background:${RAMPA[i % RAMPA.length]}"></i>${esc(n)}</span>`).join(' ')} · línea de puntos: la media</p>`;
  return `<figure class="lin"><figcaption>${titulo}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}: ${T.map(t => t + ' ' + tot(t)).join(', ')}">${barras}${lm}</svg>${ley}</figure>`;
}

/* Barras horizontales por tramos, con la misma estética que las de arriba. filas: [{ et, v: [..] }]; nombres: un nombre por tramo.
   op.pct: cada barra al 100 %; op.media: línea de puntos con la media de los totales; op.col: colores de los tramos; op.unidad: para el número del final. */
function tramosH(filas, nombres, titulo, op = {}) {
  const W = 520, fila = 24, m = { l: 62, r: op.pct ? (op.fin ? 46 : 8) : 40, t: 8 }, H = m.t + filas.length * fila + 4, col = op.col || RAMPA, tot = f => f.v.reduce((a, b) => a + b, 0);
  const mx = op.pct ? 1 : Math.max(1, ...filas.map(tot)), X = (v, f) => (op.pct ? v / Math.max(1, tot(f)) : v / mx) * (W - m.l - m.r), media = filas.reduce((a, f) => a + tot(f), 0) / Math.max(1, filas.length);
  const barras = filas.map((f, k) => { let x = m.l; const y = m.t + k * fila; return `<text x="${m.l - 8}" y="${y + 15}" text-anchor="end" class="eje">${esc(f.et)}</text>` + f.v.map((v, i) => { if (!v) return ''; const w = X(v, f), r = `<rect x="${x.toFixed(1)}" y="${y + 3}" width="${Math.max(0, w - 2).toFixed(1)}" height="${fila - 8}" style="fill:${col[i % col.length]}"><title>${esc(f.et)}, ${esc(nombres[i])}: ${v}${op.pct ? ` de ${tot(f)} (${Math.round(100 * v / Math.max(1, tot(f)))} %)` : ''}</title></rect>`; x += w; return r; }).join('') + (op.pct ? (op.fin ? `<text x="${W - m.r}" y="${y + 15}" text-anchor="end" class="eje">${op.fin(f)}</text>` : '') : `<text x="${(x + 6).toFixed(1)}" y="${y + 15}" class="et-l">${tot(f)}</text>`); }).join('');
  const lm = op.media ? `<line x1="${(m.l + media * (W - m.l - m.r) / mx).toFixed(1)}" x2="${(m.l + media * (W - m.l - m.r) / mx).toFixed(1)}" y1="${m.t - 2}" y2="${H - 2}" stroke="currentColor" stroke-dasharray="3 3" opacity=".55"/>` : '';
  const ley = `<p class="peq mut ley-sum">${nombres.map((n, i) => `<span><i style="background:${col[i % col.length]}"></i>${esc(n)}</span>`).join(' ')}${op.media ? ' · línea de puntos: la media' : ''}</p>`;
  return `<figure class="lin"><figcaption>${titulo}</figcaption>${op.sub ? `<p class="peq mut">${op.sub}</p>` : ''}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}: ${filas.map(f => f.et + ' ' + tot(f)).join(', ')}">${barras}${lm}</svg>${ley}</figure>`;
}
/* Columnas suaves con su número encima. op.fuerte(i): columna en el tono más oscuro; op.tip(i): texto al pasar por encima. */
function columnas(vals, etiquetas, titulo, op = {}) {
  const W = 520, H = 190, m = { l: 8, r: 8, t: 22, b: 24 }, mx = Math.max(1, ...vals), bw = (W - m.l - m.r) / vals.length, Y = v => v * (H - m.t - m.b) / mx;
  const cs = vals.map((v, i) => { const x = m.l + i * bw, h = Y(v), y = H - m.b - h; return `<g><rect x="${(x + bw * .18).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" rx="2" style="fill:${op.fuerte && op.fuerte(i) ? RAMPA[4] : RAMPA[1]}"><title>${esc(op.tip ? op.tip(i) : etiquetas[i] + ': ' + v)}</title></rect><text x="${(x + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" class="et-l">${v}</text><text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="eje">${esc(etiquetas[i])}</text></g>`; }).join('');
  return `<figure class="lin"><figcaption>${titulo}</figcaption>${op.sub ? `<p class="peq mut">${op.sub}</p>` : ''}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}: ${vals.map((v, i) => etiquetas[i] + ' ' + v).join(', ')}"><line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" class="rej"/>${cs}</svg>${op.ley ? `<p class="peq mut ley-sum">${op.ley}</p>` : ''}</figure>`;
}
/* Mapa de calor suave: una fila por turno, una columna por mes, el número dentro. Cuanto más oscuro, más alto. */
function mapaCalor(val, titulo, op = {}) {
  const W = 1040, cw = 72, ch = 26, l = 70, t = 22, H = t + T.length * ch + 6, todos = T.flatMap(x => MES.map((_, k) => val(x, k))), lo = Math.min(...todos), hi = Math.max(...todos), q = v => hi === lo ? .5 : (v - lo) / (hi - lo);
  const celdas = T.map((x, r) => `<text x="${l - 10}" y="${t + r * ch + 18}" text-anchor="end" class="eje">Turno ${x}</text>` + MES.map((mn, k) => { const v = val(x, k), i = Math.round(q(v) * 3); return `<rect x="${l + k * cw + 1}" y="${t + r * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="2" style="fill:${RAMPA[i]}"><title>Turno ${x}, ${mn}: ${v}${op.unidad ? ' ' + op.unidad : ''}</title></rect><text x="${l + k * cw + cw / 2}" y="${t + r * ch + 18}" text-anchor="middle" class="et-l" style="stroke:none;fill:${i >= 3 ? 'var(--ron)' : 'var(--ink)'}">${v}</text>`; }).join('')).join('');
  return `<figure class="lin mapa">${titulo ? `<figcaption>${titulo}</figcaption>` : ''}${op.sub ? `<p class="peq mut">${op.sub}</p>` : ''}<div class="scroll"><svg viewBox="0 0 ${l + 12 * cw + 4} ${H}" style="min-width:640px" role="img" aria-label="${esc(titulo || op.aria || '')}">${MES.map((mn, k) => `<text x="${l + k * cw + cw / 2}" y="${t - 8}" text-anchor="middle" class="eje">${mn.slice(0, 3)}</text>`).join('')}${celdas}</svg></div></figure>`;
}

/* Barras apiladas por mes (vacaciones): una porción por turno. */
function apiladas(meses, titulo, unidad) {
  const W = 560, H = 210, m = { l: 30, r: 6, t: 10, b: 26 }, mx = Math.max(1, ...meses.map(q => T.reduce((s, t) => s + q[t], 0))), bw = (W - m.l - m.r) / 12, Y = v => v * (H - m.t - m.b) / mx;
  return `<figure class="lin"><figcaption>${titulo}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">${[0, mx].map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b - Y(v)}" y2="${H - m.b - Y(v)}" class="rej"/><text x="${m.l - 6}" y="${H - m.b - Y(v) + 4}" text-anchor="end" class="eje">${v}</text>`).join('')}
  ${meses.map((q, k) => { let y = H - m.b; return T.filter(t => q[t]).map(t => { const h = Y(q[t]); y -= h; return `<rect x="${(m.l + k * bw + 3).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${Math.max(0, h - 2).toFixed(1)}" fill="${tv(t)}"><title>${MES[k][0] + MES[k].slice(1).toLowerCase()}: turno ${t}, ${q[t]} ${unidad}</title></rect>`; }).join('') + `<text x="${(m.l + k * bw + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="eje">${MES[k][0] + MES[k].slice(1, 3).toLowerCase()}</text>`; }).join('')}</svg>
  <div class="leyenda">${T.map(t => `<span><i style="background:${tv(t)}"></i>Turno ${t}</span>`).join('')}</div></figure>`;
}

/* Lo que salta a la vista: lo primero que hay que mirar. */
function hallazgos(sel) {
  const L = [], ord = sel.slice().sort((a, b) => a.anyo - b.anyo);
  for (const c of sel) { const r = audita(c).resumen; if (r.fallan || r.avisan) L.push([r.fallan ? 'mal' : 'av', `<b>${esc(c.nombre)}</b>: ${r.fallan ? pl(r.fallan, 'norma incumplida', 'normas incumplidas') + (r.avisan ? ' y ' : '') : ''}${r.avisan ? pl(r.avisan, 'criterio de reparto', 'criterios de reparto') + ' por mejorar' : ''}. <button class="txt" data-abrir-rev="${esc(c.id)}">Ver la revisión</button>`]); }
  const neg = porTurno(t => sel.reduce((s, c) => s + NEG.filter(m => quien(c, m) === t).length, 0)), rj = porTurno(t => sel.reduce((s, c) => s + audita(c).contadores.turnos[t].rojos, 0));
  const ext = o => { const v = Object.entries(o).sort((a, b) => b[1] - a[1]); return `el turno ${v[0][0]} lleva ${v[0][1]} y el ${v.at(-1)[0]}, ${v.at(-1)[1]}`; };
  if (sel.length > 1) {
    L.push(rango(neg) > 1 ? ['mal', `Días negros sumando los ${sel.length} calendarios: ${ext(neg)}. Lo justo es que la diferencia sea de uno como mucho.`] : ['bien', `Días negros sumando los ${sel.length}: igualados (${T.map(t => t + ' ' + neg[t]).join(', ')}).`]);
    L.push(rango(rj) > 2 ? ['av', `Días rojos sumando los ${sel.length}: ${ext(rj)}.`] : ['bien', 'Días rojos sumados: igualados, con dos de diferencia como mucho.']);
    for (let i = 1; i < ord.length; i++) { const a = ord[i - 1], b = ord[i]; if (b.anyo !== a.anyo + 1) continue; const rep = NEG.concat('03-20').filter(m => quien(a, m) === quien(b, m)); if (rep.length) L.push(['av', `De ${a.anyo} a ${b.anyo} repiten turno: ${rep.map(m => `${NOMNEG[m]} (${quien(b, m)})`).join(', ')}.`]); }
  }
  for (const c of sel) { const v = porTurno(t => audita(c).contadores.turnos[t].vacVerano ?? c.vacaciones.filter(x => x.turno === t).reduce((s, x) => s + Math.max(0, Math.min(FX.idx(x.fin), FX.idx(c.anyo + '-08-31')) - Math.max(FX.idx(x.ini), FX.idx(c.anyo + '-07-01')) + 1), 0));
    if (rango(v) > 4) L.push(['info', `${esc(c.nombre)}: días de vacaciones en julio y agosto muy distintos (${T.map(t => t + ' ' + v[t]).join(', ')}). En calendarios con cuatro periodos de vacaciones es normal: cada año les toca a otros, y se iguala con los años.`]); }
  if (!L.length) L.push(['bien', 'No hay nada que llame la atención.']);
  return `<ul class="hallazgos">${L.map(([k, x]) => `<li class="${k}">${x}</li>`).join('')}</ul>`;
}

function vistaContadores() {
  E.an = (E.an || leeLS('cpbv-analisis', [])).filter(id => busca(id)); const sel = E.an.map(busca).filter(Boolean), resto = todos().filter(c => !viejo(c) && !sel.includes(c)).sort((a, b) => a.anyo - b.anyo);
  const lista = `<ol class="selan">${sel.map((c, i) => `<li><span class="n">${i + 1}</span><span class="nom"><b>${esc(c.nombre)}</b> <small class="mut">${c.anyo}</small></span><span class="acc"><button class="b" data-an-sube="${i}" aria-label="Subir"${i ? '' : ' disabled'}>↑</button><button class="b" data-an-baja="${i}" aria-label="Bajar"${i < sel.length - 1 ? '' : ' disabled'}>↓</button><button class="b" data-an-quita="${i}">Quitar</button></span></li>`).join('')}</ol>
  <div class="barra">${resto.length ? `<select id="an-mas" aria-label="Calendario para añadir"><option value="">Añadir un calendario…</option>${resto.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)} (${c.anyo})</option>`).join('')}</select>` : ''}<button class="b" id="an-cuentan">Poner los que cuentan de cada año</button>${sel.length ? '<button class="b" id="an-vacia">Quitar todos</button>' : ''}</div>`;
  const cab = `<h2>Análisis de datos</h2><p class="lead mut">Elige qué calendarios quieres analizar y en qué orden. Los gráficos suman los que elijas, en ese orden, para ver cómo se compensan unos años con otros.</p><div class="cab"><h3>Calendarios que se analizan</h3></div>${lista}`;
  if (!sel.length) { $('v-contadores').innerHTML = cab + `<p class="nota">Todavía no hay ninguno. Por ejemplo, añade el firmado de 2026 y el de 2027 para ver si se compensan.</p>`; return; }
  const det = sel.find(c => c.id === E.anDet) || sel[0]; E.anDet = det.id;
  const neg = porTurno(t => sel.reduce((s, c) => s + NEG.filter(m => quien(c, m) === t).length, 0)), rj = porTurno(t => sel.reduce((s, c) => s + audita(c).contadores.turnos[t].rojos, 0));
  const noms = sel.map(c => c.nombre), evo = sel.length > 1 ? `<div class="dosg">${sumaBarras((c, t) => NEG.filter(m => quien(c, m) === t).length, sel, 'Días negros de cada turno, sumando los calendarios', noms)}${sumaBarras((c, t) => audita(c).contadores.turnos[t].rojos, sel, 'Días rojos de cada turno, sumando los calendarios', noms)}</div><p class="peq mut">Cada barra es lo que lleva un turno sumando los calendarios elegidos; cada tramo es un calendario, en el orden de la lista. Lo justo es que las seis barras acaben a la misma altura, cerca de la línea de puntos. Pasa por encima de un tramo para ver su número.</p>` : '';
  const tabNeg = `<div class="scroll"><table class="tb"><thead><tr><th>Día</th>${sel.map(c => `<th>${esc(c.nombre)}</th>`).join('')}</tr></thead><tbody>${NEG.concat('03-20').map(m => `<tr><td>${NOMNEG[m]}</td>${sel.map((c, i) => { const t = quien(c, m), ant = sel[i - 1] && sel[i - 1].anyo === c.anyo - 1 ? quien(sel[i - 1], m) : ''; return `<td${t === ant ? ' class="mal" title="Repite el año anterior"' : ''}>${punto(t)}${t}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  const PV = M.preparar(det).vac, vm = MES.map((_, k) => porTurno(t => { let n = 0; for (let i = 0; i < det.titular.length; i++) if (FX.mesDe(det.anyo, i) === k && PV[t][i]) n++; return n; }));
  $('v-contadores').innerHTML = cab + `<div class="cab"><h3>Lo que hay que mirar</h3></div>${hallazgos(sel)}
  <div class="cab"><h2>Reparto entre turnos</h2></div><p class="mut sub">${sel.length > 1 ? `Suma de los ${sel.length} calendarios elegidos.` : esc(sel[0].nombre) + '.'} Cada porción es un turno.</p>
  <div class="quesitos">${quesito(neg, 'Días negros', 'días negros')}${quesito(rj, 'Días rojos', 'días rojos')}</div>
  ${evo}<div class="cab"><h3>Quién hace cada día especial</h3></div><p class="peq mut">En otro color, el turno que repite el mismo día que el calendario anterior, si son años seguidos.</p>${tabNeg}
  <div class="cab"><h2>Detalle de un calendario</h2></div><div class="barra"><label for="an-det">Calendario</label><select id="an-det">${sel.map(c => `<option value="${esc(c.id)}"${c === det ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select>${sel.filter(c => c.anyo === det.anyo).length > 1 ? '<button class="b" id="an-comp">Comparar los de este año</button>' : ''}</div>
  <div class="dosg">${tramosH(T.map(t => ({ et: 'Turno ' + t, v: [5, 6, 7, 8].map(k => vm[k][t]) })), ['Junio', 'Julio', 'Agosto', 'Septiembre'], `Vacaciones en verano, ${det.anyo}`, { media: true, sub: 'Días de vacaciones de cada turno de junio a septiembre.' + (det.vacaciones.filter(v => v.turno === 'A').length >= 4 ? ' En calendarios de cuatro periodos es normal que cambie cada año: se iguala con los años.' : '') })}${apiladas(vm, `Días de vacaciones por mes, ${det.anyo}`, 'días')}</div>
  <div id="an-detalle"></div>`;
  detalleCal(det);
}
const guardaAn = () => { ponLS('cpbv-analisis', E.an); vistaContadores(); };
$('v-contadores').addEventListener('change', e => { const x = e.target; if (x.id === 'an-mas' && x.value) { E.an.push(x.value); guardaAn(); } if (x.id === 'an-det') { E.anDet = x.value; vistaContadores(); } });
$('v-contadores').addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; const d = x.dataset;
  if (d.anSube) { const i = +d.anSube; [E.an[i - 1], E.an[i]] = [E.an[i], E.an[i - 1]]; return guardaAn(); } if (d.anBaja) { const i = +d.anBaja; [E.an[i + 1], E.an[i]] = [E.an[i], E.an[i + 1]]; return guardaAn(); } if (d.anQuita) { E.an.splice(+d.anQuita, 1); return guardaAn(); }
  if (x.id === 'an-vacia') { E.an = []; return guardaAn(); } if (x.id === 'an-cuentan') { const ys = [...new Set(todos().map(c => c.anyo))].sort(); E.an = ys.map(y => previos(y + 1)[0]).filter(c => c).map(c => c.id).filter((v, i, a) => a.indexOf(v) === i); return guardaAn(); }
  if (d.abrirRev) return abreCal(d.abrirRev, 'revision'); if (x.id === 'an-comp') { const L = E.an.map(busca).filter(c => c && c.anyo === busca(E.anDet).anyo); E.id = L[0].id; E.comp = L[1].id; return ir('comparar'); } });
