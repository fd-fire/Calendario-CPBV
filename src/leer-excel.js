/* Lee un cuadrante anual desde un Excel (.xlsx) o desde celdas pegadas. Busca filas con los días 1..28-31 seguidos; debajo van turno, refuerzo y vacaciones. Sin librerías. */
(function (raiz) {
  'use strict';
  const dos = x => String(x).padStart(2, '0'), semana1 = (y, m) => (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, diasMes = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  async function zip(buf) { // Map nombre -> texto
    const b = new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.length); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('El fichero no es un Excel .xlsx.');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const R = new Map(), dec = new TextDecoder(); let total = 0;
    for (let i = 0; i < n; i++) { const met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), real = v.getUint32(p + 24, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), of = v.getUint32(p + 42, true), nom = dec.decode(b.subarray(p + 46, p + 46 + ln)); p += 46 + ln + le + lc;
      if (!/\.(xml|rels)$/.test(nom)) continue; total += real; if (total > 8e7) throw new Error('El Excel es demasiado grande.');
      const d0 = of + 30 + v.getUint16(of + 26, true) + v.getUint16(of + 28, true), z = b.subarray(d0, d0 + tam); R.set(nom, dec.decode(met === 0 ? z : new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()))); }
    return R;
  }
  const nCol = s => { let n = 0; for (const c of s) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; }, ref = a => { const m = /^([A-Z]+)(\d+)$/.exec(a); return m ? [+m[2] - 1, nCol(m[1])] : null; }, X = t => new DOMParser().parseFromString(t, 'application/xml'), hijos = (e, n) => [...e.getElementsByTagNameNS('*', n)];
  /* hoja = {nombre, v: {'f,c': texto}, fondo: {'f,c': 'RRGGBB'}, uniones: [[f0,c0,f1,c1]]} */
  async function hojas(buf) {
    const Z = await zip(buf), S = Z.has('xl/sharedStrings.xml') ? hijos(X(Z.get('xl/sharedStrings.xml')), 'si').map(e => hijos(e, 't').map(t => t.textContent).join('')) : [];
    let color = () => null; if (Z.has('xl/styles.xml')) { const d = X(Z.get('xl/styles.xml')), fills = hijos(d, 'fill').map(f => { const c = hijos(f, 'fgColor')[0], p = hijos(f, 'patternFill')[0]; return c && p && p.getAttribute('patternType') === 'solid' ? c.getAttribute('rgb') ? c.getAttribute('rgb').slice(-6).toUpperCase() : 'tema' + c.getAttribute('theme') + (c.getAttribute('tint') || '') + (c.getAttribute('indexed') || '') : null; }), xf = hijos(d, 'cellXfs')[0], F = xf ? hijos(xf, 'xf').map(x => +x.getAttribute('fillId')) : []; color = s => fills[F[s]] || null; }
    const nom = Z.has('xl/workbook.xml') ? hijos(X(Z.get('xl/workbook.xml')), 'sheet').map(s => s.getAttribute('name')) : [], out = [];
    for (const k of [...Z.keys()].filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort((a, b) => (+/(\d+)\.xml/.exec(a)?.[1] || 0) - (+/(\d+)\.xml/.exec(b)?.[1] || 0))) { const d = X(Z.get(k)), h = { nombre: nom[out.length] || '', v: {}, fondo: {}, uniones: [] };
      for (const c of hijos(d, 'c')) { const a = ref(c.getAttribute('r') || ''); if (!a) continue; const t = c.getAttribute('t'), v = hijos(c, 'v')[0]; let x = t === 'inlineStr' ? hijos(c, 't').map(q => q.textContent).join('') : v ? v.textContent : ''; if (t === 's') x = S[+x] || ''; x = x.trim(); if (x) h.v[a] = x; const f = color(+(c.getAttribute('s') || 0)); if (f) h.fondo[a] = f; }
      for (const u of hijos(d, 'mergeCell')) { const [a, b] = u.getAttribute('ref').split(':').map(ref); if (a && b) h.uniones.push([...a, ...b]); } out.push(h); }
    return out;
  }
  function deTexto(t) { const h = { nombre: 'pegado', v: {}, fondo: {}, uniones: [] }; t.replace(/\r/g, '').split('\n').forEach((l, f) => l.split('\t').forEach((x, c) => { x = x.trim(); if (x) h.v[[f, c]] = x; })); return h; }

  function cuadrante(h, cerca) {
    const filas = {}; for (const k in h.v) { const [f, c] = k.split(',').map(Number); (filas[f] = filas[f] || {})[c] = h.v[k]; }
    const Ms = []; for (const f of Object.keys(filas).map(Number).sort((a, b) => a - b)) { const F = filas[f]; for (const c of Object.keys(F).map(Number)) if (F[c] === '1') { let n = 1; while (F[c + n] === String(n + 1)) n++; if (n >= 28 && n <= 31) { Ms.push({ f, c, n }); break; } } }
    if (Ms.length < 12) return { error: Ms.length ? `Solo encuentro ${Ms.length} meses completos en la hoja «${h.nombre}».` : '' };
    for (let q = 0; q + 12 <= Ms.length; q++) {
      const M = Ms.slice(q, q + 12), c0 = Math.min(...M.map(m => m.c)); let mejor = null; const esc = /20\d\d/.exec(Object.values(h.v).find(x => /calendario|a[ñn]o/i.test(x) && /20\d\d/.test(x)) || '');
      for (let y = cerca - 6; y <= cerca + 6; y++) for (let d = 0; d < 7; d++) { const n = M.filter((m, k) => m.n === diasMes(y, k) && (m.c - c0 + d) % 7 === semana1(y, k)).length; if (n === 12 && (!mejor || Math.abs(y - cerca) + (esc && +esc[0] === y ? -20 : 0) < mejor.s)) mejor = { y, s: Math.abs(y - cerca) + (esc && +esc[0] === y ? -20 : 0), d }; }
      if (!mejor) continue; const y = mejor.y, titular = [], refuerzo = [], dudas = [], avisos = [], rojos = [], negros = [], vac = []; let i = 0, malo = 0;
      M.forEach((m, k) => { const fin = k < 11 && M[k + 1].f > m.f ? M[k + 1].f : m.f + 5, col = {}; 
        for (let d = 0; d < m.n; d++, i++) { const f = `${y}-${dos(k + 1)}-${dos(d + 1)}`, t = (filas[m.f + 1] || {})[m.c + d] || '', r = ((filas[m.f + 2] || {})[m.c + d] || '').toLowerCase();
          if (/^[A-F]$/i.test(t)) titular.push(t.toUpperCase()); else { titular.push('A'); malo++; dudas.push({ i, que: 't', leido: 'A', texto: t || 'vacía', p: 0 }); }
          if (!r || r === '-' || r === '–') refuerzo.push(null); else if (/^[a-f][1-5][1-3]$/.test(r)) refuerzo.push(r); else { refuerzo.push(null); dudas.push({ i, que: 'r', leido: '', texto: r, p: 0 }); }
          const c = h.fondo[[m.f, m.c + d]]; if (c && /^[0-9A-F]{6}$/.test(c)) { const [R, G, B] = [0, 2, 4].map(q => parseInt(c.slice(q, q + 2), 16)); if (R > 170 && G < 100 && B < 100 && (semana1(y, k) + d) % 7 < 5) rojos.push(f); if (R < 70 && G < 70 && B < 70) negros.push(f); }
          for (let q = m.f + 3; q < fin; q++) { const u = h.uniones.find(u => u[0] <= q && u[2] >= q && u[1] <= m.c + d && u[3] >= m.c + d), x = u ? h.v[[u[0], u[1]]] || '' : (filas[q] || {})[m.c + d] || '', g = /^(?:vac\w*\.?[\s-]*)?([A-F])$/i.exec(x), fo = h.fondo[[q, m.c + d]]; let T = g ? g[1].toUpperCase() : null; if (!T && !u && col[q] && fo && fo === col[q].fo) T = col[q].T; if (T) { vac.push([T, i]); col[q] = { T, fo }; } else col[q] = null; } } });
      if (malo > 40) continue; const L = []; for (const t of 'ABCDEF') { const D = [...new Set(vac.filter(v => v[0] === t).map(v => v[1]))].sort((a, b) => a - b); for (let k = 0; k < D.length;) { let j = k; while (D[j + 1] === D[j] + 1) j++; const iso = z => new Date(Date.UTC(y, 0, 1 + z)).toISOString().slice(0, 10); L.push({ turno: t, ini: iso(D[k]), fin: iso(D[j]) }); k = j + 1; } }
      L.sort((a, b) => a.ini < b.ini ? -1 : 1); if (!L.length) avisos.push('No encuentro las vacaciones en la hoja. Añádelas antes de fiarte de la revisión.');
      return { anyo: y, titular: titular.join(''), refuerzo, vacaciones: L, rojos, negros, dudas, avisos, paginas: [h.nombre] };
    }
    return { error: 'Hay doce meses, pero los días de la semana no encajan con ningún año cercano.' };
  }
  function leer(H, cerca) { let err = ''; for (const h of H) { const r = cuadrante(h, cerca); if (r.titular) return r; err = err || r.error; } return { error: err || 'No encuentro el cuadrante: hacen falta doce filas con los días del mes y, debajo, el turno y el refuerzo.' }; }
  const LeerExcel = { hojas, deTexto, leer }; if (typeof module !== 'undefined' && module.exports) module.exports = LeerExcel; else raiz.LeerExcel = LeerExcel;
})(typeof self !== 'undefined' ? self : this);
