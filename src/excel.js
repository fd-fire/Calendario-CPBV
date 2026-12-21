/* Exportación a Excel (.xlsx) sin librerías: un zip sin comprimir con el XML mínimo. */
(function (raiz) {
  'use strict';
  const tabla = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; t[i] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = tabla[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(fich) {
    const enc = new TextEncoder(), partes = [], dir = []; let pos = 0;
    for (const [nom, txt] of fich) {
      const n = enc.encode(nom), d = typeof txt === 'string' ? enc.encode(txt) : txt, c = crc(d), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x5821, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      partes.push(new Uint8Array(h.buffer), n, d);
      const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint16(14, 0x5821, true); e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, n.length, true); e.setUint32(42, pos, true);
      dir.push(new Uint8Array(e.buffer), n); pos += 30 + n.length + d.length;
    }
    const td = dir.reduce((s, x) => s + x.length, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, fich.length, true); f.setUint16(10, fich.length, true); f.setUint32(12, td, true); f.setUint32(16, pos, true);
    const todo = partes.concat(dir, [new Uint8Array(f.buffer)]), out = new Uint8Array(todo.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of todo) { out.set(x, p); p += x.length; } return out;
  }
  const X = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
  const col = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };

  /* hojas: [{nombre, filas:[[{v,e}|valor]], anchos:[], uniones:['A1:B1'], horizontal}] ; e = clave de estilo {fondo,tinta,negrita,centro,borde,tam,ajuste} */
  function libro(hojas) {
    const fuentes = ['<font><sz val="10"/><name val="Tahoma"/></font>'], fondos = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'], vistos = {};
    const mete = (L, x) => { let i = L.indexOf(x); if (i < 0) i = L.push(x) - 1; return i; };
    const estilo = e => { if (!e) return 0; const k = JSON.stringify(e); if (k in vistos) return vistos[k];
      const f = mete(fuentes, `<font>${e.negrita ? '<b/>' : ''}<sz val="${e.tam || 10}"/>${e.tinta ? `<color rgb="FF${e.tinta}"/>` : ''}<name val="Tahoma"/></font>`), r = e.fondo ? mete(fondos, `<fill><patternFill patternType="solid"><fgColor rgb="FF${e.fondo}"/></patternFill></fill>`) : 0;
      return vistos[k] = mete(xfs, `<xf numFmtId="0" fontId="${f}" fillId="${r}" borderId="${e.borde ? 1 : 0}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"${e.centro ? ' horizontal="center"' : ''}${e.ajuste ? ' wrapText="1"' : ''}/></xf>`); };
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', of = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const hx = hojas.map(h => { const filas = h.filas.map((f, r) => `<row r="${r + 1}"${h.alto ? ` ht="${h.alto}" customHeight="1"` : ''}>` + f.map((c, k) => { if (c === null || c === undefined) return ''; const o = typeof c === 'object' ? c : { v: c }, s = estilo(o.e), a = `r="${col(k)}${r + 1}"${s ? ` s="${s}"` : ''}`; return o.v === undefined || o.v === '' ? `<c ${a}/>` : typeof o.v === 'number' ? `<c ${a}><v>${o.v}</v></c>` : `<c ${a} t="inlineStr"><is><t xml:space="preserve">${X(o.v)}</t></is></c>`; }).join('') + '</row>').join('');
      return `${xml}<worksheet xmlns="${ns}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews>${h.anchos ? '<cols>' + h.anchos.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' : ''}<sheetData>${filas}</sheetData>${h.uniones && h.uniones.length ? `<mergeCells count="${h.uniones.length}">${h.uniones.map(u => `<mergeCell ref="${u}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.3" right="0.3" top="0.3" bottom="0.3" header="0" footer="0"/><pageSetup paperSize="9" orientation="${h.horizontal ? 'landscape' : 'portrait'}" fitToHeight="0"/></worksheet>`; });
    const n = hojas.length, lado = s => `<${s} style="thin"><color rgb="FF8A8A8A"/></${s}>`;
    return zip([
      ['[Content_Types].xml', `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${of}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${xml}<workbook xmlns="${ns}" xmlns:r="${of}"><sheets>${hojas.map((h, i) => `<sheet name="${X(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${of}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="${of}/styles" Target="styles.xml"/></Relationships>`],
      ...hx.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]),
      ['xl/styles.xml', `${xml}<styleSheet xmlns="${ns}"><fonts count="${fuentes.length}">${fuentes.join('')}</fonts><fills count="${fondos.length}">${fondos.join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${lado('left')}${lado('right')}${lado('top')}${lado('bottom')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]
    ]);
  }

  const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const VAC = { A: 'FFF200', B: '33AEE6', C: '92D050', D: 'FFC02D', E: 'B469A5', F: 'F7A3B0' }; // colores del cuadrante oficial de 2027
  /* Libro completo de un calendario: cuadrante, contadores y revisión. */
  function calendario(M, cal, aud) {
    const { idx, semana, diasAnyo, fecha, mesDe } = M.fechas, P = M.preparar(cal), y = cal.anyo, B = { borde: 1, centro: 1 }, filas = [], un = [];
    filas.push([{ v: `Calendario general de guardias ${y}`, e: { negrita: 1, tam: 14 } }]); filas.push([{ v: `${cal.nombre}${cal.estado === 'aprobado' ? '' : ' · propuesta de trabajo, no es un documento oficial'}`, e: { tinta: '555555' } }]);
    const L = ['L', 'M', 'MX', 'J', 'V', 'S', 'D'], cab = [{ v: '', e: B }]; for (let c = 0; c < 37; c++) cab.push({ v: L[c % 7], e: { ...B, negrita: 1, ...(c % 7 > 4 ? { fondo: 'EE2D2D', tinta: 'FFFFFF' } : {}) } }); filas.push(cab);
    let i0 = 0;
    for (let m = 0; m < 12; m++) {
      const nd = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), h = semana(y, i0), R = [[], [], []], nom = [{ v: MESES[m], e: { borde: 1, negrita: 1, fondo: 'B3B3B3' } }, { v: 'Turno', e: B }, { v: 'Refuerzo', e: B }];
      nom.forEach((x, k) => R[k].push(x)); const fv = filas.length + 4;
      for (let c = 0; c < 37; c++) { const d = c - h, dentro = d >= 0 && d < nd, i = i0 + d, es = dentro ? (P.negro[i] || (cal.senalados || []).some(x => idx(x.f) === i) ? { fondo: '1A1A1A', tinta: 'FFFFFF' } : P.rojo[i] ? { fondo: 'EE2D2D', tinta: 'FFFFFF' } : {}) : { fondo: 'E6E6E6' };
        R[0].push({ v: dentro ? d + 1 : '', e: { ...B, negrita: 1, fondo: 'B3B3B3', ...es } }); R[1].push({ v: dentro ? cal.titular[i] : '', e: { ...B, negrita: 1, ...es } }); R[2].push({ v: dentro ? cal.refuerzo[i] || '' : '', e: { ...B, tam: 9, ...es } });
      }
      /* Vacaciones: una fila, o más si dos turnos coinciden algún día (el que empieza y el que acaba). */
      const vf = []; for (const v of [...cal.vacaciones].sort((p, q) => p.ini < q.ini ? -1 : 1)) { const p = Math.max(idx(v.ini), i0) - i0, u = Math.min(idx(v.fin), i0 + nd - 1) - i0; if (p > u) continue; let k = vf.findIndex(L => L.every(z => p > z[1] || u < z[0])); if (k < 0) k = vf.push([]) - 1; vf[k].push([p, u, v.turno]); } if (!vf.length) vf.push([]);
      vf.forEach((L, k) => { const F = [{ v: 'Vacaciones', e: B }]; for (let c = 0; c < 37; c++) { const z = L.find(z => c - h >= z[0] && c - h <= z[1]); F.push(z ? { v: c - h === z[0] ? 'Vac ' + z[2] : '', e: { borde: 1, centro: 1, tam: 9, negrita: 1, fondo: VAC[z[2]] } } : { v: '', e: { borde: 1 } }); } for (const [p, u] of L) if (u > p) un.push(`${col(p + h + 1)}${fv + k}:${col(u + h + 1)}${fv + k}`); R.push(F); });
      filas.push(...R); i0 += nd;
    }
    const C = aud.contadores.turnos, Z = { negrita: 1, borde: 1, centro: 1, ajuste: 1, fondo: 'E6E6E6' }, ct = [[{ v: `Contadores por turno, ${y}`, e: { negrita: 1, tam: 14 } }], ['Turno', 'Guardias ordinarias', 'Refuerzos por persona', 'Sábados', 'Domingos', 'Festivos entre semana', 'Días rojos del turno', 'Días negros', 'Días de vacaciones', `Rojos acumulados ${aud.anyos.join('+')}`, 'Negros acumulados'].map(v => ({ v, e: Z }))];
    for (const t of M.TURNOS) { const k = C[t]; ct.push([t, k.titulares, k.refuerzos / 15, k.sabados, k.domingos, k.festivos, k.rojos, k.negros.map(f => f.slice(8) + '/' + f.slice(5, 7)).join(', '), k.vacDias, aud.acumulado[t].rojos, aud.acumulado[t].negros].map(v => ({ v, e: B }))); }
    ct.push([], ['Subíndice', '1.º refuerzo', '2.º refuerzo', '3.º refuerzo', '4.º refuerzo', 'En rojo', 'Con 24 h o menos de descanso'].map(v => ({ v, e: Z })));
    for (const t of M.TURNOS) for (const s of M.subindices(t)) { const k = aud.contadores.sub[s] || { dias: [], rojos: 0, r24: 0 }, f = [0, 1, 2, 3].map(q => k.dias[q] === undefined ? '' : (x => x.slice(8) + '/' + x.slice(5, 7))(fecha(y, k.dias[q]))); ct.push([s, ...f, k.rojos, k.r24].map(v => ({ v, e: B }))); }
    const rv = [[{ v: 'Revisión de reglas', e: { negrita: 1, tam: 14 } }], ['Regla', 'Tipo', 'Resultado', 'Detalle', 'Fuente'].map(v => ({ v, e: Z }))];
    for (const r of aud.reglas) rv.push([r.nombre, r.grupo === 'norma' ? 'Norma' : 'Equidad', { ok: 'Correcto', falla: 'Incumple', aviso: 'A revisar' }[r.estado], r.casos.length ? r.casos.map(c => (c.f ? c.f.slice(8) + '/' + c.f.slice(5, 7) + ': ' : '') + c.t).join('; ') : r.resumen, r.base].map((v, k) => ({ v, e: { borde: 1, ajuste: 1, ...(k === 2 && r.estado !== 'ok' ? { negrita: 1, tinta: r.estado === 'falla' ? 'C8160F' : '8A5A00' } : {}) } })));
    return libro([{ nombre: 'Calendario', filas, anchos: [13, ...Array(37).fill(4.6)], uniones: un, horizontal: 1 }, { nombre: 'Contadores', filas: ct, anchos: [12, 12, 12, 12, 12, 12, 14, 18, 12, 16, 12] }, { nombre: 'Revisión', filas: rv, anchos: [48, 10, 12, 90, 44], horizontal: 1 }]);
  }
  const Excel = { libro, calendario, zip }; if (typeof module !== 'undefined' && module.exports) module.exports = Excel; else raiz.Excel = Excel;
})(typeof self !== 'undefined' ? self : this);
