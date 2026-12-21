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
function lineas(series, xs, titulo) {
  const W = 520, H = 200, m = { l: 34, r: 30, t: 12, b: 28 }, mx = Math.max(1, ...T.flatMap(t => series[t])), X = i => m.l + (xs.length === 1 ? 0 : i * (W - m.l - m.r) / (xs.length - 1)), Y = v => H - m.b - v * (H - m.t - m.b) / mx;
  const ticks = [0, Math.round(mx / 2), mx];
  return `<figure class="lin"><figcaption>${titulo}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">${ticks.map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" class="rej"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" class="eje">${v}</text>`).join('')}${xs.map((x, i) => `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="eje">${esc(x)}</text>`).join('')}
  ${T.map(t => `<polyline points="${series[t].map((v, i) => X(i) + ',' + Y(v)).join(' ')}" fill="none" stroke="${tv(t)}" stroke-width="2"/>${series[t].map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="${tv(t)}" stroke="var(--bg)" stroke-width="2"><title>Turno ${t}, hasta ${esc(xs[i])}: ${v}</title></circle>`).join('')}`).join('')}
  ${(() => { const fin = T.map(t => [t, series[t].at(-1)]).sort((a, b) => b[1] - a[1]); let ult = -99; return fin.map(([t, v]) => { let y = Y(v) + 4; if (y - ult < 11) y = ult + 11; ult = y; return `<text x="${W - m.r + 8}" y="${y}" class="et-l">${t}</text>`; }).join(''); })()}</svg></figure>`;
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
  if (!E.an) E.an = leeLS('cpbv-analisis', []).filter(id => busca(id)); const sel = E.an.map(busca).filter(Boolean), resto = todos().filter(c => !viejo(c) && !sel.includes(c)).sort((a, b) => a.anyo - b.anyo);
  const lista = `<ol class="selan">${sel.map((c, i) => `<li><span class="n">${i + 1}</span><span class="nom"><b>${esc(c.nombre)}</b> <small class="mut">${c.anyo}</small></span><span class="acc"><button class="b" data-an-sube="${i}" aria-label="Subir"${i ? '' : ' disabled'}>↑</button><button class="b" data-an-baja="${i}" aria-label="Bajar"${i < sel.length - 1 ? '' : ' disabled'}>↓</button><button class="b" data-an-quita="${i}">Quitar</button></span></li>`).join('')}</ol>
  <div class="barra">${resto.length ? `<select id="an-mas" aria-label="Calendario para añadir"><option value="">Añadir un calendario…</option>${resto.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)} (${c.anyo})</option>`).join('')}</select>` : ''}<button class="b" id="an-cuentan">Poner los que cuentan de cada año</button>${sel.length ? '<button class="b" id="an-vacia">Quitar todos</button>' : ''}</div>`;
  const cab = `<h2>Análisis de datos</h2><p class="lead mut">Elige qué calendarios quieres analizar y en qué orden. Los gráficos suman los que elijas, en ese orden, para ver cómo se compensan unos años con otros.</p><div class="cab"><h3>Calendarios que se analizan</h3></div>${lista}`;
  if (!sel.length) { $('v-contadores').innerHTML = cab + `<p class="nota">Todavía no hay ninguno. Por ejemplo, añade el firmado de 2026 y el corregido de 2027 para ver si se compensan.</p>`; return; }
  const det = sel.find(c => c.id === E.anDet) || sel[0]; E.anDet = det.id;
  const neg = porTurno(t => sel.reduce((s, c) => s + NEG.filter(m => quien(c, m) === t).length, 0)), rj = porTurno(t => sel.reduce((s, c) => s + audita(c).contadores.turnos[t].rojos, 0));
  const ac = (f) => { const o = porTurno(() => []), s = porTurno(() => 0); for (const c of sel) for (const t of T) { s[t] += f(c, t); o[t].push(s[t]); } return o; };
  const evo = sel.length > 1 ? `<div class="dosg">${lineas(ac((c, t) => NEG.filter(m => quien(c, m) === t).length), sel.map(c => c.anyo + (sel.filter(x => x.anyo === c.anyo).length > 1 ? ' ' + c.nombre.slice(0, 10) : '')), 'Días negros sumados, calendario a calendario')}${lineas(ac((c, t) => audita(c).contadores.turnos[t].rojos), sel.map(c => String(c.anyo)), 'Días rojos sumados, calendario a calendario')}</div><p class="peq mut">Lo justo es que las seis líneas acaben juntas. Pasa por encima de un punto para ver su número.</p>` : '';
  const tabNeg = `<div class="scroll"><table class="tb"><thead><tr><th>Día</th>${sel.map(c => `<th>${esc(c.nombre)}</th>`).join('')}</tr></thead><tbody>${NEG.concat('03-20').map(m => `<tr><td>${NOMNEG[m]}</td>${sel.map((c, i) => { const t = quien(c, m), ant = sel[i - 1] && sel[i - 1].anyo === c.anyo - 1 ? quien(sel[i - 1], m) : ''; return `<td${t === ant ? ' class="mal" title="Repite el año anterior"' : ''}>${punto(t)}${t}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  const PV = M.preparar(det).vac, vm = MES.map((_, k) => porTurno(t => { let n = 0; for (let i = 0; i < det.titular.length; i++) if (FX.mesDe(det.anyo, i) === k && PV[t][i]) n++; return n; }));
  $('v-contadores').innerHTML = cab + `<div class="cab"><h3>Lo que hay que mirar</h3></div>${hallazgos(sel)}
  <div class="cab"><h2>Reparto entre turnos</h2></div><p class="mut sub">${sel.length > 1 ? `Suma de los ${sel.length} calendarios elegidos.` : esc(sel[0].nombre) + '.'} Cada porción es un turno.</p>
  <div class="quesitos">${quesito(neg, 'Días negros', 'días negros')}${quesito(rj, 'Días rojos', 'días rojos')}</div>
  ${evo}<div class="cab"><h3>Quién hace cada día especial</h3></div><p class="peq mut">En otro color, el turno que repite el mismo día que el calendario anterior, si son años seguidos.</p>${tabNeg}
  <div class="cab"><h2>Detalle de un calendario</h2></div><div class="barra"><label for="an-det">Calendario</label><select id="an-det">${sel.map(c => `<option value="${esc(c.id)}"${c === det ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select>${sel.filter(c => c.anyo === det.anyo).length > 1 ? '<button class="b" id="an-comp">Comparar los de este año</button>' : ''}</div>
  <div class="dosg">${quesito(porTurno(t => vm[6][t] + vm[7][t]), `Vacaciones en julio y agosto, ${det.anyo}`, 'días')}${apiladas(vm, `Días de vacaciones por mes, ${det.anyo}`, 'días')}</div>
  <div id="an-detalle"></div>`;
  detalleCal(det);
}
const guardaAn = () => { ponLS('cpbv-analisis', E.an); vistaContadores(); };
$('v-contadores').addEventListener('change', e => { const x = e.target; if (x.id === 'an-mas' && x.value) { E.an.push(x.value); guardaAn(); } if (x.id === 'an-det') { E.anDet = x.value; vistaContadores(); } });
$('v-contadores').addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; const d = x.dataset;
  if (d.anSube) { const i = +d.anSube; [E.an[i - 1], E.an[i]] = [E.an[i], E.an[i - 1]]; return guardaAn(); } if (d.anBaja) { const i = +d.anBaja; [E.an[i + 1], E.an[i]] = [E.an[i], E.an[i + 1]]; return guardaAn(); } if (d.anQuita) { E.an.splice(+d.anQuita, 1); return guardaAn(); }
  if (x.id === 'an-vacia') { E.an = []; return guardaAn(); } if (x.id === 'an-cuentan') { const ys = [...new Set(todos().map(c => c.anyo))].sort(); E.an = ys.map(y => previos(y + 1)[0]).filter(c => c).map(c => c.id).filter((v, i, a) => a.indexOf(v) === i); return guardaAn(); }
  if (d.abrirRev) return abreCal(d.abrirRev, 'revision'); if (x.id === 'an-comp') { const L = E.an.map(busca).filter(c => c && c.anyo === busca(E.anDet).anyo); E.id = L[0].id; E.comp = L[1].id; return ir('comparar'); } });
