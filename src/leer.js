/* Lee un cuadrante oficial desde una imagen (o una página de PDF ya dibujada). Todo ocurre en el navegador.
   Plantilla esperada: 37 columnas L-M-X-J-V-S-D, un bloque por mes con fila gris de números, fila de turno, fila de refuerzo y una o dos filas de vacaciones.
   imagen = {w, h, d} con d en RGBA. */
(function (raiz) {
  'use strict';
  const LETRAS = 'ABCDEF', COL = 37;
  const esRojo = (r, g, b) => r > 150 && g < 105 && b < 105 && r - g > 80, esGris = (r, g, b) => g >= 145 && g <= 208 && Math.abs(r - g) < 16 && Math.abs(g - b) < 16;

  /* 1. Columnas: las parejas sábado-domingo son bandas rojas cada 7 columnas. */
  function columnas(im) {
    const { w, h, d } = im, p = new Float64Array(w + 1); let tot = 0;
    for (let x = 0; x < w; x++) { let c = 0; for (let y = 0; y < h; y += 2) { const i = (y * w + x) * 4; if (esRojo(d[i], d[i + 1], d[i + 2])) c++; } p[x + 1] = p[x] + c; tot += c; }
    if (tot < h * .5) return null;
    const S = x => { x = Math.max(0, Math.min(w, x)); const k = Math.floor(x); return p[k] + (k < w ? (x - k) * (p[k + 1] - p[k]) : 0); };
    const nota = (x0, a) => { let s = 0; for (let k = 0; k < 5; k++) { const r0 = x0 + (5 + 7 * k) * a, r1 = r0 + 2 * a, v0 = x0 + 7 * k * a; s += (S(r1) - S(r0)) * 1 - (S(r0) - S(v0)) * .9; } s -= (S(x0 + COL * a) - S(x0 + 35 * a)) * .9 + (S(x0) - S(x0 - 2 * a)) * .5; return s; };
    let m = null; const prueba = (x0, a) => { const n = nota(x0, a); if (!m || n > m.n) m = { n, x0, a }; };
    for (let a = w * .012; a * COL < w * .99; a += .12) for (let x0 = 0; x0 + COL * a <= w + 1; x0 += 1.5) prueba(x0, a);
    for (const [da, dx, pa, px] of [[.2, 4, .03, .5], [.04, 1, .005, .1]]) { const c = m; for (let a = c.a - da; a <= c.a + da; a += pa) for (let x0 = c.x0 - dx; x0 <= c.x0 + dx; x0 += px) prueba(x0, a); }
    return m.n > tot * .35 ? { x0: m.x0, a: m.a, nota: m.n / tot } : null;
  }

  /* 2. Meses: cada fila de números es una banda gris. */
  function meses(im, c) {
    const { w, h, d } = im, f = new Float32Array(h), xs = []; for (let k = 0; k < COL; k++) if (k % 7 < 5) for (const q of [.14, .22, .78, .86]) { const x = Math.round(c.x0 + (k + q) * c.a); if (x >= 0 && x < w) xs.push(x); }
    for (let y = 0; y < h; y++) { let n = 0; for (const x of xs) { const i = (y * w + x) * 4; if (esGris(d[i], d[i + 1], d[i + 2])) n++; } f[y] = n / xs.length; }
    let B = []; for (let y = 0; y < h; y++) if (f[y] > .5) { const y0 = y; while (y < h && f[y] > .5) y++; if (y - y0 >= c.a * .3) B.push({ y0, y1: y }); }
    if (B.length < 2) return []; const med = L => L.slice().sort((a, b) => a - b)[L.length >> 1], alto = med(B.map(b => b.y1 - b.y0)); B = B.filter(b => Math.abs(b.y1 - b.y0 - alto) < alto * .45);
    const saltos = B.slice(1).map((b, i) => b.y0 - B[i].y0), paso = med(saltos), filas = paso / alto < 5 ? 4 : 5, alt = paso / filas; // 5 filas por mes (dos de vacaciones) o 4 (una, como el oficial de 2027)
    return B.map((b, i) => { const s = saltos[i] !== undefined && Math.abs(saltos[i] - paso) < paso * .12 ? saltos[i] / filas : alt, cy = (b.y0 + b.y1) / 2; return { cy, alto: s, filas, bloque: i && Math.abs(saltos[i - 1] - paso) > paso * .12 }; });
  }

  /* 3. Una casilla: tinta normalizada (en luminosidad, que es lo que mejor conserva un JPEG), sin importar si es negra sobre blanco o blanca sobre rojo. */
  function casilla(im, x0, y0, x1, y1) {
    const { w, h, d } = im; x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(w, Math.round(x1)); y1 = Math.min(h, Math.round(y1)); const cw = x1 - x0, ch = y1 - y0; if (cw < 4 || ch < 4) return null;
    const H = [new Uint16Array(32), new Uint16Array(32), new Uint16Array(32)]; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) H[k][d[i + k] >> 3]++; }
    const fondo = H.map(q => { let c = 0, j = 0; const m = cw * ch / 2; while (j < 31 && (c += q[j]) < m) j++; return j * 8 + 4; }), g = new Float32Array(cw * ch); let mx = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = ((y + y0) * w + x + x0) * 4, v = Math.abs(.3 * (d[i] - fondo[0]) + .59 * (d[i + 1] - fondo[1]) + .11 * (d[i + 2] - fondo[2])); g[y * cw + x] = v; if (v > mx) mx = v; }
    let n = 0, a0 = cw, a1 = -1, b0 = ch, b1 = -1; const u = mx * .42; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (g[y * cw + x] > u) { n++; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; }
    for (let i = 0; i < g.length; i++) g[i] /= mx || 1;
    return { g, cw, ch, fondo, contraste: mx, n: n / (cw * ch), llena: mx > 47 && n > cw * ch * .025 && b1 - b0 > ch * .28, caja: [a0, b0, a1 + 1, b1 + 1] };
  }
  function normaliza(c, W, H) {
    const [a0, b0, a1, b1] = c.caja, r = new Float32Array(W * H), sx = (a1 - a0) / W, sy = (b1 - b0) / H, G = (x, y) => { x = Math.max(0, Math.min(c.cw - 1.001, x)); y = Math.max(0, Math.min(c.ch - 1.001, y)); const i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, k = j * c.cw + i, k2 = Math.min(c.ch - 1, j + 1) * c.cw + i, z = i + 1 < c.cw ? 1 : 0; return (c.g[k] * (1 - p) + c.g[k + z] * p) * (1 - q) + (c.g[k2] * (1 - p) + c.g[k2 + z] * p) * q; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (const u of [1 / 6, .5, 5 / 6]) for (const v of [1 / 6, .5, 5 / 6]) s += G(a0 + (i + u) * sx - .5, b0 + (j + v) * sy - .5); r[j * W + i] = s / 9; }
    return r;
  }
  const FORMA = { t: [14, 18], r: [36, 16] };

  /* Red pequeña: una capa oculta. pesos = {W1,b1,W2,b2,n,h,m} */
  function red(P, x) { const { n, h, m, W1, b1, W2, b2 } = P, o = new Float32Array(h), r = new Float32Array(m); for (let j = 0; j < h; j++) { let s = b1[j]; for (let i = 0; i < n; i++) s += x[i] * W1[i * h + j]; o[j] = s > 0 ? s : 0; } for (let k = 0; k < m; k++) { let s = b2[k]; for (let j = 0; j < h; j++) s += o[j] * W2[j * m + k]; r[k] = s; } return r; }
  function elige(v, a, b) { let mx = -1e9, k = 0, s = 0; for (let i = a; i < b; i++) if (v[i] > mx) { mx = v[i]; k = i - a; } for (let i = a; i < b; i++) s += Math.exp(v[i] - mx); return [k, 1 / s]; }
  function abreModelo(M) { const b = typeof atob === 'function' ? Uint8Array.from(atob(M.datos), c => c.charCodeAt(0)) : new Uint8Array(Buffer.from(M.datos, 'base64')), i8 = new Int8Array(b.buffer, b.byteOffset, b.length); let p = 0; const lee = (n, e) => { const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = i8[p + i] * e; p += n; return r; }, R = {};
    for (const k of ['t', 'r']) { const q = M[k]; R[k] = { n: q.n, h: q.h, m: q.m, W1: lee(q.n * q.h, q.e[0]), b1: Float32Array.from(q.b1), W2: lee(q.h * q.m, q.e[1]), b2: Float32Array.from(q.b2) }; } return R; }

  /* Geometría completa de una página: meses encontrados y casillas. */
  function pagina(im) {
    const c = columnas(im); if (!c) return null; const ms = meses(im, c); if (!ms.length) return null;
    const caja = (m, fila, k) => { const x = c.x0 + k * c.a, y = m.cy + (fila - .5) * m.alto; return [x + c.a * .1, y + m.alto * .13, x + c.a * .92, y + m.alto * .9]; };
    return { c, meses: ms.map(m => { const num = Array.from({ length: COL }, (_, k) => casilla(im, ...caja(m, 0, k))), hay = num.map(q => !!q && q.llena); let i0 = 0; while (i0 < COL && !hay[i0]) i0++; let i1 = i0, hueco = 0; for (let k = i0; k < COL && hueco < 2; k++) if (hay[k]) { i1 = k; hueco = 0; } else hueco++; return { ...m, num, ini: i0, dias: i1 - i0 + 1 }; }), caja };
  }
  /* El cuadrante puede venir tumbado en la página. Vale la posición en la que, debajo de los números, hay letras. */
  function gira(im) { const { w, h } = im, a = new Uint32Array(im.d.buffer, im.d.byteOffset, w * h), r = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) r[x * h + h - 1 - y] = a[y * w + x]; return { w: h, h: w, d: new Uint8ClampedArray(r.buffer) }; } // 90° a la derecha
  function endereza(im) {
    let q = im, m = null; for (let k = 0; k < 4; k++) { if (k) q = gira(q); const g = pagina(q); if (!g) continue; let n = 0, t = 0; for (const x of g.meses) for (let d = 0; d < x.dias; d++) { const c = casilla(q, ...g.caja(x, 1, x.ini + d)); t++; if (c && c.llena) n++; }
      const v = n / t; if (v > .8) return { im: q, g }; if (!m || v > m.v) m = { im: q, g, v }; } return m && m.v > .5 ? m : null;
  }
  const semana1 = (y, m) => (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, diasMes = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

  /* Junta páginas hasta tener 12 meses seguidos que encajen con un año real. */
  function eligeAnyo(M, cerca) { let mejor = null; for (let y = cerca - 6; y <= cerca + 6; y++) { let n = 0; for (let m = 0; m < 12; m++) if (M[m].ini === semana1(y, m)) n += 1 + (M[m].dias === diasMes(y, m) ? .5 : 0); const s = n - Math.abs(y - cerca) * .01; if (!mejor || s > mejor.s) mejor = { y, s, n }; } return mejor; }

  function tono(im, x0, y0, x1, y1) { // parte de la casilla con color propio (ni blanco, ni gris, ni negro, ni rojo) y su color medio
    const { w, h, d } = im, m = [[], [], []]; let t = 0, rj = 0; for (let y = Math.max(0, Math.round(y0)); y < Math.min(h, y1); y++) for (let x = Math.max(0, Math.round(x0)); x < Math.min(w, x1); x++) { const i = (y * w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b); t++; if (mx < 95 || esRojo(r, g, b)) { rj++; continue; } if (mx - Math.min(r, g, b) < 34) continue; m[0].push(r); m[1].push(g); m[2].push(b); }
    return { c: m.map(v => v.sort((a, b) => a - b)[v.length >> 1]), p: m[0].length / t, tapada: rj / t > .5 }; }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  /* ¿El color b es el de la franja a mezclado con letras negras o blancas (hasta la mitad)? Así se distingue el rótulo de una franja vecina de otro color. */
  const conRotulo = (a, b) => [0, 255].some(T => { let n = 0, m = 0; for (let k = 0; k < 3; k++) { n += (b[k] - a[k]) * (T - a[k]); m += (T - a[k]) ** 2; } const t = m ? Math.max(0, Math.min(.5, n / m)) : 0; return dist(b, a.map(v => v + (T - v) * t)) < 22; });

  /* páginas: [{im, nombre}] ; modelo abierto ; cerca: año probable */
  function leer(paginas, modelo, cerca) {
    const avisos = [], vistos = []; let mejor = null;
    for (const p of paginas) { const e = p.g ? p : endereza(p.im), g = e && e.g; if (g) { p.g = g; p.im = e.im; }  if (g) g.meses.forEach(m => vistos.push({ ...m, g, im: p.im, pag: p.nombre })); }
    if (vistos.length < 12) return { error: vistos.length && vistos[0].g.c.a < 19 ? 'La imagen es demasiado pequeña para leerla entera. Sube el PDF, o haz la captura con más zoom (vale en dos partes: súbelas a la vez).' : vistos.length ? `Solo encuentro ${vistos.length} meses. Hacen falta los doce: si el cuadrante está en dos imágenes, sube las dos a la vez.` : 'No encuentro ningún cuadrante con la plantilla oficial (37 columnas con sábados y domingos en rojo).' };
    // Si el alto de las filas se ha medido mal, se prueba con el otro número de filas por mes (4 o 5) y se queda la lectura más segura.
    const otra = m => ({ ...m, alto: m.alto * m.filas / (9 - m.filas), filas: 9 - m.filas });
    for (const V of [vistos, vistos.map(otra)]) { if (mejor && mejor.vale) break;
      for (let i = 0; i + 12 <= V.length && (!mejor || !mejor.vale); i++) { // el primer grupo de 12 meses con turnos A-F y refuerzos es el general
        const M = V.slice(i, i + 12), a = eligeAnyo(M, cerca); if (a.n < 13) continue;
        const R = celdas(M, a.y, modelo), seg = R.t.filter(q => q.p > .9).length / R.t.length, refs = R.r.filter(q => q.v).length; if (!mejor || seg > mejor.seg) mejor = { M, y: a.y, R, seg, vale: seg > .9 && refs > 100, refs };
      } }
    if (!mejor) return { error: 'He encontrado cuadrantes, pero los días no encajan con ningún año. Puede que falte un mes o que la imagen esté recortada.' };
    if (!mejor.vale) return { error: 'Hay un cuadrante, pero no parece el general de guardias (turnos A a F con refuerzos por subíndice), o la imagen tiene poca calidad.' };
    porRecuento(mejor.R); const { M, y, R } = mejor, dudas = [], n = R.t.length, titular = R.t.map(q => q.v).join(''), refuerzo = R.r.map(q => q.v || null);
    R.t.forEach((q, i) => { if (q.p < .985) dudas.push({ i, que: 't', leido: q.v, p: q.p, ...q.z }); }); R.r.forEach((q, i) => { if (q.p < .97) dudas.push({ i, que: 'r', leido: q.v, p: q.p, ...q.z }); });
    dudas.sort((a, b) => a.i - b.i);
    if (dudas.length > 20 && Math.min(...M.map(m => m.g.c.a)) < 30) avisos.push('La imagen es pequeña y por eso hay tantas dudas. Con el PDF original, o con una captura hecha con más zoom, salen muchas menos.');
    const vac = vacaciones(M, y, titular, refuerzo, avisos), col = colores(M, y);
    return { anyo: y, titular, refuerzo, vacaciones: vac, rojos: col.rojos, negros: col.negros, dudas, avisos, paginas: [...new Set(M.map(m => m.pag))], celdas: R };
  }

  /* Lo que no cuadra en una lectura: guardias por turno y veces que sale cada subíndice. */
  function recuentos(titular, refuerzo) {
    const n = titular.length, cuenta = {}, av = []; refuerzo.forEach(r => { if (r) cuenta[r] = (cuenta[r] || 0) + 1; });
    for (const t of LETRAS) { const k = titular.split(t).length - 1; if (k < Math.floor(n / 6) || k > Math.ceil(n / 6)) av.push(`El turno ${t} sale con ${k} guardias y lo normal son ${Math.floor(n / 6)} o ${Math.ceil(n / 6)}.`);
      const c = []; for (let j = 1; j <= 3; j++) for (let i = 1; i <= 5; i++) c.push([t.toLowerCase() + i + j, cuenta[t.toLowerCase() + i + j] || 0]); const v = c.map(q => q[1]).sort((a, b) => a - b)[7]; for (const [s, q] of c) if (q !== v) av.push(`${s} tiene ${q} ${q === 1 ? 'refuerzo' : 'refuerzos'} y los demás del turno ${t}, ${v}.`); }
    return av;
  }

  function celdas(M, y, modelo) {
    const t = [], r = [];
    M.forEach((m, k) => { const s = semana1(y, k), N = diasMes(y, k); for (let d = 0; d < N; d++) { const b1 = m.g.caja(m, 1, s + d), b2 = m.g.caja(m, 2, s + d), c1 = casilla(m.im, ...b1), c2 = casilla(m.im, ...b2), z = b => ({ im: m.im, caja: b });
      if (!c1 || !c1.llena) t.push({ v: 'A', p: 0, z: z(b1) }); else { const x = normaliza(c1, ...FORMA.t), [q, p] = modelo ? elige(red(modelo.t, x), 0, 6) : [0, 1]; t.push({ v: LETRAS[q], p, x, z: z(b1) }); }
      if (!c2 || !c2.llena || (c2.caja[2] - c2.caja[0]) < c2.cw * .3) r.push({ v: '', p: 1, z: z(b2) }); else { const x = normaliza(c2, ...FORMA.r), o = modelo ? red(modelo.r, x) : new Float32Array(14), a = elige(o, 0, 6), b = elige(o, 6, 11), c = elige(o, 11, 14); r.push({ v: LETRAS[a[0]].toLowerCase() + (b[0] + 1) + (c[0] + 1), p: a[1] * b[1] * c[1], o, x, z: z(b2) }); } } });
    return { t, r };
  }

  /* Cada subíndice sale las mismas veces que sus compañeros. Eso ayuda a proponer una lectura para lo dudoso; sigue saliendo como duda. */
  function porRecuento({ t, r }) {
    const n = {}, seguro = r.filter(q => q.v && q.p >= .97), D = r.map((q, i) => ({ q, i })).filter(({ q }) => q.v && q.p < .97); if (!D.length) return; for (const q of seguro) n[q.v] = (n[q.v] || 0) + 1;
    const total = {}; for (const T of LETRAS) { const m = t.filter(q => q.v === T).length; total[T] = m; } const tope = Math.max(...Object.values(total)), falta = s => (total[s[0].toUpperCase()] < tope ? 4 : 3) - (n[s] || 0), L = [];
    for (const { q, i } of D) { const e = [[0, 6], [6, 11], [11, 14]].map(([a, b]) => { const v = [...q.o.slice(a, b)], m = Math.max(...v), z = v.map(x => Math.exp(x - m)), u = z.reduce((x, y) => x + y); return z.map(x => x / u); });
      for (let a = 0; a < 6; a++) if (LETRAS[a] !== t[i].v) for (let b = 0; b < 5; b++) for (let c = 0; c < 3; c++) L.push([e[0][a] * e[1][b] * e[2][c], q, LETRAS[a].toLowerCase() + (b + 1) + (c + 1)]); }
    L.sort((a, b) => b[0] - a[0]); const hechos = new Set(); for (const [p, q, s] of L) { if (p < .004) break; if (hechos.has(q) || falta(s) <= 0) continue; hechos.add(q); q.v = s; n[s] = (n[s] || 0) + 1; }
  }

  /* Vacaciones: franjas de color de al menos 3 días; el turno es el que no trabaja en ningún día de esa franja ni en las demás del mismo color. */
  function vacaciones(M, y, titular, refuerzo, avisos) {
    const F = []; let base = 0;
    M.forEach((m, k) => { const s = semana1(y, k), N = diasMes(y, k); for (let f = 3; f < m.filas; f++) { let act = null, hueco = 0; for (let d = 0; d < N; d++) { const q = tono(m.im, ...m.g.caja(m, f, s + d)); if (q.p < .25) { hueco += q.tapada ? .34 : 1; continue; }
      if (act && hueco <= 1.4 && dist(act.c, q.c) < 40) { act.b = base + d; act.c = act.c.map((v, z) => (v * act.n + q.c[z]) / (act.n + 1)); act.n++; } else if (act && hueco <= 1.4 && q.p < .96 && conRotulo(act.c, q.c)) act.b = base + d; /* casilla con parte del rótulo «Vac-X»: sigue la franja sin cambiar su color */ else F.push(act = { a: base + d, b: base + d, c: q.c, f, n: 1 }); hueco = 0; } } base += N; });
    F.sort((a, b) => a.a - b.a); for (let i = 0; i < F.length; i++) for (let j = 0; j < F.length; j++) if (i !== j && F[i] && F[j] && F[j].a === F[i].b + 1 && dist(F[i].c, F[j].c) < 40 && primero(y, F[j].a)) { F[i].b = F[j].b; F[j] = null; }
    const L = F.filter(q => q && q.b - q.a >= 2), grupos = []; for (const q of L) { let g = grupos.find(z => dist(z.c, q.c) < 32); if (!g) grupos.push(g = { c: q.c, L: [] }); g.L.push(q); }
    const libre = (t, q) => { for (let i = q.a; i <= q.b; i++) if (titular[i] === t || refuerzo[i] && refuerzo[i][0].toUpperCase() === t) return false; return true; }, usados = new Set(), out = [];
    const cand = grupos.map(g => ({ g, C: [...LETRAS].map(t => [t, g.L.filter(q => libre(t, q)).length]).sort((a, b) => b[1] - a[1]) })).sort((a, b) => (b.C[0][1] - b.C[1][1]) - (a.C[0][1] - a.C[1][1]));
    for (const { g, C } of cand) { const e = C.find(q => !usados.has(q[0])) || C[0]; usados.add(e[0]); for (const q of g.L) { if (!libre(e[0], q)) avisos.push(`No tengo claro de quién son las vacaciones del ${fecha(y, q.a)} al ${fecha(y, q.b)}: he puesto el turno ${e[0]}.`); out.push({ turno: e[0], ini: iso(y, q.a), fin: iso(y, q.b) }); } }
    out.sort((a, b) => a.ini < b.ini ? -1 : 1);
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) if (out[i].turno === out[j].turno) { const a = num(out[i].fin), b = num(out[j].ini); if (b - a <= 4 && libre(out[i].turno, { a, b })) { out[i].fin = out[j].fin; out.splice(j, 1); j--; } else break; } // un festivo o el rótulo parten la franja
    const por = [...LETRAS].map(t => out.filter(v => v.turno === t).length); if (Math.max(...por) !== Math.min(...por)) avisos.push('Periodos de vacaciones leídos por turno: ' + [...LETRAS].map((t, k) => t + ' ' + por[k]).join(', ') + '. Revísalos.');
    const dv = [...LETRAS].map(t => out.filter(v => v.turno === t).reduce((q, v) => q + num(v.fin) - num(v.ini) + 1, 0)); if (Math.max(...dv) - Math.min(...dv) > 1) avisos.push('Días de vacaciones leídos por turno: ' + [...LETRAS].map((t, k) => t + ' ' + dv[k]).join(', ') + '. No coinciden: comprueba las fechas de abajo.');
    return out;
  }
  const num = f => Math.round((Date.parse(f) - Date.UTC(+f.slice(0, 4), 0, 1)) / 864e5), iso = (y, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10), fecha = (y, i) => { const s = iso(y, i); return s.slice(8) + '/' + s.slice(5, 7); }, primero = (y, i) => iso(y, i).slice(8) === '01';

  function colores(M, y) { const rojos = [], negros = []; let i = 0; M.forEach((m, k) => { const s = semana1(y, k), N = diasMes(y, k); for (let d = 0; d < N; d++, i++) { const q = m.num[s + d]; if (!q) continue; const [r, g, b] = q.fondo; if ((s + d) % 7 < 5 && esRojo(r, g, b)) rojos.push(iso(y, i)); if (r < 75 && g < 75 && b < 75) negros.push(iso(y, i)); } }); return { rojos, negros }; }

  /* Texto de un PDF (los del servicio lo llevan dentro): [{s, x, y, w}], x a la izquierda e y de arriba abajo, en la unidad del PDF.
     Devuelve { titular, refuerzo, fallas } solo si están los doce meses completos y caen en las columnas del año; si no, null y se queda lo leído de la imagen. */
  const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  function deTexto(items, y) {
    if (!items || !items.length) return null;
    const todo = items.map(q => String(q.s || '')).join(' ').replace(/\s+/g, ' '), iF = todo.search(/\bFALLAS\b/), nota = iF < 0 ? '' : todo.slice(iF).split(/\.(?=\s|$)/).slice(0, 2).join('. ') + '.'; // la nota de Fallas: sus dos primeras frases
    // Solo la forma «Turnos D, B y E.» (o «Turno D.»): cualquier otra redacción se deja para que la persona los marque.
    const mf = /\bTurnos?\s+((?:[A-F], )*[A-F] y [A-F]|[A-F])\s*\.(?:\s|$)/.exec(nota), fl = mf ? [...new Set(mf[1].match(/[A-F]/g))] : null, mh = /\b(\d{1,2})\s*h\s+de\s+(\d{1,2})(?::00)?\s+a\s+(\d{1,2})(?::00)?\s*h\b/.exec(nota);
    const horario = mh && +mh[2] < 24 && +mh[3] < 24 && ((+mh[3] - +mh[2] + 24) % 24 || 24) === +mh[1] ? { horas: +mh[1], inicio: +mh[2] } : null;
    const P = []; for (const q of items) { const s = String(q.s || '').trim(); if (!s) continue; const tk = s.split(/\s+/), w = +q.w || 0; let pos = 0; for (const t of tk) { const k = s.indexOf(t, pos); P.push({ s: t, x: tk.length === 1 ? q.x + w / 2 : q.x + w * (k + t.length / 2) / s.length, y: +q.y }); pos = k + t.length; } }
    P.sort((a, b) => a.y - b.y); const F = []; for (const q of P) { const f = F.at(-1); if (f && q.y - f.y0 <= 3) f.L.push(q); else F.push({ y0: q.y, L: [q] }); }
    const filaDe = q => F.find(f => f.L.includes(q)), med = L => L.slice().sort((a, b) => a - b)[L.length >> 1];
    const M = []; for (let m = 0; m < 12; m++) { const c = P.filter(q => q.s === MESES[m]); if (c.length !== 1) return null; const f = filaDe(c[0]), n = diasMes(y, m), col = {};
      for (const q of f.L) if (/^\d{1,2}$/.test(q.s) && q.x > c[0].x) { if (col[q.s]) return null; col[q.s] = q.x; }
      if (Object.keys(col).length !== n) return null; for (let d = 1; d <= n; d++) if (col[d] === undefined) return null; M.push({ f, x: col, n, s: semana1(y, m) }); }
    const a = med(M.flatMap(m => Array.from({ length: m.n - 1 }, (_, d) => m.x[d + 2] - m.x[d + 1]))); if (!(a > 0)) return null;
    const c0 = M.map(m => m.x[1] - m.s * a); if (Math.max(...c0) - Math.min(...c0) > a / 3) return null; // los días 1 caen en la columna de su día de la semana: es este año
    let titular = ''; const refuerzo = [];
    for (let m = 0; m < 12; m++) { const fin = m < 11 ? M[m + 1].f.y0 : M[m].f.y0 + med(M.slice(1).map((z, k) => z.f.y0 - M[k].f.y0).filter(d => d > 0 && d < 1e4)) * 1.05 /* diciembre: hasta donde acabaría otro mes */, filas = F.filter(f => f.y0 > M[m].f.y0 && f.y0 < fin), una = nom => { const f = filas.filter(z => z.L.some(q => q.s === nom)); return f.length === 1 ? f[0] : null; };
      const ft = una('Turno'), fr = una('Refuerzo'); if (!ft || !fr) return null;
      const pon = (f, nom, ok) => { const r = {}, lx = f.L.find(q => q.s === nom).x; for (const q of f.L) { if (q.s === nom || q.x <= lx) continue; let d = 0, e = Infinity; for (let k = 1; k <= M[m].n; k++) { const z = Math.abs(M[m].x[k] - q.x); if (z < e) { e = z; d = k; } } if (e > a * .45 || r[d] || !ok.test(q.s)) return null; r[d] = q.s; } return r; };
      const t = pon(ft, 'Turno', /^[A-F]$/), r = pon(fr, 'Refuerzo', /^([a-f][1-5][1-3]|\*)$/); if (!t || !r) return null;
      for (let d = 1; d <= M[m].n; d++) { if (!t[d]) return null; titular += t[d]; refuerzo.push(r[d] && r[d] !== '*' ? r[d] : null); } }
    return { titular, refuerzo, fallas: fl && fl.length ? fl : null, horario };
  }
  /* Lo leído del texto sustituye a lo leído de la imagen: es exacto. */
  function usaTexto(r, q) {
    const n = [...r.titular].filter((t, i) => t !== q.titular[i]).length + r.refuerzo.filter((v, i) => (v || null) !== q.refuerzo[i]).length;
    if (n) r.avisos.push(`La imagen y el texto del PDF no coincidían en ${n === 1 ? 'una casilla' : n + ' casillas'}: vale lo que dice el texto.`);
    // Donde la imagen iba segura y el texto dice otra cosa (un PDF escaneado con texto mal reconocido), se enseña para confirmarlo.
    const C = r.celdas || { t: [], r: [] }, dudas = [];
    C.t.forEach((z, i) => { if (z.p >= .985 && z.v !== q.titular[i]) dudas.push({ i, que: 't', leido: q.titular[i], p: .5, ...z.z }); });
    C.r.forEach((z, i) => { if (z.p >= .97 && (z.v || null) !== q.refuerzo[i]) dudas.push({ i, que: 'r', leido: q.refuerzo[i] || '', p: .5, ...z.z }); });
    r.titular = q.titular; r.refuerzo = q.refuerzo; r.dudas = dudas; r.fallas = q.fallas; r.fallasHorario = q.horario; r.texto = true; r.avisos = r.avisos.filter(a => !/La imagen es pequeña/.test(a)); return r;
  }
  const Leer = { leer, endereza, recuentos, pagina, celdas, eligeAnyo, abreModelo, FORMA, casilla, normaliza, deTexto, usaTexto };
  if (typeof module !== 'undefined' && module.exports) module.exports = Leer; else raiz.Leer = Leer;
})(typeof self !== 'undefined' ? self : this);
